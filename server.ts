import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  computeWavDurationSeconds,
  groupDialogueTurns,
  mergeWavBuffers,
  parseDialogueScript,
  splitStoryIntoSegments,
} from './src/utils/storyAudio.ts';
import { formatGeminiApiError, isTransientApiError, withRetry } from './src/utils/apiRetry.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// TTS models with speechMetadata and speechConfig require v1beta on SDK >= 3.0.0.
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Kore', 'Charon', 'Puck', 'Fenrir', 'Zephyr']);

function ensureApiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_API_KEY.trim()) {
    res.status(500).json({
      error:
        'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Generate an original story draft (single narrator or 2-speaker script)
  app.post('/api/stories/generate', async (req, res) => {
    if (!ensureApiKey(res)) return;

    const topic = String(req.body?.topic ?? '').trim();
    const language = req.body?.language === 'en' ? 'en' : 'ar';
    const category = String(req.body?.category ?? 'heritage');
    const mode = req.body?.mode === 'dialogue' ? 'dialogue' : 'single';
    const speaker1Name = String(req.body?.speaker1Name ?? (language === 'ar' ? 'الراوي' : 'Narrator')).trim();
    const speaker2Name = String(req.body?.speaker2Name ?? (language === 'ar' ? 'طارق' : 'Tariq')).trim();
    const lengthOption = req.body?.length === 'medium' ? 'medium' : 'short';

    if (!topic) {
      res.status(400).json({
        error:
          language === 'ar'
            ? 'يرجى كتابة فكرة أو موضوع القصة أولاً.'
            : 'Please enter a story idea or topic first.',
      });
      return;
    }

    const wordTarget = lengthOption === 'medium' ? '260-340' : '120-180';
    const langInstruction =
      language === 'ar'
        ? 'Write in eloquent, natural, expressive Modern Standard Arabic suitable for audiobook narration. Include clear punctuation and subtle vocal pacing.'
        : 'Write in vivid, expressive literary English suitable for audiobook narration with natural pacing.';

    const modeInstruction =
      mode === 'dialogue'
        ? `Format the entire story as a dramatic two-speaker audio script using ONLY the exact speaker prefixes "${speaker1Name}:" and "${speaker2Name}:" at the start of each line.`
        : 'Write the story as a cohesive single-narrator literary prose tale without speaker prefixes.';

    const runDraft = async (modelName: string) =>
      ai.models.generateContent({
        model: modelName,
        contents: `Create a ${category} story about: ${topic}. Target length: ${wordTarget} words. ${modeInstruction}`,
        config: {
          systemInstruction: `You are an acclaimed literary storyteller and audio drama writer. ${langInstruction} Avoid markdown formatting, asterisks, or bullet points in the story body.`,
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

    try {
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

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (!parsed.content) {
        throw new Error('Model returned empty story content');
      }

      res.json({
        title: String(parsed.title || topic),
        content: String(parsed.content),
        suggestedStyle: String(parsed.suggestedStyle || 'Warm, expressive literary storyteller'),
      });
    } catch (err) {
      const { status, message } = formatGeminiApiError(err, language);
      res.status(status).json({ error: message });
    }
  });

  // Format an existing story into a 2-speaker dialogue script
  app.post('/api/stories/format-dialogue', async (req, res) => {
    if (!ensureApiKey(res)) return;

    const language = req.body?.language === 'en' ? 'en' : 'ar';
    const content = String(req.body?.content ?? '').trim();
    const speaker1Name = String(req.body?.speaker1Name ?? 'الراوي').trim();
    const speaker2Name = String(req.body?.speaker2Name ?? 'البطل').trim();

    if (!content) {
      res.status(400).json({
        error:
          language === 'ar'
            ? 'يرجى كتابة نص القصة قبل التحويل إلى حوار.'
            : 'Story text is required to format dialogue.',
      });
      return;
    }

    const runFormat = async (modelName: string) =>
      ai.models.generateContent({
        model: modelName,
        contents: `Adapt the following story into a vivid two-speaker audio script using ONLY "${speaker1Name}:" and "${speaker2Name}:" at the beginning of each line. Preserve the original language and plot.\n\n${content}`,
        config: {
          systemInstruction:
            'You adapt prose stories into clean two-speaker radio drama scripts. Output plain lines prefixed with "SpeakerName: text". No markdown or stage brackets.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

    try {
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
      res.json({ content: formatted });
    } catch (err) {
      const { status, message } = formatGeminiApiError(err, language);
      res.status(status).json({ error: message });
    }
  });

  // Synthesize story audio (.wav)
  app.post('/api/tts/story', async (req, res) => {
    if (!ensureApiKey(res)) return;

    const language = req.body?.language === 'en' ? 'en' : 'ar';
    const text = String(req.body?.text ?? '').trim();
    const mode = req.body?.mode === 'dialogue' ? 'dialogue' : 'single';
    const voiceName = ALLOWED_VOICES.has(req.body?.voiceName) ? req.body.voiceName : 'Kore';
    const secondaryVoiceName = ALLOWED_VOICES.has(req.body?.secondaryVoiceName)
      ? req.body.secondaryVoiceName
      : 'Puck';
    const stylePrompt = String(req.body?.stylePrompt ?? '').trim();
    const speaker1Name = String(req.body?.speaker1Name ?? 'الراوي').trim() || 'الراوي';
    const speaker2Name = String(req.body?.speaker2Name ?? 'الشخصية').trim() || 'الشخصية';

    if (!text) {
      res.status(400).json({
        error:
          language === 'ar'
            ? 'نص القصة لا يمكن أن يكون فارغاً.'
            : 'Story text cannot be empty.',
      });
      return;
    }

    const synthesizeSingleSegment = async (seg: string) =>
      withRetry(
        () =>
          ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  stylePrompt
                    ? { text: seg, speechMetadata: { style: stylePrompt } }
                    : { text: seg },
                ],
              },
            ],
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

    try {
      const wavSegments: Uint8Array[] = [];

      if (mode === 'dialogue') {
        const turns = parseDialogueScript(text, [speaker1Name, speaker2Name]);
        if (turns.length === 0) {
          res.status(400).json({
            error:
              language === 'ar'
                ? 'لم يتم العثور على أسطر حوارية قابلة للقراءة.'
                : 'No readable dialogue lines found.',
          });
          return;
        }

        const distinctSpeakers = new Set(turns.map((t) => t.speaker));
        // If only 1 speaker appears in the text, route cleanly via single-speaker TTS
        if (distinctSpeakers.size < 2) {
          const singleSegments = splitStoryIntoSegments(text, 900);
          for (const seg of singleSegments) {
            const response = await synthesizeSingleSegment(seg);
            const b64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (!b64) {
              throw new Error('TTS model did not return audio data for segment.');
            }
            wavSegments.push(new Uint8Array(Buffer.from(b64, 'base64')));
          }
        } else {
          const batches = groupDialogueTurns(turns, 1100);
          for (const batch of batches) {
            const parts = batch.map((turn) => ({
              text: `${turn.speaker}: ${turn.text}`,
              speechMetadata: {
                speaker: turn.speaker,
                style: stylePrompt || 'Expressive audiobook storytelling performance',
              },
            }));

            const response = await withRetry(
              () =>
                ttsAi.models.generateContent({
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

            const b64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (!b64) {
              throw new Error('Multi-speaker TTS model did not return audio data.');
            }
            wavSegments.push(new Uint8Array(Buffer.from(b64, 'base64')));
          }
        }
      } else {
        const segments = splitStoryIntoSegments(text, 900);
        for (const seg of segments) {
          const response = await synthesizeSingleSegment(seg);
          const b64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (!b64) {
            throw new Error('TTS model did not return audio data for story segment.');
          }
          wavSegments.push(new Uint8Array(Buffer.from(b64, 'base64')));
        }
      }

      const mergedWav = mergeWavBuffers(wavSegments);
      const durationSeconds = computeWavDurationSeconds(mergedWav);
      const audioBase64 = Buffer.from(mergedWav).toString('base64');

      res.json({
        audioBase64,
        mimeType: 'audio/wav',
        segmentsCount: wavSegments.length,
        byteLength: mergedWav.byteLength,
        durationSeconds,
      });
    } catch (err) {
      const { status, message } = formatGeminiApiError(err, language);
      res.status(status).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Rawi Story Audio Studio listening on http://localhost:${port}`);
  });
}

startServer();
