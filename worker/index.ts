import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  computeWavDurationSeconds,
  groupDialogueTurns,
  mergeWavBuffers,
  parseDialogueScript,
  splitStoryIntoSegments,
} from '../src/utils/storyAudio';
import { formatGeminiApiError, isTransientApiError, withRetry } from '../src/utils/apiRetry';
import { VOICE_IDS } from '../src/data/voiceCatalog';
import { buildCartoonVoiceDirection, getCartoonVoice } from '../src/data/cartoonVoiceCatalog';

interface Env {
  GEMINI_API_KEY?: string;
}

type JsonObject = Record<string, unknown>;

const ALLOWED_VOICES = new Set<string>(VOICE_IDS);
const MAX_BODY_BYTES = 2 * 1024 * 1024;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

async function readJson(request: Request): Promise<JsonObject> {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    throw new Error('BODY_TOO_LARGE');
  }

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength > MAX_BODY_BYTES) {
    throw new Error('BODY_TOO_LARGE');
  }

  const raw = new TextDecoder().decode(bytes);
  if (!raw.trim()) return {};

  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_JSON_OBJECT');
  }
  return parsed as JsonObject;
}

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function createClients(apiKey: string) {
  const common = {
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  };

  return {
    ai: new GoogleGenAI(common),
    // TTS models using speechMetadata and speechConfig require v1beta on SDK >= 3.
    ttsAi: new GoogleGenAI({
      ...common,
      apiVersion: 'v1beta',
    }),
  };
}

async function generateStory(body: JsonObject, ai: GoogleGenAI): Promise<Response> {
  const topic = String(body.topic ?? '').trim();
  const language = body.language === 'en' ? 'en' : 'ar';
  const category = String(body.category ?? 'heritage');
  const mode = body.mode === 'dialogue' ? 'dialogue' : 'single';
  const speaker1Name = String(body.speaker1Name ?? (language === 'ar' ? 'الراوي' : 'Narrator')).trim();
  const speaker2Name = String(body.speaker2Name ?? (language === 'ar' ? 'طارق' : 'Tariq')).trim();
  const lengthOption = body.length === 'medium' ? 'medium' : 'short';

  if (!topic) {
    return json({
      error: language === 'ar'
        ? 'يرجى كتابة فكرة أو موضوع القصة أولاً.'
        : 'Please enter a story idea or topic first.',
    }, 400);
  }

  const wordTarget = lengthOption === 'medium' ? '260-340' : '120-180';
  const langInstruction = language === 'ar'
    ? 'Write in eloquent, natural, expressive Modern Standard Arabic suitable for audiobook narration. Include clear punctuation and subtle vocal pacing.'
    : 'Write in vivid, expressive literary English suitable for audiobook narration with natural pacing.';

  const modeInstruction = mode === 'dialogue'
    ? 'Format the entire story as a dramatic two-speaker audio script using ONLY the exact speaker prefixes "' +
      speaker1Name + ':" and "' + speaker2Name + ':" at the start of each line.'
    : 'Write the story as a cohesive single-narrator literary prose tale without speaker prefixes.';

  const runDraft = async (modelName: string) => ai.models.generateContent({
    model: modelName,
    contents: 'Create a ' + category + ' story about: ' + topic +
      '. Target length: ' + wordTarget + ' words. ' + modeInstruction,
    config: {
      systemInstruction: 'You are an acclaimed literary storyteller and audio drama writer. ' +
        langInstruction + ' Avoid markdown formatting, asterisks, or bullet points in the story body.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'A compelling literary title for the story.',
          },
          content: {
            type: Type.STRING,
            description: 'The complete story text ready to be read aloud.',
          },
          suggestedStyle: {
            type: Type.STRING,
            description: 'A short English voice direction prompt (e.g. "Warm, calm, expressive bedtime storyteller").',
          },
        },
        required: ['title', 'content', 'suggestedStyle'],
      },
    },
  });

  let response;
  try {
    response = await withRetry(() => runDraft('gemini-4-hydrogen'), {
      maxRetries: 2,
      baseDelayMs: 800,
    });
  } catch (primaryErr) {
    if (!isTransientApiError(primaryErr)) throw primaryErr;
    response = await withRetry(() => runDraft('gemini-3.1-flash-lite'), {
      maxRetries: 2,
      baseDelayMs: 800,
    });
  }

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    title?: string;
    content?: string;
    suggestedStyle?: string;
  };
  if (!parsed.content) {
    throw new Error('Model returned empty story content');
  }

  return json({
    title: String(parsed.title || topic),
    content: String(parsed.content),
    suggestedStyle: String(parsed.suggestedStyle || 'Warm, expressive literary storyteller'),
  });
}

async function formatDialogue(body: JsonObject, ai: GoogleGenAI): Promise<Response> {
  const language = body.language === 'en' ? 'en' : 'ar';
  const content = String(body.content ?? '').trim();
  const speaker1Name = String(body.speaker1Name ?? 'الراوي').trim();
  const speaker2Name = String(body.speaker2Name ?? 'البطل').trim();

  if (!content) {
    return json({
      error: language === 'ar'
        ? 'يرجى كتابة نص القصة قبل التحويل إلى حوار.'
        : 'Story text is required to format dialogue.',
    }, 400);
  }

  const runFormat = async (modelName: string) => ai.models.generateContent({
    model: modelName,
    contents: 'Adapt the following story into a vivid two-speaker audio script using ONLY "' +
      speaker1Name + ':" and "' + speaker2Name +
      ':" at the beginning of each line. Preserve the original language and plot.\n\n' + content,
    config: {
      systemInstruction:
        'You adapt prose stories into clean two-speaker radio drama scripts. Output plain lines prefixed with "SpeakerName: text". No markdown or stage brackets.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  let response;
  try {
    response = await withRetry(() => runFormat('gemini-4-hydrogen'), {
      maxRetries: 2,
      baseDelayMs: 800,
    });
  } catch (primaryErr) {
    if (!isTransientApiError(primaryErr)) throw primaryErr;
    response = await withRetry(() => runFormat('gemini-3.1-flash-lite'), {
      maxRetries: 2,
      baseDelayMs: 800,
    });
  }

  const formatted = (response.text ?? '').trim();
  if (!formatted) {
    throw new Error('Empty formatted dialogue response');
  }
  return json({ content: formatted });
}

async function synthesizeStory(body: JsonObject, ttsAi: GoogleGenAI): Promise<Response> {
  const language = body.language === 'en' ? 'en' : 'ar';
  const text = String(body.text ?? '').trim();
  const mode = body.mode === 'dialogue' ? 'dialogue' : 'single';
  const cartoonProfile = getCartoonVoice(body.cartoonVoiceId);
  const requestedVoice = cartoonProfile?.voiceName ?? String(body.voiceName);
  const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
  const secondaryVoiceName = ALLOWED_VOICES.has(String(body.secondaryVoiceName))
    ? String(body.secondaryVoiceName)
    : 'Puck';
  const customStyle = String(body.stylePrompt ?? '').trim();
  const cartoonStyle = cartoonProfile ? buildCartoonVoiceDirection(cartoonProfile, body.cartoonEnergy) : '';
  const extraStyle = cartoonProfile && customStyle === buildCartoonVoiceDirection(cartoonProfile, body.cartoonEnergy) ? '' : customStyle;
  const stylePrompt = [cartoonStyle, extraStyle].filter(Boolean).join(' ');
  const speaker1Name = String(body.speaker1Name ?? 'الراوي').trim() || 'الراوي';
  const speaker2Name = String(body.speaker2Name ?? 'الشخصية').trim() || 'الشخصية';

  if (!text) {
    return json({
      error: language === 'ar'
        ? 'نص القصة لا يمكن أن يكون فارغاً.'
        : 'Story text cannot be empty.',
    }, 400);
  }

  const synthesizeSingleSegment = async (segment: string) => withRetry(
    () => ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [{
        role: 'user',
        parts: [
          stylePrompt
            ? { text: segment, speechMetadata: { style: stylePrompt } }
            : { text: segment },
        ],
      }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    }),
    { maxRetries: 3, baseDelayMs: 900 },
  );

  const wavSegments: Uint8Array[] = [];

  if (mode === 'dialogue') {
    const turns = parseDialogueScript(text, [speaker1Name, speaker2Name]);
    if (turns.length === 0) {
      return json({
        error: language === 'ar'
          ? 'لم يتم العثور على أسطر حوارية قابلة للقراءة.'
          : 'No readable dialogue lines found.',
      }, 400);
    }

    const distinctSpeakers = new Set(turns.map((turn) => turn.speaker));
    if (distinctSpeakers.size < 2) {
      const singleSegments = splitStoryIntoSegments(text, 900);
      for (const segment of singleSegments) {
        const response = await synthesizeSingleSegment(segment);
        const base64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64) throw new Error('TTS model did not return audio data for segment.');
        wavSegments.push(decodeBase64(base64));
      }
    } else {
      const batches = groupDialogueTurns(turns, 1100);
      for (const batch of batches) {
        const parts = batch.map((turn) => ({
          text: turn.speaker + ': ' + turn.text,
          speechMetadata: {
            speaker: turn.speaker,
            style: stylePrompt || 'Expressive audiobook storytelling performance',
          },
        }));

        const response = await withRetry(
          () => ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-tts',
            contents: [{ role: 'user', parts }],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                multiSpeakerVoiceConfig: {
                  speakerVoiceConfigs: [
                    {
                      speaker: speaker1Name,
                      voiceConfig: {
                        prebuiltVoiceConfig: { voiceName },
                      },
                    },
                    {
                      speaker: speaker2Name,
                      voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: secondaryVoiceName },
                      },
                    },
                  ],
                },
              },
            },
          }),
          { maxRetries: 3, baseDelayMs: 900 },
        );

        const base64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64) throw new Error('Multi-speaker TTS model did not return audio data.');
        wavSegments.push(decodeBase64(base64));
      }
    }
  } else {
    const segments = splitStoryIntoSegments(text, 900);
    for (const segment of segments) {
      const response = await synthesizeSingleSegment(segment);
      const base64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64) throw new Error('TTS model did not return audio data for segment.');
      wavSegments.push(decodeBase64(base64));
    }
  }

  const mergedWav = mergeWavBuffers(wavSegments);
  return json({
    audioBase64: encodeBase64(mergedWav),
    mimeType: 'audio/wav',
    segmentsCount: wavSegments.length,
    byteLength: mergedWav.byteLength,
    durationSeconds: computeWavDurationSeconds(mergedWav),
  });
}

async function previewCartoonVoice(body: JsonObject, ttsAi: GoogleGenAI): Promise<Response> {
  const language = body.language === 'en' ? 'en' : 'ar';
  const profile = getCartoonVoice(body.cartoonVoiceId);
  if (!profile) {
    return json({ error: language === 'ar' ? 'الصوت الكرتوني المحدد غير موجود.' : 'Unknown cartoon voice profile.' }, 400);
  }
  const sampleText = language === 'ar'
    ? 'مرحباً يا أصدقاء! هيا ننطلق في مغامرة ممتعة، فاليوم مليء بالمفاجآت!'
    : 'Hello, friends! Let us begin a wonderful adventure. Today is full of surprises!';
  const response = await withRetry(
    () => ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [{
        role: 'user',
        parts: [{
          text: sampleText,
          speechMetadata: {
            style: buildCartoonVoiceDirection(profile, body.cartoonEnergy),
          },
        }],
      }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: profile.voiceName },
          },
        },
      },
    }),
    { maxRetries: 2, baseDelayMs: 900 },
  );
  const base64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64) throw new Error('TTS model did not return preview audio data.');
  return json({ audioBase64: base64, mimeType: 'audio/wav', voiceName: profile.voiceName });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return json({ ok: true });
    }

    if (!url.pathname.startsWith('/api/')) {
      return json({ error: 'Not found' }, 404);
    }

    if (request.method !== 'POST') {
      return json({ error: 'Method not allowed' }, 405);
    }

    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      return json({
        error: 'GEMINI_API_KEY is not configured. Add it in Cloudflare Workers > Settings > Variables and Secrets.',
      }, 500);
    }

    let body: JsonObject;
    try {
      body = await readJson(request);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message === 'BODY_TOO_LARGE') {
        return json({ error: 'Request body exceeds the 2 MB limit.' }, 413);
      }
      return json({ error: 'Invalid JSON request body.' }, 400);
    }

    const clients = createClients(apiKey);

    try {
      if (url.pathname === '/api/stories/generate') {
        return await generateStory(body, clients.ai);
      }
      if (url.pathname === '/api/stories/format-dialogue') {
        return await formatDialogue(body, clients.ai);
      }
      if (url.pathname === '/api/tts/cartoon-preview') {
        return await previewCartoonVoice(body, clients.ttsAi);
      }
      if (url.pathname === '/api/tts/story') {
        return await synthesizeStory(body, clients.ttsAi);
      }
      return json({ error: 'API endpoint not found' }, 404);
    } catch (error) {
      const language = body.language === 'en' ? 'en' : 'ar';
      const result = formatGeminiApiError(error, language);
      return json({ error: result.message }, result.status);
    }
  },
};
