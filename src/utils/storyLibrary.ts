import { STYLE_PRESETS } from '../data/starterStories';
import type { StoryItem, UiLocale } from '../types/story';

export function createEmptyStoryDraft(
  locale: UiLocale,
  id = `story-${Date.now()}`,
): StoryItem {
  return {
    id,
    title: '',
    content: '',
    category: 'heritage',
    mode: 'single',
    voiceName: 'Charon',
    secondaryVoiceName: 'Puck',
    speaker1Name: locale === 'ar' ? 'الراوي' : 'Narrator',
    speaker2Name: locale === 'ar' ? 'ليلى' : 'Layla',
    stylePresetId: STYLE_PRESETS[0].id,
    customStyle: STYLE_PRESETS[0].prompt,
    updatedAt: new Date().toISOString(),
  };
}

export function upsertUserStory(
  stories: StoryItem[],
  story: StoryItem,
): StoryItem[] {
  const updated = { ...story, updatedAt: new Date().toISOString() };
  const exists = stories.some((item) => item.id === story.id);
  if (exists) {
    return stories.map((item) => (item.id === story.id ? updated : item));
  }
  return [updated, ...stories];
}

export function removeUserStory(
  stories: StoryItem[],
  storyId: string,
): StoryItem[] {
  return stories.filter((item) => item.id !== storyId);
}

/**
 * Loads only user-created stories. Migrates away legacy starter stories
 * from v1 storage if present, never seeding pre-built demo stories.
 */
export function resolveInitialUserStories(
  rawV2: string | null,
  rawV1: string | null,
  legacyStarterIds: Set<string>,
): StoryItem[] {
  if (rawV2 !== null) {
    try {
      const parsed = JSON.parse(rawV2);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      return [];
    }
  }

  if (rawV1 !== null) {
    try {
      const parsed = JSON.parse(rawV1) as StoryItem[];
      if (Array.isArray(parsed)) {
        return parsed.filter((item) => item && !legacyStarterIds.has(item.id));
      }
    } catch {
      return [];
    }
  }

  return [];
}
