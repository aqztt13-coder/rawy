import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractErrorMessage,
  formatGeminiApiError,
  isTransientApiError,
  withRetry,
} from './apiRetry';

test('isTransientApiError detects 503 UNAVAILABLE and 429 errors', () => {
  const err503 = new Error(
    '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}',
  );
  assert.equal(isTransientApiError(err503), true);
  assert.equal(isTransientApiError(new Error('RESOURCE_EXHAUSTED 429')), true);
  assert.equal(isTransientApiError(new Error('API_KEY_INVALID')), false);
});

test('withRetry retries transient errors and succeeds when subsequent attempt passes', async () => {
  let attempts = 0;
  const delays: number[] = [];

  const result = await withRetry(
    async () => {
      attempts += 1;
      if (attempts < 3) {
        throw new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}');
      }
      return 'ok';
    },
    {
      maxRetries: 3,
      baseDelayMs: 100,
      sleep: async (ms) => {
        delays.push(ms);
      },
    },
  );

  assert.equal(result, 'ok');
  assert.equal(attempts, 3);
  assert.equal(delays.length, 2);
});

test('withRetry does not retry non-transient errors', async () => {
  let attempts = 0;
  await assert.rejects(
    () =>
      withRetry(
        async () => {
          attempts += 1;
          throw new Error('API_KEY_INVALID');
        },
        {
          maxRetries: 3,
          baseDelayMs: 10,
          sleep: async () => {},
        },
      ),
    /API_KEY_INVALID/,
  );
  assert.equal(attempts, 1);
});

test('formatGeminiApiError turns raw 503 JSON into clean localized user message', () => {
  const err503 = new Error(
    '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}',
  );
  const ar = formatGeminiApiError(err503, 'ar');
  assert.equal(ar.status, 503);
  assert.ok(!ar.message.includes('{'));
  assert.ok(ar.message.includes('503'));

  const en = formatGeminiApiError(err503, 'en');
  assert.equal(en.status, 503);
  assert.ok(en.message.includes('high demand'));
  assert.equal(extractErrorMessage(err503), 'This model is currently experiencing high demand.');
});
