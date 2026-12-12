import { useEffect, useRef, useState } from 'react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { StoryEditorPanel } from './components/StoryEditorPanel';
import { StoryLibraryPanel } from './components/StoryLibraryPanel';
import { VoiceStudioPanel } from './components/VoiceStudioPanel';
import { UI_COPY } from './data/copy';
import { STARTER_STORIES, VOICE_PROFILES } from './data/starterStories';
import type {
  GeneratedAudioAsset,
  StoryCategory,
  StoryItem,
  UiLocale,
} from './types/story';
import { extractWaveformPeaks } from './utils/storyAudio';
import {
  createEmptyStoryDraft,
  removeUserStory,
  resolveInitialUserStories,
  upsertUserStory,
} from './utils/storyLibrary';

const USER_STORAGE_KEY = 'rawi_user_stories_v2';
const LEGACY_STORAGE_KEY = 'rawi_stories_v1';
const LEGACY_STARTER_IDS = new Set(STARTER_STORIES.map((s) => s.id));

function loadUserStories(): StoryItem[] {
  try {
    return resolveInitialUserStories(
      localStorage.getItem(USER_STORAGE_KEY),
      localStorage.getItem(LEGACY_STORAGE_KEY),
      LEGACY_STARTER_IDS,
    );
  } catch {
    return [];
  }
}

function base64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export default function App() {
  const [locale, setLocale] = useState<UiLocale>('ar');
  const [stories, setStories] = useState<StoryItem[]>(loadUserStories);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(() => {
    const initial = loadUserStories();
    return initial.length > 0 ? initial[0].id : null;
  });
  const [draftStory, setDraftStory] = useState<StoryItem>(() =>
    createEmptyStoryDraft('ar'),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<StoryCategory | 'all'>('all');

  const [audioByStoryId, setAudioByStoryId] = useState<Record<string, GeneratedAudioAsset>>({});
  const [peaksByStoryId, setPeaksByStoryId] = useState<Record<string, number[]>>({});

  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isDraftingAi, setIsDraftingAi] = useState(false);
  const [isFormattingDialogue, setIsFormattingDialogue] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const objectUrlsRef = useRef<string[]>([]);

  const t = UI_COPY[locale];
  const savedMatch = activeStoryId
    ? stories.find((s) => s.id === activeStoryId)
    : undefined;
  const isSavedInLibrary = Boolean(savedMatch);
  const activeStory = savedMatch ?? draftStory;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  useEffect(() => {
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(stories));
    } catch {
      // Ignore storage quota errors
    }
  }, [stories]);

  useEffect(() => {
    return () => {
      for (const url of objectUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const updateActiveStory = (patch: Partial<StoryItem>) => {
    if (
      (patch.content !== undefined && patch.content.trim()) ||
      (patch.title !== undefined && patch.title.trim())
    ) {
      setValidationError(null);
    }
    setApiError(null);

    if (isSavedInLibrary) {
      setStories((prev) =>
        upsertUserStory(prev, { ...activeStory, ...patch }),
      );
    } else {
      setDraftStory((prev) => ({
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      }));
    }
  };

  const commitStoryToLibrary = (storyToSave: StoryItem): StoryItem => {
    const normalized: StoryItem = {
      ...storyToSave,
      title: storyToSave.title.trim() || t.untitledStory,
      updatedAt: new Date().toISOString(),
    };
    setStories((prev) => upsertUserStory(prev, normalized));
    setActiveStoryId(normalized.id);
    return normalized;
  };

  const handleSaveToLibrary = () => {
    if (!activeStory.title.trim() && !activeStory.content.trim()) {
      setValidationError(t.validationEmptySave);
      return;
    }
    setValidationError(null);
    commitStoryToLibrary(activeStory);
  };

  const handleCreateNewStory = () => {
    if (!isSavedInLibrary && (draftStory.title.trim() || draftStory.content.trim())) {
      setStories((prev) =>
        upsertUserStory(prev, {
          ...draftStory,
          title: draftStory.title.trim() || t.untitledStory,
        }),
      );
    }
    setDraftStory(createEmptyStoryDraft(locale));
    setActiveStoryId(null);
    setValidationError(null);
    setApiError(null);
  };

  const handleDeleteStory = (storyId: string) => {
    const prevAsset = audioByStoryId[storyId];
    if (prevAsset?.audioUrl) {
      URL.revokeObjectURL(prevAsset.audioUrl);
    }
    setAudioByStoryId((prev) => {
      const next = { ...prev };
      delete next[storyId];
      return next;
    });

    setStories((prev) => {
      const remaining = removeUserStory(prev, storyId);
      if (activeStoryId === storyId) {
        if (remaining.length > 0) {
          setActiveStoryId(remaining[0].id);
        } else {
          setActiveStoryId(null);
          setDraftStory(createEmptyStoryDraft(locale));
        }
      }
      return remaining;
    });
  };

  const handleGenerateDraft = async (topic: string, length: 'short' | 'medium') => {
    setIsDraftingAi(true);
    setApiError(null);
    setValidationError(null);
    try {
      const response = await fetch('/api/stories/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          language: locale,
          category: activeStory.category,
          mode: activeStory.mode,
          speaker1Name: activeStory.speaker1Name,
          speaker2Name: activeStory.speaker2Name,
          length,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to draft story');
      }
      const drafted: StoryItem = {
        ...activeStory,
        title: data.title,
        content: data.content,
        customStyle: data.suggestedStyle || activeStory.customStyle,
      };
      commitStoryToLibrary(drafted);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to generate story draft.');
    } finally {
      setIsDraftingAi(false);
    }
  };

  const handleFormatDialogue = async () => {
    if (!activeStory.content.trim()) {
      setValidationError(t.validationEmptyStory);
      return;
    }
    setIsFormattingDialogue(true);
    setApiError(null);
    try {
      const response = await fetch('/api/stories/format-dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: activeStory.content,
          speaker1Name: activeStory.speaker1Name,
          speaker2Name: activeStory.speaker2Name,
          language: locale,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to format dialogue');
      }
      updateActiveStory({ content: data.content });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to format dialogue.');
    } finally {
      setIsFormattingDialogue(false);
    }
  };

  const handleGenerateAudio = async () => {
    if (!activeStory.content.trim()) {
      setValidationError(t.validationEmptyStory);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setIsGeneratingAudio(true);

    const targetStory = isSavedInLibrary
      ? activeStory
      : commitStoryToLibrary(activeStory);

    try {
      const response = await fetch('/api/tts/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: targetStory.content,
          mode: targetStory.mode,
          voiceName: targetStory.voiceName,
          secondaryVoiceName: targetStory.secondaryVoiceName,
          speaker1Name: targetStory.speaker1Name,
          speaker2Name: targetStory.speaker2Name,
          stylePrompt: targetStory.customStyle,
          language: locale,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Audio generation failed.');
      }

      const wavBytes = base64ToUint8Array(data.audioBase64);
      const blob = new Blob([wavBytes], { type: data.mimeType || 'audio/wav' });
      const audioUrl = URL.createObjectURL(blob);
      objectUrlsRef.current.push(audioUrl);

      const prevAsset = audioByStoryId[targetStory.id];
      if (prevAsset?.audioUrl) {
        URL.revokeObjectURL(prevAsset.audioUrl);
      }

      const primaryProfile = VOICE_PROFILES.find((v) => v.id === targetStory.voiceName);
      const secondaryProfile = VOICE_PROFILES.find(
        (v) => v.id === targetStory.secondaryVoiceName,
      );
      const primaryLabel =
        locale === 'ar'
          ? primaryProfile?.labelAr ?? targetStory.voiceName
          : primaryProfile?.labelEn ?? targetStory.voiceName;
      const secondaryLabel =
        locale === 'ar'
          ? secondaryProfile?.labelAr ?? targetStory.secondaryVoiceName
          : secondaryProfile?.labelEn ?? targetStory.secondaryVoiceName;

      const voiceSummary =
        targetStory.mode === 'dialogue'
          ? `${primaryLabel} + ${secondaryLabel}`
          : primaryLabel;

      const peaks = extractWaveformPeaks(wavBytes, 48);

      setPeaksByStoryId((prev) => ({
        ...prev,
        [targetStory.id]: peaks,
      }));
      setAudioByStoryId((prev) => ({
        ...prev,
        [targetStory.id]: {
          storyId: targetStory.id,
          audioUrl,
          mimeType: data.mimeType || 'audio/wav',
          durationSeconds: Number(data.durationSeconds || 0),
          byteLength: Number(data.byteLength || wavBytes.byteLength),
          segmentsCount: Number(data.segmentsCount || 1),
          generatedAt: new Date().toISOString(),
          mode: targetStory.mode,
          voiceSummary,
        },
      }));
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to generate audio file.');
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const activeAudio = audioByStoryId[activeStory.id] ?? null;
  const activePeaks = peaksByStoryId[activeStory.id] ?? new Array(48).fill(0.35);

  return (
    <div id="studio" className="min-h-screen flex flex-col bg-[#F3F0E9] text-[#192A3A]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#30465B] bg-[#17293B]/95 shadow-lg backdrop-blur">
        <div className="mx-auto flex min-h-[76px] w-full max-w-[1680px] items-center justify-between gap-6 px-4 sm:px-7 lg:px-10">
          <a
            href="#studio"
            className="shrink-0 whitespace-nowrap text-2xl font-bold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {t.brand}
          </a>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-semibold text-white/75 md:flex"
          >
            <a
              href="#library"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-white"
            >
              {t.navLibrary}
            </a>
            <a
              href="#editor"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-white"
            >
              {t.navEditor}
            </a>
            <a
              href="#voice"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-white"
            >
              {t.navVoice}
            </a>
            <a
              href="#player"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-white"
            >
              {t.navPlayer}
            </a>
          </nav>

          <button
            type="button"
            onClick={handleCreateNewStory}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-xl bg-[#C18B55] px-5 py-2.5 text-sm font-bold text-[#17293B] shadow-sm transition-colors hover:bg-[#D1A16E]"
          >
            {t.newStory}
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-7 px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
        {/* Workspace Title & Language Switcher Toolbar */}
        <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[#30465B] bg-gradient-to-l from-[#20384E] to-[#17293B] p-6 shadow-[0_14px_35px_rgba(23,41,59,0.15)] sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-3xl">
            <h1
              className="text-2xl font-bold leading-tight text-white sm:text-3xl"
              style={{ fontFamily: 'var(--font-serif)', textWrap: 'balance' }}
            >
              {t.heroTitle}
            </h1>
            <p className="mt-2 text-sm leading-7 text-[#D5DEE5] sm:text-base">
              {t.heroSubtitle}
            </p>
          </div>

          {/* Language Toggle in Workspace Toolbar */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex shrink-0 self-start items-center rounded-xl border border-white/20 bg-white/10 p-1 sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={locale === 'ar'}
              onClick={() => setLocale('ar')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                locale === 'ar'
                  ? 'bg-[#F4E8D8] text-[#17293B] shadow-sm'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              aria-pressed={locale === 'en'}
              onClick={() => setLocale('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                locale === 'en'
                  ? 'bg-[#111315] text-white'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Organized studio workspace */}
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12 xl:gap-7">
          {/* Main manuscript area */}
          <section className="order-1 min-w-0 xl:col-span-7">
            <StoryEditorPanel
              story={activeStory}
              locale={locale}
              isSavedInLibrary={isSavedInLibrary}
              isDraftingAi={isDraftingAi}
              isFormattingDialogue={isFormattingDialogue}
              validationError={validationError}
              onChangeStory={updateActiveStory}
              onSaveToLibrary={handleSaveToLibrary}
              onGenerateDraft={handleGenerateDraft}
              onFormatDialogue={handleFormatDialogue}
            />
          </section>

          {/* Voice controls beside the manuscript */}
          <aside className="order-2 min-w-0 xl:col-span-5">
            <VoiceStudioPanel
              story={activeStory}
              locale={locale}
              isGeneratingAudio={isGeneratingAudio}
              apiError={apiError}
              onChangeStory={updateActiveStory}
              onGenerateAudio={handleGenerateAudio}
            />
          </aside>

          {/* Full-width audio player */}
          <div className="order-3 min-w-0 xl:col-span-12">
            <AudioPlayerBar
              storyTitle={activeStory.title}
              audioAsset={activeAudio}
              waveformPeaks={activePeaks}
              locale={locale}
            />
          </div>

          {/* Full-width story library */}
          <div className="order-4 min-w-0 xl:col-span-12">
            <StoryLibraryPanel
              stories={stories}
              activeStoryId={isSavedInLibrary ? activeStory.id : null}
              audioByStoryId={audioByStoryId}
              locale={locale}
              searchQuery={searchQuery}
              categoryFilter={categoryFilter}
              onSearchChange={setSearchQuery}
              onCategoryChange={setCategoryFilter}
              onSelectStory={(id) => {
                setActiveStoryId(id);
                setValidationError(null);
                setApiError(null);
              }}
              onDeleteStory={handleDeleteStory}
            />
          </div>
        </div>

      </main>
    </div>
  );
}
