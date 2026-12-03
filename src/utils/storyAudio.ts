export interface DialogueTurn {
  speaker: string;
  text: string;
}

/**
 * Splits a story into narration-friendly segments without exceeding maxChars,
 * preferring paragraph and sentence boundaries.
 */
export function splitStoryIntoSegments(text: string, maxChars = 900): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [];
  }

  const safeLimit = Math.max(120, maxChars);
  const paragraphs = normalized
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const segments: string[] = [];
  let current = '';

  const pushSegment = (piece: string) => {
    const trimmed = piece.trim();
    if (!trimmed) return;
    if (!current) {
      current = trimmed;
    } else if (current.length + 1 + trimmed.length <= safeLimit) {
      current = `${current}\n${trimmed}`;
    } else {
      segments.push(current);
      current = trimmed;
    }
  };

  for (const para of paragraphs) {
    if (para.length <= safeLimit) {
      pushSegment(para);
      continue;
    }

    // Split long paragraph on sentence terminators (Arabic & Latin)
    const sentences = para
      .split(/(?<=[.!?\u061F\u061B])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      if (sentence.length <= safeLimit) {
        pushSegment(sentence);
        continue;
      }

      // Fallback: split oversized sentence by words
      const words = sentence.split(/\s+/).filter(Boolean);
      let chunk = '';
      for (const word of words) {
        if (!chunk) {
          chunk = word;
        } else if (chunk.length + 1 + word.length <= safeLimit) {
          chunk = `${chunk} ${word}`;
        } else {
          pushSegment(chunk);
          chunk = word;
        }
      }
      if (chunk) {
        pushSegment(chunk);
      }
    }
  }

  if (current) {
    segments.push(current);
  }

  return segments;
}

/**
 * Parses a story script into two-speaker dialogue turns.
 * Lines formatted as "Name: line" are mapped to speakers[0] or speakers[1].
 * Unprefixed narration lines default to speakers[0].
 */
export function parseDialogueScript(
  text: string,
  speakers: [string, string],
): DialogueTurn[] {
  const speakerA = speakers[0].trim() || 'الراوي';
  const speakerB = speakers[1].trim() || 'الشخصية';
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const turns: DialogueTurn[] = [];
  const discoveredSpeakers: string[] = [];

  for (const line of lines) {
    const match = line.match(/^([^:\n]{1,36}):\s*(.+)$/);
    let assignedSpeaker = speakerA;
    let spokenText = line;

    if (match) {
      const rawName = match[1].trim();
      const body = match[2].trim();
      if (!body) continue;
      spokenText = body;

      if (rawName === speakerA) {
        assignedSpeaker = speakerA;
      } else if (rawName === speakerB) {
        assignedSpeaker = speakerB;
      } else {
        if (!discoveredSpeakers.includes(rawName)) {
          discoveredSpeakers.push(rawName);
        }
        const idx = discoveredSpeakers.indexOf(rawName);
        assignedSpeaker = idx === 0 ? speakerA : speakerB;
      }
    }

    const lastTurn = turns[turns.length - 1];
    if (lastTurn && lastTurn.speaker === assignedSpeaker && lastTurn.text.length + spokenText.length < 700) {
      lastTurn.text = `${lastTurn.text} ${spokenText}`;
    } else {
      turns.push({ speaker: assignedSpeaker, text: spokenText });
    }
  }

  return turns;
}

/**
 * Groups dialogue turns into batches within maxChars for multi-speaker synthesis.
 */
export function groupDialogueTurns(
  turns: DialogueTurn[],
  maxChars = 1100,
): DialogueTurn[][] {
  if (turns.length === 0) return [];
  const safeLimit = Math.max(200, maxChars);
  const batches: DialogueTurn[][] = [];
  let currentBatch: DialogueTurn[] = [];
  let currentChars = 0;

  for (const turn of turns) {
    const turnLen = turn.text.length + turn.speaker.length + 4;
    if (currentBatch.length > 0 && currentChars + turnLen > safeLimit) {
      batches.push(currentBatch);
      currentBatch = [turn];
      currentChars = turnLen;
    } else {
      currentBatch.push(turn);
      currentChars += turnLen;
    }
  }

  if (currentBatch.length > 0) {
    batches.push(currentBatch);
  }

  return batches;
}

interface ParsedWav {
  headerPrefix: Uint8Array;
  pcmData: Uint8Array;
}

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[start + i] ?? 0);
  }
  return out;
}

function parseWav(wav: Uint8Array): ParsedWav {
  if (wav.length < 44) {
    throw new Error('Invalid WAV buffer: shorter than 44 bytes');
  }
  if (readAscii(wav, 0, 4) !== 'RIFF' || readAscii(wav, 8, 4) !== 'WAVE') {
    throw new Error('Invalid WAV buffer: missing RIFF/WAVE header');
  }

  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  let offset = 12;
  while (offset + 8 <= wav.length) {
    const chunkId = readAscii(wav, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    if (chunkId === 'data') {
      const clampedEnd = Math.min(wav.length, dataStart + chunkSize);
      return {
        headerPrefix: wav.slice(0, 36),
        pcmData: wav.slice(dataStart, clampedEnd),
      };
    }
    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  // Fallback for standard 44-byte header
  return {
    headerPrefix: wav.slice(0, 36),
    pcmData: wav.slice(44),
  };
}

/**
 * Merges multiple 24kHz 16-bit mono WAV files into one valid WAV buffer
 * by preserving the format header and concatenating raw PCM payloads.
 */
export function mergeWavBuffers(buffers: Uint8Array[]): Uint8Array {
  if (buffers.length === 0) {
    throw new Error('Cannot merge an empty list of WAV buffers');
  }
  if (buffers.length === 1) {
    return new Uint8Array(buffers[0]);
  }

  const parsed = buffers.map(parseWav);
  const totalPcmLength = parsed.reduce((sum, item) => sum + item.pcmData.length, 0);
  const output = new Uint8Array(44 + totalPcmLength);

  // Copy RIFF + fmt header (36 bytes) from first WAV
  output.set(parsed[0].headerPrefix, 0);

  // Write 'data' subchunk header
  output[36] = 0x64; // d
  output[37] = 0x61; // a
  output[38] = 0x74; // t
  output[39] = 0x61; // a

  const view = new DataView(output.buffer);
  view.setUint32(4, 36 + totalPcmLength, true);
  view.setUint32(40, totalPcmLength, true);

  let writeOffset = 44;
  for (const item of parsed) {
    output.set(item.pcmData, writeOffset);
    writeOffset += item.pcmData.length;
  }

  return output;
}

/**
 * Computes exact duration in seconds from a WAV file header and PCM payload size.
 */
export function computeWavDurationSeconds(wav: Uint8Array): number {
  const parsed = parseWav(wav);
  if (wav.length < 32) return 0;
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const byteRate = view.getUint32(28, true);
  if (!byteRate) return 0;
  return parsed.pcmData.length / byteRate;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function estimateDurationSeconds(text: string, speed = 1): number {
  const words = countWords(text);
  if (words === 0) return 0;
  const wordsPerSecond = (130 / 60) * Math.max(0.5, speed);
  return Math.max(1, Math.round(words / wordsPerSecond));
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function sanitizeFilename(title: string): string {
  const cleaned = title
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  const base = cleaned || 'rawi-story';
  return base.toLowerCase().endsWith('.wav') ? base : `${base}.wav`;
}

/**
 * Extracts normalized [0.15..1] amplitude bars directly from 16-bit PCM WAV bytes.
 */
export function extractWaveformPeaks(wav: Uint8Array, barCount = 48): number[] {
  const count = Math.max(8, barCount);
  try {
    const parsed = parseWav(wav);
    const pcm = parsed.pcmData;
    const totalSamples = Math.floor(pcm.length / 2);
    if (totalSamples === 0) {
      return new Array(count).fill(0.2);
    }

    const view = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength);
    const samplesPerBar = Math.max(1, Math.floor(totalSamples / count));
    const rawPeaks: number[] = [];
    let globalMax = 0;

    for (let i = 0; i < count; i++) {
      const startSample = i * samplesPerBar;
      const endSample = Math.min(totalSamples, startSample + samplesPerBar);
      let barMax = 0;
      const step = Math.max(1, Math.floor((endSample - startSample) / 64));
      for (let s = startSample; s < endSample; s += step) {
        const val = Math.abs(view.getInt16(s * 2, true));
        if (val > barMax) barMax = val;
      }
      rawPeaks.push(barMax);
      if (barMax > globalMax) globalMax = barMax;
    }

    if (globalMax === 0) {
      return new Array(count).fill(0.2);
    }

    return rawPeaks.map((p) => Number((0.15 + 0.85 * (p / globalMax)).toFixed(3)));
  } catch {
    return new Array(count).fill(0.25);
  }
}
