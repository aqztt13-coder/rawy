import type { VoiceId } from '../data/voiceCatalog';

export type NarrationMode = 'single' | 'dialogue';

export type { VoiceId } from '../data/voiceCatalog';

export type StoryCategory = 'heritage' | 'children' | 'adventure' | 'dialogue';

export type UiLocale = 'ar' | 'en';

export interface StoryItem {
  id: string;
  title: string;
  content: string;
  category: StoryCategory;
  mode: NarrationMode;
  voiceName: VoiceId;
  secondaryVoiceName: VoiceId;
  speaker1Name: string;
  speaker2Name: string;
  stylePresetId: string;
  customStyle: string;
  cartoonVoiceId?: string;
  cartoonEnergy?: number;
  coverImage?: string;
  updatedAt: string;
}

export interface GeneratedAudioAsset {
  storyId: string;
  audioUrl: string;
  mimeType: string;
  durationSeconds: number;
  byteLength: number;
  segmentsCount: number;
  generatedAt: string;
  mode: NarrationMode;
  voiceSummary: string;
}
