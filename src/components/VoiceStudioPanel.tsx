import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Mic, Play, Search, Sparkles, Users, WandSparkles } from 'lucide-react';
import { UI_COPY } from '../data/copy';
import { STYLE_PRESETS } from '../data/starterStories';
import { VOICE_PROFILES } from '../data/voiceCatalog';
import { buildCartoonVoiceDirection, CARTOON_VOICES } from '../data/cartoonVoiceCatalog';
import type { NarrationMode, StoryItem, UiLocale, VoiceId } from '../types/story';

interface VoiceStudioPanelProps {
  story: StoryItem;
  locale: UiLocale;
  isGeneratingAudio: boolean;
  apiError: string | null;
  onChangeStory: (patch: Partial<StoryItem>) => void;
  onGenerateAudio: () => void;
}

const QUICK_VOICES = ['Charon', 'Kore', 'Zephyr', 'Puck', 'Fenrir'];

export function VoiceStudioPanel({ story, locale, isGeneratingAudio, apiError, onChangeStory, onGenerateAudio }: VoiceStudioPanelProps) {
  const t = UI_COPY[locale];
  const [voiceQuery, setVoiceQuery] = useState('');
  const [showAllVoices, setShowAllVoices] = useState(false);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const selectedCartoonVoice = CARTOON_VOICES.find(v => v.id === story.cartoonVoiceId);
  const cartoonEnergy = story.cartoonEnergy ?? 70;

  useEffect(() => () => {
    previewAudioRef.current?.pause();
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  const handleSelectCartoonVoice = (profile: typeof CARTOON_VOICES[number]) => {
    const energy = story.cartoonEnergy ?? 70;
    onChangeStory({
      voiceName: profile.voiceName,
      cartoonVoiceId: profile.id,
      cartoonEnergy: energy,
      customStyle: buildCartoonVoiceDirection(profile, energy),
    });
    setPreviewError(null);
  };

  const handlePreviewCartoonVoice = async (profile: typeof CARTOON_VOICES[number]) => {
    if (loadingPreviewId) return;
    if (previewingVoiceId === profile.id && previewAudioRef.current && !previewAudioRef.current.paused) {
      previewAudioRef.current.pause();
      setPreviewingVoiceId(null);
      return;
    }
    previewAudioRef.current?.pause();
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    setLoadingPreviewId(profile.id);
    setPreviewError(null);
    try {
      const response = await fetch('/api/tts/cartoon-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cartoonVoiceId: profile.id, cartoonEnergy: story.cartoonEnergy ?? 70, language: locale }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (locale === 'ar' ? 'تعذر إنشاء العينة الصوتية.' : 'Could not create voice preview.'));
      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: data.mimeType || 'audio/wav' }));
      previewUrlRef.current = url;
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      audio.onended = () => { setPreviewingVoiceId(null); if (previewUrlRef.current === url) { URL.revokeObjectURL(url); previewUrlRef.current = null; } };
      audio.onerror = () => { setPreviewingVoiceId(null); setPreviewError(locale === 'ar' ? 'تعذر تشغيل العينة الصوتية.' : 'Preview playback failed.'); };
      await audio.play();
      setPreviewingVoiceId(profile.id);
    } catch (error) {
      setPreviewError(error instanceof Error ? error.message : (locale === 'ar' ? 'حدث خطأ أثناء تشغيل العينة.' : 'Preview failed.'));
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const handleCartoonEnergyChange = (value: number) => {
    if (!selectedCartoonVoice) return;
    onChangeStory({
      cartoonEnergy: value,
      customStyle: buildCartoonVoiceDirection(selectedCartoonVoice, value),
    });
  };
  const filteredVoices = useMemo(() => {
    const query = voiceQuery.trim().toLowerCase();
    return VOICE_PROFILES.filter(v => !query || [v.id, v.labelAr, v.labelEn, v.characterAr, v.characterEn].join(' ').toLowerCase().includes(query));
  }, [voiceQuery]);
  const selectedVoice = VOICE_PROFILES.find(v => v.id === story.voiceName);
  const handleStylePreset = (presetId: string) => {
    const preset = STYLE_PRESETS.find(item => item.id === presetId);
    if (preset) onChangeStory({ stylePresetId: preset.id, customStyle: preset.prompt });
  };
  const quickVoices = QUICK_VOICES.map(id => VOICE_PROFILES.find(v => v.id === id)).filter(Boolean);

  return (
    <section aria-labelledby="voice-heading" className="studio-card flex h-auto min-h-[640px] flex-col gap-2 overflow-visible rounded-2xl border p-3 shadow-sm md:h-full md:min-h-0 md:overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div><h2 id="voice-heading" className="text-sm font-bold text-slate-800">{t.voicePanelTitle}</h2><p className="text-[10px] text-slate-500">{locale === 'ar' ? 'تحكم بهوية الراوي وطريقة الأداء' : 'Narrator identity and delivery direction'}</p></div>
        <span className="rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700">{locale === 'ar' ? '30 صوتاً + 20 كرتونياً' : '30 voices + 20 cartoon styles'}</span>
      </div>

      <div className="shrink-0">
        <span className="mb-1 block text-[11px] font-semibold text-slate-600">{t.modeLabel}</span>
        <div role="radiogroup" aria-label={t.modeLabel} className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button type="button" role="radio" aria-checked={story.mode === 'single'} onClick={() => onChangeStory({ mode: 'single' as NarrationMode })} className={'flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-semibold ' + (story.mode === 'single' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600')}><Mic size={13}/>{t.modeSingle}</button>
          <button type="button" role="radio" aria-checked={story.mode === 'dialogue'} onClick={() => onChangeStory({ mode: 'dialogue' as NarrationMode })} className={'flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-semibold ' + (story.mode === 'dialogue' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600')}><Users size={13}/>{t.modeDialogue}</button>
        </div>
      </div>

      {story.mode === 'dialogue' && <div className="grid shrink-0 grid-cols-2 gap-2">
        <label className="text-[10px] font-semibold text-slate-500">{t.speaker1NameLabel}<input value={story.speaker1Name} onChange={e => onChangeStory({speaker1Name:e.target.value})} className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800"/></label>
        <label className="text-[10px] font-semibold text-slate-500">{t.speaker2NameLabel}<input value={story.speaker2Name} onChange={e => onChangeStory({speaker2Name:e.target.value})} className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800"/></label>
      </div>}

      <div className="shrink-0">
        <div className="mb-1 flex items-center justify-between"><h3 className="text-xs font-bold text-slate-700">{story.mode === 'dialogue' ? t.speaker1VoiceLabel : t.primaryVoiceLabel}</h3><span className="text-[10px] text-indigo-700">{selectedVoice ? (locale === 'ar' ? selectedVoice.labelAr : selectedVoice.labelEn) : story.voiceName}</span></div>
        <div className="grid grid-cols-5 gap-1.5">
          {quickVoices.map(voice => voice && <button key={voice.id} type="button" aria-pressed={story.voiceName === voice.id} onClick={() => onChangeStory({voiceName:voice.id as VoiceId, cartoonVoiceId:undefined, customStyle:selectedCartoonVoice ? '' : story.customStyle})} className={'relative flex min-w-0 flex-col items-center justify-center rounded-lg border px-1 py-2 text-center ' + (story.voiceName === voice.id ? 'border-indigo-500 bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200' : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300')}>
            <span className="text-[11px] font-bold">{locale === 'ar' ? voice.labelAr : voice.labelEn}</span><span className="mt-0.5 text-[9px] text-slate-500">{locale === 'ar' ? voice.pitchLabelAr : voice.pitchLabelEn}</span>
            {story.voiceName === voice.id && <Check size={11} className="absolute end-1 top-1 text-indigo-600"/>}
          </button>)}
        </div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1"><Search size={13} className="absolute start-2 top-1/2 -translate-y-1/2 text-slate-400"/><input value={voiceQuery} onChange={e => {setVoiceQuery(e.target.value);setShowAllVoices(true);}} placeholder={locale === 'ar' ? 'ابحث ضمن 30 صوتاً...' : 'Search all 30 voices...'} className="h-8 w-full rounded-lg border border-slate-200 bg-white ps-7 pe-2 text-[11px] text-slate-700"/></div>
          <button type="button" onClick={() => setShowAllVoices(v => !v)} className="h-8 shrink-0 rounded-lg border border-slate-200 px-2 text-[10px] font-semibold text-indigo-700">{showAllVoices ? (locale === 'ar' ? 'إخفاء' : 'Hide') : (locale === 'ar' ? 'كل الأصوات' : 'All voices')}</button>
        </div>
        {showAllVoices && <select size={4} value={story.voiceName} onChange={e => onChangeStory({voiceName:e.target.value as VoiceId, cartoonVoiceId:undefined, customStyle:selectedCartoonVoice ? '' : story.customStyle})} className="mt-1.5 max-h-24 w-full rounded-lg border border-slate-200 bg-white p-1 text-xs text-slate-700">
          {filteredVoices.map(v => <option key={v.id} value={v.id}>{locale === 'ar' ? v.labelAr : v.labelEn} — {locale === 'ar' ? v.characterAr : v.characterEn}</option>)}
        </select>}
      </div>

      {story.mode === 'dialogue' && <label className="shrink-0 text-[10px] font-semibold text-slate-500">{t.speaker2VoiceLabel}<select value={story.secondaryVoiceName} onChange={e => onChangeStory({secondaryVoiceName:e.target.value as VoiceId})} className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700">{VOICE_PROFILES.map(v => <option key={v.id} value={v.id}>{locale === 'ar' ? v.labelAr : v.labelEn}</option>)}</select></label>}

      <div className="flex min-h-[210px] flex-[1.2] flex-col overflow-hidden rounded-xl border border-violet-100 bg-violet-50/50 p-2 md:min-h-[185px]">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5"><Sparkles size={13} className="text-violet-600"/><h3 className="text-xs font-bold text-slate-800">{locale === 'ar' ? 'الأصوات الكرتونية' : 'Cartoon voices'}</h3><span className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] font-bold text-violet-700">20</span></div>
          <span className="text-[9px] text-slate-500">{locale === 'ar' ? 'شخصيات أصلية' : 'Original styles'}</span>
        </div>
        <div className="grid h-[155px] shrink-0 grid-cols-2 content-start gap-1.5 overflow-y-auto overscroll-contain pe-1 md:h-[145px]">
          {CARTOON_VOICES.map(profile => <div key={profile.id} className={'flex min-w-0 items-center gap-1 rounded-lg border p-1.5 ' + (story.cartoonVoiceId === profile.id ? 'border-violet-500 bg-white ring-1 ring-violet-200' : 'border-violet-100 bg-white/80')}>
            <button type="button" onClick={() => handleSelectCartoonVoice(profile)} aria-pressed={story.cartoonVoiceId === profile.id} className="flex min-w-0 flex-1 items-center gap-1.5 text-start">
              <span className="text-lg leading-none">{profile.emoji}</span><span className="min-w-0"><span className="block truncate text-[10px] font-bold text-slate-800">{locale === 'ar' ? profile.nameAr : profile.nameEn}</span><span className="block truncate text-[9px] text-slate-500">{locale === 'ar' ? profile.descriptionAr : profile.descriptionEn}</span></span>
              {story.cartoonVoiceId === profile.id && <Check size={11} className="shrink-0 text-violet-600"/>}
            </button>
            <button type="button" disabled={Boolean(loadingPreviewId)} onClick={() => handlePreviewCartoonVoice(profile)} aria-label={(locale === 'ar' ? 'استمع إلى عينة ' : 'Preview ') + (locale === 'ar' ? profile.nameAr : profile.nameEn)} title={locale === 'ar' ? 'استمع إلى عينة' : 'Play sample'} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700 hover:bg-violet-200 disabled:opacity-50">{loadingPreviewId === profile.id ? <Loader2 size={12} className="animate-spin"/> : <Play size={11} fill="currentColor"/>}</button>
          </div>)}
        </div>
        {selectedCartoonVoice && <div className="mt-1.5 flex items-center gap-2 rounded-lg bg-white px-2 py-1.5">
          <label htmlFor="cartoon-energy" className="shrink-0 text-[9px] font-semibold text-slate-600">{locale === 'ar' ? 'درجة المرح' : 'Cartoon energy'}</label>
          <input id="cartoon-energy" type="range" min="0" max="100" step="5" value={cartoonEnergy} onChange={e => handleCartoonEnergyChange(Number(e.target.value))} className="min-w-0 flex-1 accent-violet-600"/>
          <span className="w-7 text-end text-[9px] tabular-nums text-violet-700">{cartoonEnergy}%</span>
        </div>}
        {previewError && <p role="alert" className="mt-1 text-[9px] text-red-600">{previewError}</p>}
        <p className="mt-1 text-[8px] leading-3 text-slate-500">{locale === 'ar' ? 'هذه أنماط أداء أصلية وليست نسخاً لأصوات شخصيات أو ممثلين معروفين. تُنشأ العينة عند الطلب.' : 'Original performance styles, not imitations of known characters or actors. Samples are generated on demand.'}</p>
      </div>

      <div className="min-h-[135px] flex-[0.8] md:min-h-0">
        <div className="mb-1 flex items-center gap-1"><WandSparkles size={13} className="text-indigo-600"/><h3 className="text-xs font-bold text-slate-700">{t.stylePresetLabel}</h3></div>
        <div className="grid grid-cols-3 gap-1.5">
          {STYLE_PRESETS.slice(0,6).map(preset => <button key={preset.id} type="button" aria-pressed={story.stylePresetId === preset.id} onClick={() => handleStylePreset(preset.id)} className={'min-h-7 rounded-full border px-2 text-[10px] font-semibold ' + (story.stylePresetId === preset.id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300')}>{locale === 'ar' ? preset.labelAr : preset.labelEn}</button>)}
        </div>
        <label htmlFor="custom-style-input" className="mt-2 block text-[10px] font-semibold text-slate-500">{t.customStyleLabel}</label>
        <input id="custom-style-input" dir="auto" value={story.customStyle} onChange={e => onChangeStory({customStyle:e.target.value})} placeholder={t.customStylePlaceholder} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:border-indigo-400"/>
        <div className="mt-1 flex flex-wrap gap-1">{(locale === 'ar' ? ['حزين ومؤثر','كرتوني مرح','همس وتشويق','ملحمي'] : ['Emotional','Cartoon','Whisper','Epic']).map(tag => <button key={tag} type="button" onClick={() => onChangeStory({customStyle:tag})} className="rounded-full bg-slate-100 px-2 py-1 text-[9px] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700">{tag}</button>)}</div>
      </div>

      {apiError && <div role="alert" className="max-h-14 shrink-0 overflow-auto rounded-lg border border-red-200 bg-red-50 p-2 text-[10px] text-red-700">{apiError}</div>}
      <div className="shrink-0 border-t border-slate-100 pt-2">
        <button type="button" disabled={isGeneratingAudio} onClick={onGenerateAudio} className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
          {isGeneratingAudio && <Loader2 size={15} className="animate-spin"/>}<span>{isGeneratingAudio ? t.generatingAudioBtn : t.generateAudioBtn}</span>
        </button>
        {isGeneratingAudio && <p className="mt-1 text-center text-[10px] text-slate-500">{t.generatingHint}</p>}
      </div>
    </section>
  );
}
