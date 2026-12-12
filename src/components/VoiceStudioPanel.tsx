import { useMemo, useState } from 'react';
import { Check, Loader2, Mic, Search, Users } from 'lucide-react';
import { UI_COPY } from '../data/copy';
import { STYLE_PRESETS } from '../data/starterStories';
import { VOICE_PROFILES, type VoiceGroup } from '../data/voiceCatalog';
import type { NarrationMode, StoryItem, UiLocale, VoiceId } from '../types/story';

interface VoiceStudioPanelProps {
  story: StoryItem;
  locale: UiLocale;
  isGeneratingAudio: boolean;
  apiError: string | null;
  onChangeStory: (patch: Partial<StoryItem>) => void;
  onGenerateAudio: () => void;
}

const GROUPS: Array<{ id: VoiceGroup | 'all'; ar: string; en: string }> = [
  { id: 'all', ar: 'كل الأصوات', en: 'All voices' },
  { id: 'deep', ar: 'عميقة وحازمة', en: 'Deep & firm' },
  { id: 'soft', ar: 'ناعمة وهادئة', en: 'Soft & calm' },
  { id: 'bright', ar: 'حيوية ومرحة', en: 'Bright & lively' },
  { id: 'clear', ar: 'واضحة ومعلوماتية', en: 'Clear & informative' },
  { id: 'neutral', ar: 'متزنة وعفوية', en: 'Balanced & casual' },
];

export function VoiceStudioPanel({
  story,
  locale,
  isGeneratingAudio,
  apiError,
  onChangeStory,
  onGenerateAudio,
}: VoiceStudioPanelProps) {
  const t = UI_COPY[locale];
  const [voiceQuery, setVoiceQuery] = useState('');
  const [voiceGroup, setVoiceGroup] = useState<VoiceGroup | 'all'>('all');

  const filteredVoices = useMemo(() => {
    const query = voiceQuery.trim().toLowerCase();
    return VOICE_PROFILES.filter((voice) => {
      const matchesGroup = voiceGroup === 'all' || voice.group === voiceGroup;
      const searchable = [voice.id, voice.labelAr, voice.labelEn, voice.characterAr, voice.characterEn]
        .join(' ')
        .toLowerCase();
      return matchesGroup && (!query || searchable.includes(query));
    });
  }, [voiceQuery, voiceGroup]);

  const selectedVoice = VOICE_PROFILES.find((voice) => voice.id === story.voiceName);
  const handleModeChange = (mode: NarrationMode) => onChangeStory({ mode });

  const handleStylePreset = (presetId: string) => {
    const preset = STYLE_PRESETS.find((item) => item.id === presetId);
    if (preset) onChangeStory({ stylePresetId: preset.id, customStyle: preset.prompt });
  };

  return (
    <section
      id="voice"
      aria-labelledby="voice-heading"
      className="flex flex-col gap-6 rounded-3xl border border-[#E5DDD1] bg-[#FFFEFC] p-5 shadow-[0_12px_36px_rgba(40,33,24,0.07)] sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] font-bold tracking-[0.16em] text-[#A97945]">
            {locale === 'ar' ? 'تشكيل الأداء الصوتي' : 'VOICE DIRECTION'}
          </p>
          <h2 id="voice-heading" className="text-xl font-bold text-[#192A3A]">{t.voicePanelTitle}</h2>
          <p className="mt-1 text-sm leading-6 text-[#777064]">
            {locale === 'ar' ? 'اختر هوية الراوي، ثم وجّه طريقة أدائه.' : 'Choose the narrator identity, then direct the performance.'}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[#E7D7C2] bg-[#F8F0E5] px-3 py-1.5 text-xs font-bold text-[#926333]">
          30 {locale === 'ar' ? 'صوتاً' : 'voices'}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-[#485565]">{t.modeLabel}</span>
        <div role="radiogroup" aria-label={t.modeLabel} className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F2EFE9] p-1.5">
          <button type="button" role="radio" aria-checked={story.mode === 'single'} onClick={() => handleModeChange('single')}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-all ${story.mode === 'single' ? 'bg-[#1B2D40] text-white shadow-md' : 'text-[#66717C] hover:bg-white'}`}>
            <Mic className="h-4 w-4" />{t.modeSingle}
          </button>
          <button type="button" role="radio" aria-checked={story.mode === 'dialogue'} onClick={() => handleModeChange('dialogue')}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-all ${story.mode === 'dialogue' ? 'bg-[#1B2D40] text-white shadow-md' : 'text-[#66717C] hover:bg-white'}`}>
            <Users className="h-4 w-4" />{t.modeDialogue}
          </button>
        </div>
      </div>

      {story.mode === 'dialogue' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="speaker-1-name" className="mb-1.5 block text-sm font-semibold text-[#485565]">{t.speaker1NameLabel}</label>
            <input id="speaker-1-name" type="text" value={story.speaker1Name}
              onChange={(event) => onChangeStory({ speaker1Name: event.target.value })}
              className="h-11 w-full rounded-xl border border-[#E5DDD1] bg-white px-3 text-sm text-[#192A3A] outline-none focus:border-[#B7834F] focus:ring-2 focus:ring-[#B7834F]/15" />
          </div>
          <div>
            <label htmlFor="speaker-2-name" className="mb-1.5 block text-sm font-semibold text-[#485565]">{t.speaker2NameLabel}</label>
            <input id="speaker-2-name" type="text" value={story.speaker2Name}
              onChange={(event) => onChangeStory({ speaker2Name: event.target.value })}
              className="h-11 w-full rounded-xl border border-[#E5DDD1] bg-white px-3 text-sm text-[#192A3A] outline-none focus:border-[#B7834F] focus:ring-2 focus:ring-[#B7834F]/15" />
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#192A3A]">
              {story.mode === 'dialogue' ? t.speaker1VoiceLabel : t.primaryVoiceLabel}
            </h3>
            <p className="text-xs text-[#81796E]">{locale === 'ar' ? '30 صوتاً أساسياً مدعوماً من Gemini TTS' : '30 Gemini TTS prebuilt voices'}</p>
          </div>
          {selectedVoice && <span className="rounded-lg bg-[#EAF1F2] px-2.5 py-1 text-xs font-bold text-[#38616A]">{locale === 'ar' ? selectedVoice.labelAr : selectedVoice.labelEn}</span>}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A877F]" />
          <input type="search" value={voiceQuery} onChange={(event) => setVoiceQuery(event.target.value)}
            placeholder={locale === 'ar' ? 'ابحث باسم الصوت أو صفته...' : 'Search voices or traits...'}
            aria-label={locale === 'ar' ? 'البحث في الأصوات' : 'Search voices'}
            className="h-11 w-full rounded-xl border border-[#E5DDD1] bg-white ps-10 pe-3 text-sm text-[#192A3A] outline-none placeholder:text-[#A09A90] focus:border-[#B7834F] focus:ring-2 focus:ring-[#B7834F]/15" />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label={locale === 'ar' ? 'تصفية الأصوات' : 'Filter voices'}>
          {GROUPS.map((group) => (
            <button key={group.id} type="button" aria-pressed={voiceGroup === group.id} onClick={() => setVoiceGroup(group.id)}
              className={`shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${voiceGroup === group.id ? 'border-[#1B2D40] bg-[#1B2D40] text-white' : 'border-[#E8E1D7] bg-white text-[#65707C] hover:border-[#C9A77E]'}`}>
              {locale === 'ar' ? group.ar : group.en}
            </button>
          ))}
        </div>

        <div className="grid max-h-[390px] grid-cols-1 gap-2 overflow-y-auto overscroll-contain pe-1 sm:grid-cols-2" aria-live="polite">
          {filteredVoices.map((voice) => {
            const selected = story.voiceName === voice.id;
            return (
              <button key={voice.id} type="button" aria-pressed={selected}
                onClick={() => onChangeStory({ voiceName: voice.id as VoiceId })}
                className={`relative flex min-h-[88px] flex-col items-start justify-center rounded-2xl border p-3 text-start transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B7834F] ${selected ? 'border-[#B7834F] bg-[#FBF2E7] shadow-[0_3px_12px_rgba(153,103,48,0.10)]' : 'border-[#EAE4DB] bg-white hover:border-[#CDB18E] hover:bg-[#FCFAF6]'}`}>
                <span className="flex w-full items-center justify-between gap-2">
                  <span className={`text-sm font-bold ${selected ? 'text-[#865A2D]' : 'text-[#203246]'}`}>{locale === 'ar' ? voice.labelAr : voice.labelEn}</span>
                  {selected ? <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#A97843] text-white"><Check className="h-3 w-3" /></span> : <span className="text-[10px] font-medium text-[#9A948A]">{voice.id}</span>}
                </span>
                <span className="mt-1 text-xs leading-5 text-[#777064]">{locale === 'ar' ? voice.characterAr : voice.characterEn}</span>
              </button>
            );
          })}
          {filteredVoices.length === 0 && <p className="col-span-full rounded-xl bg-[#F5F1EA] px-3 py-5 text-center text-sm text-[#81796E]">{locale === 'ar' ? 'لا توجد أصوات تطابق البحث.' : 'No matching voices found.'}</p>}
        </div>
      </div>

      {story.mode === 'dialogue' && (
        <div className="border-t border-[#EAE3D9] pt-4">
          <label htmlFor="secondary-voice-select" className="mb-1.5 block text-sm font-semibold text-[#485565]">{t.speaker2VoiceLabel}</label>
          <select id="secondary-voice-select" value={story.secondaryVoiceName}
            onChange={(event) => onChangeStory({ secondaryVoiceName: event.target.value as VoiceId })}
            className="h-11 w-full rounded-xl border border-[#E5DDD1] bg-white px-3 text-sm text-[#192A3A] outline-none focus:border-[#B7834F] focus:ring-2 focus:ring-[#B7834F]/15">
            {VOICE_PROFILES.map((voice) => <option key={voice.id} value={voice.id}>{locale === 'ar' ? `${voice.labelAr} — ${voice.characterAr}` : `${voice.labelEn} — ${voice.characterEn}`}</option>)}
          </select>
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-[#EAE3D9] pt-4">
        <div>
          <h3 className="text-base font-bold text-[#192A3A]">{t.stylePresetLabel}</h3>
          <p className="text-xs text-[#81796E]">{locale === 'ar' ? 'التوجيه يغيّر طريقة الإلقاء والانفعال، لا هوية الصوت المختار.' : 'Direction shapes delivery and emotion, not the selected voice identity.'}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {STYLE_PRESETS.map((preset) => {
            const active = story.stylePresetId === preset.id;
            return <button key={preset.id} type="button" aria-pressed={active} onClick={() => handleStylePreset(preset.id)}
              className={`min-h-11 rounded-xl border px-3 py-2 text-start text-xs font-semibold leading-5 transition-all ${active ? 'border-[#1B2D40] bg-[#1B2D40] text-white shadow-sm' : 'border-[#E8E1D7] bg-white text-[#586575] hover:border-[#C9A77E] hover:bg-[#FCFAF6]'}`}>
              {locale === 'ar' ? preset.labelAr : preset.labelEn}
            </button>;
          })}
        </div>
        <label htmlFor="custom-style-input" className="block text-sm font-semibold text-[#485565]">{t.customStyleLabel}</label>
        <textarea id="custom-style-input" rows={3} value={story.customStyle}
          onChange={(event) => onChangeStory({ customStyle: event.target.value })}
          placeholder={t.customStylePlaceholder}
          className="w-full resize-y rounded-xl border border-[#E5DDD1] bg-white px-3 py-2.5 text-sm leading-6 text-[#192A3A] outline-none placeholder:text-[#A09A90] focus:border-[#B7834F] focus:ring-2 focus:ring-[#B7834F]/15" />
      </div>

      {apiError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700">{apiError}</div>}

      <div className="flex flex-col gap-2 border-t border-[#EAE3D9] pt-5">
        <button type="button" disabled={isGeneratingAudio} onClick={onGenerateAudio}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4C70] px-4 text-sm font-bold text-white shadow-[0_5px_14px_rgba(29,76,112,0.20)] transition-colors hover:bg-[#163A56] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4C70]">
          {isGeneratingAudio && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isGeneratingAudio ? t.generatingAudioBtn : t.generateAudioBtn}</span>
        </button>
        {isGeneratingAudio && <p className="text-center text-xs leading-6 text-[#81796E]">{t.generatingHint}</p>}
      </div>
    </section>
  );
}
