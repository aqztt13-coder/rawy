import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWavDurationSeconds,
  countWords,
  estimateDurationSeconds,
  extractWaveformPeaks,
  formatAudioTime,
  formatFileSize,
  groupDialogueTurns,
  mergeWavBuffers,
  parseDialogueScript,
  sanitizeFilename,
  splitStoryIntoSegments,
} from './storyAudio';

function makeMockWav(pcmBytes: number[], sampleRate = 24000): Uint8Array {
  const wav = new Uint8Array(44 + pcmBytes.length);
  const view = new DataView(wav.buffer);
  // RIFF
  wav.set([0x52, 0x49, 0x46, 0x46], 0);
  view.setUint32(4, 36 + pcmBytes.length, true);
  // WAVE
  wav.set([0x57, 0x41, 0x56, 0x45], 8);
  // fmt
  wav.set([0x66, 0x6d, 0x74, 0x20], 12);
  view.setUint32(16, 16, true); // PCM subchunk1 size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  // data
  wav.set([0x64, 0x61, 0x74, 0x61], 36);
  view.setUint32(40, pcmBytes.length, true);
  wav.set(pcmBytes, 44);
  return wav;
}

test('splitStoryIntoSegments preserves all text and respects maxChars', () => {
  const story = [
    'كان يا ما كان في قديم الزمان بحارٌ يقرأ النجوم.',
    'وفي ليلةٍ هادئةٍ أبصر نوراً بعيداً عند الأفق؟ فرفع شراعه ومضى.',
    'وهكذا بدأت الرحلة الطويلة عبر البحر الفسيح حتى بلغ الجزيرة.',
  ].join('\n');

  const segments = splitStoryIntoSegments(story, 125);
  assert.ok(segments.length >= 2);
  for (const seg of segments) {
    assert.ok(seg.length <= 125, `Segment too long: ${seg.length}`);
  }
  const reconstructedWords = segments.join(' ').split(/\s+/).filter(Boolean);
  const originalWords = story.split(/\s+/).filter(Boolean);
  assert.deepEqual(reconstructedWords, originalWords);
});

test('splitStoryIntoSegments returns empty array for blank input', () => {
  assert.deepEqual(splitStoryIntoSegments('   \n  '), []);
});

test('parseDialogueScript maps named speakers and defaults unprefixed lines to speaker 1', () => {
  const script = [
    'في صباحٍ شتويٍّ بارد.',
    'الراوي: استيقظ طارق على صوت المطر.',
    'طارق: هل حان وقت الإبحار الآن؟',
    'الراوي: نعم، السفينة جاهزة.',
  ].join('\n');

  const turns = parseDialogueScript(script, ['الراوي', 'طارق']);
  assert.equal(turns.length, 3);
  assert.equal(turns[0].speaker, 'الراوي');
  assert.ok(turns[0].text.includes('طارق'));
  assert.equal(turns[1].speaker, 'طارق');
  assert.equal(turns[2].speaker, 'الراوي');
});

test('groupDialogueTurns splits batches cleanly by maxChars', () => {
  const turns = [
    { speaker: 'A', text: 'x'.repeat(180) },
    { speaker: 'B', text: 'y'.repeat(180) },
    { speaker: 'A', text: 'z'.repeat(180) },
  ];
  const batches = groupDialogueTurns(turns, 260);
  assert.equal(batches.length, 3);
});

test('mergeWavBuffers concatenates PCM payloads and updates RIFF/data sizes', () => {
  const wav1 = makeMockWav([1, 2, 3, 4]);
  const wav2 = makeMockWav([5, 6, 7, 8, 9, 10]);
  const merged = mergeWavBuffers([wav1, wav2]);

  assert.equal(merged.length, 44 + 10);
  const view = new DataView(merged.buffer);
  assert.equal(view.getUint32(4, true), 36 + 10);
  assert.equal(view.getUint32(40, true), 10);
  assert.deepEqual(Array.from(merged.slice(44)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('computeWavDurationSeconds calculates exact duration from header', () => {
  // 24000 Hz * 2 bytes/sample = 48000 bytes/sec
  const oneSecondPcm = new Array(48000).fill(0);
  const wav = makeMockWav(oneSecondPcm, 24000);
  assert.equal(computeWavDurationSeconds(wav), 1);
});

test('formatting and filename helpers work accurately', () => {
  assert.equal(countWords('أهلاً بكم في عالم القصص'), 5);
  assert.ok(estimateDurationSeconds('كلمة '.repeat(130)) >= 55);
  assert.equal(formatAudioTime(75), '01:15');
  assert.equal(formatFileSize(512000), '500 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
  assert.equal(sanitizeFilename('حكاية البوصلة: الجزء 1'), 'حكاية-البوصلة-الجزء-1.wav');
});

test('extractWaveformPeaks returns normalized bars within [0.15, 1]', () => {
  const pcm: number[] = [];
  for (let i = 0; i < 64; i++) {
    const val = i * 400;
    pcm.push(val & 0xff, (val >> 8) & 0xff);
  }
  const wav = makeMockWav(pcm);
  const peaks = extractWaveformPeaks(wav, 16);
  assert.equal(peaks.length, 16);
  for (const peak of peaks) {
    assert.ok(peak >= 0.15 && peak <= 1, `Out-of-range peak: ${peak}`);
  }
});
