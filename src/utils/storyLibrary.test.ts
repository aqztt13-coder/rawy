import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyStoryDraft,
  removeUserStory,
  resolveInitialUserStories,
  upsertUserStory,
} from './storyLibrary';

test('resolveInitialUserStories returns empty array on fresh install without starter stories', () => {
  const result = resolveInitialUserStories(null, null, new Set(['starter-1']));
  assert.deepEqual(result, []);
});

test('resolveInitialUserStories strips legacy starter stories when migrating from v1', () => {
  const legacyV1 = JSON.stringify([
    { id: 'starter-1', title: 'Old Starter', content: 'old' },
    { id: 'user-123', title: 'My Custom Story', content: 'hello' },
  ]);
  const result = resolveInitialUserStories(null, legacyV1, new Set(['starter-1']));
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'user-123');
});

test('resolveInitialUserStories preserves v2 user library including empty array', () => {
  assert.deepEqual(resolveInitialUserStories('[]', null, new Set(['starter-1'])), []);
  const v2 = JSON.stringify([{ id: 'user-99', title: 'Saved', content: 'text' }]);
  const loaded = resolveInitialUserStories(v2, null, new Set(['starter-1']));
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, 'user-99');
});

test('upsertUserStory inserts new story at front and updates existing in place', () => {
  const draft = createEmptyStoryDraft('ar', 'u1');
  draft.title = 'رحلة النجم';
  draft.content = 'قصة قصيرة';

  const added = upsertUserStory([], draft);
  assert.equal(added.length, 1);
  assert.equal(added[0].title, 'رحلة النجم');

  const modified = { ...added[0], title: 'رحلة النجم المضيء' };
  const updated = upsertUserStory(added, modified);
  assert.equal(updated.length, 1);
  assert.equal(updated[0].title, 'رحلة النجم المضيء');
});

test('removeUserStory deletes even the last story cleanly', () => {
  const draft = createEmptyStoryDraft('ar', 'u1');
  const remaining = removeUserStory([draft], 'u1');
  assert.deepEqual(remaining, []);
});
