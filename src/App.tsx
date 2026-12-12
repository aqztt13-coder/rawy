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
    <div id="studio" className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#111315]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-neutral-200 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-[72px] flex items-center justify-between gap-6">
          <a
            href="#studio"
            className="text-xl font-bold tracking-tight text-[#111315] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {t.brand}
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-600"
          >
            <a
              href="#library"
              className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navLibrary}
            </a>
            <a
              href="#editor"
              className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navEditor}
            </a>
            <a
              href="#voice"
              className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navVoice}
            </a>
            <a
              href="#player"
              className="hover:text-[#111315] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navPlayer}
            </a>
          </nav>

          <button
            type="button"
            onClick={handleCreateNewStory}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#111315] rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.newStory}
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {/* Workspace Title & Language Switcher Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-neutral-200/80 pb-3.5">
          <div className="max-w-2xl">
            <h1
              className="text-xl sm:text-2xl font-bold text-[#111315] leading-tight"
              style={{ fontFamily: 'var(--font-serif)', textWrap: 'balance' }}
            >
              {t.heroTitle}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-neutral-600 leading-relaxed">
              {t.heroSubtitle}
            </p>
          </div>

          {/* Language Toggle in Workspace Toolbar */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center p-1 bg-white border border-neutral-200 rounded-lg self-start sm:self-auto shrink-0"
          >
            <button
              type="button"
              aria-pressed={locale === 'ar'}
              onClick={() => setLocale('ar')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                locale === 'ar'
                  ? 'bg-[#111315] text-white'
                  : 'text-neutral-600 hover:text-[#111315]'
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
                  : 'text-neutral-600 hover:text-[#111315]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Organized studio workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 xl:gap-6 items-start">
          {/* Main manuscript area */}
          <section className="lg:col-span-8 min-w-0 order-1">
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
          <aside className="lg:col-span-4 min-w-0 order-2">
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
          <div className="lg:col-span-12 min-w-0 order-3">
            <AudioPlayerBar
              storyTitle={activeStory.title}
              audioAsset={activeAudio}
              waveformPeaks={activePeaks}
              locale={locale}
            />
          </div>

          {/* Full-width story library */}
          <div className="lg:col-span-12 min-w-0 order-4">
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
