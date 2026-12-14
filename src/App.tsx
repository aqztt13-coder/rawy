import { useEffect, useRef, useState } from 'react';
import { AudioWaveform, Feather, LibraryBig, Moon, Plus, Sun } from 'lucide-react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { StoryEditorPanel } from './components/StoryEditorPanel';
import { StoryLibraryPanel } from './components/StoryLibraryPanel';
import { VoiceStudioPanel } from './components/VoiceStudioPanel';
import { UI_COPY } from './data/copy';
import { STARTER_STORIES, VOICE_PROFILES } from './data/starterStories';
import { CARTOON_VOICES } from './data/cartoonVoiceCatalog';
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
  const [isDark, setIsDark] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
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
          cartoonVoiceId: targetStory.cartoonVoiceId,
          cartoonEnergy: targetStory.cartoonEnergy,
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
      const cartoonProfile = CARTOON_VOICES.find((v) => v.id === targetStory.cartoonVoiceId);
      const primaryLabel = cartoonProfile
        ? (locale === 'ar' ? cartoonProfile.nameAr : cartoonProfile.nameEn)
        : locale === 'ar'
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
    <div id="studio" dir={locale === 'ar' ? 'rtl' : 'ltr'} className={'studio-shell flex h-screen max-h-screen flex-col overflow-hidden p-3 gap-3 ' + (isDark ? 'studio-dark' : '')}>
      <header className="studio-topbar flex h-14 min-h-14 shrink-0 items-center justify-between gap-3 rounded-2xl border px-4 shadow-sm">
        <a href="#studio" className="flex shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight"><span className="brand-mark"><AudioWaveform size={19}/><Feather size={13}/></span><span>{t.brand}</span></a>
        <nav aria-label={locale === 'ar' ? 'التنقل' : 'Navigation'} className="hidden items-center gap-1 md:flex">
          <button onClick={() => setLibraryOpen(true)} className="nav-item"><LibraryBig size={15}/>{t.navLibrary}</button><a href="#editor" className="nav-item">{t.navEditor}</a><a href="#voice" className="nav-item">{t.navVoice}</a><a href="#player" className="nav-item">{t.navPlayer}</a>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5"><div className="locale-switch" role="group" aria-label="Language"><button type="button" onClick={() => setLocale('ar')} aria-pressed={locale === 'ar'} className={locale === 'ar' ? 'active' : ''}>العربية</button><button type="button" onClick={() => setLocale('en')} aria-pressed={locale === 'en'} className={locale === 'en' ? 'active' : ''}>EN</button></div>
          <button type="button" className="icon-button" onClick={() => setIsDark(v => !v)} aria-label={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}>{isDark ? <Sun size={16}/> : <Moon size={16}/>}</button>
          <button type="button" onClick={handleCreateNewStory} className="primary-button flex items-center gap-1.5"><Plus size={16}/><span className="hidden sm:inline">{t.newStory}</span></button></div>
      </header>
      <main className="studio-workspace grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.86fr)_minmax(330px,1fr)]">
        <section className="min-h-0 min-w-0"><StoryEditorPanel story={activeStory} locale={locale} isSavedInLibrary={isSavedInLibrary} isDraftingAi={isDraftingAi} isFormattingDialogue={isFormattingDialogue} validationError={validationError} onChangeStory={updateActiveStory} onSaveToLibrary={handleSaveToLibrary} onGenerateDraft={handleGenerateDraft} onFormatDialogue={handleFormatDialogue}/></section>
        <aside className="min-h-0 min-w-0"><VoiceStudioPanel story={activeStory} locale={locale} isGeneratingAudio={isGeneratingAudio} apiError={apiError} onChangeStory={updateActiveStory} onGenerateAudio={handleGenerateAudio}/></aside>
      </main>
      <footer id="player" className="min-h-0 shrink-0"><AudioPlayerBar storyTitle={activeStory.title} audioAsset={activeAudio} waveformPeaks={activePeaks} locale={locale}/></footer>
      {libraryOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setLibraryOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="library-dialog-title" className="library-dialog flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border p-4 shadow-2xl"><div className="mb-3 flex items-center justify-between"><h2 id="library-dialog-title" className="text-lg font-bold">{t.libraryTitle}</h2><button type="button" className="icon-button" onClick={() => setLibraryOpen(false)} aria-label="إغلاق">×</button></div><div className="min-h-0 overflow-y-auto"><StoryLibraryPanel stories={stories} activeStoryId={isSavedInLibrary ? activeStory.id : null} audioByStoryId={audioByStoryId} locale={locale} searchQuery={searchQuery} categoryFilter={categoryFilter} onSearchChange={setSearchQuery} onCategoryChange={setCategoryFilter} onSelectStory={(id) => { setActiveStoryId(id); setValidationError(null); setApiError(null); setLibraryOpen(false); }} onDeleteStory={handleDeleteStory}/></div></section></div>}
    </div>
  );
}
