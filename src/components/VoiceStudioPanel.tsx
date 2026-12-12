import { Loader2, Mic, Users } from 'lucide-react';
import { UI_COPY } from '../data/copy';
import { STYLE_PRESETS, VOICE_PROFILES } from '../data/starterStories';
import type { NarrationMode, StoryItem, UiLocale, VoiceId } from '../types/story';

interface VoiceStudioPanelProps {
  story: StoryItem;
  locale: UiLocale;
  isGeneratingAudio: boolean;
  apiError: string | null;
  onChangeStory: (patch: Partial<StoryItem>) => void;
  onGenerateAudio: () => void;
}

export function VoiceStudioPanel({
  story,
  locale,
  isGeneratingAudio,
  apiError,
  onChangeStory,
  onGenerateAudio,
}: VoiceStudioPanelProps) {
  const t = UI_COPY[locale];

  const handleModeChange = (mode: NarrationMode) => {
    onChangeStory({ mode });
  };

  const handleStylePreset = (presetId: string) => {
    const preset = STYLE_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      onChangeStory({ stylePresetId: preset.id, customStyle: preset.prompt });
    }
  };

  return (
    <section
      id="voice"
      aria-labelledby="voice-heading"
      className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5"
    >
      <h2 id="voice-heading" className="text-lg font-semibold text-[#111315]">
        {t.voicePanelTitle}
      </h2>

      {/* Narration Mode Segmented Toggle */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-neutral-600">{t.modeLabel}</span>
        <div
          role="radiogroup"
          aria-label={t.modeLabel}
          className="grid grid-cols-2 gap-1 p-1 bg-[#F7F8FA] border border-neutral-200 rounded-lg"
        >
          <button
            type="button"
            role="radio"
            aria-checked={story.mode === 'single'}
            onClick={() => handleModeChange('single')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              story.mode === 'single'
                ? 'bg-white text-[#111315] shadow-xs'
                : 'text-neutral-600 hover:text-[#111315]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.modeSingle}</span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={story.mode === 'dialogue'}
            onClick={() => handleModeChange('dialogue')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              story.mode === 'dialogue'
                ? 'bg-white text-[#111315] shadow-xs'
                : 'text-neutral-600 hover:text-[#111315]'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.modeDialogue}</span>
          </button>
        </div>
      </div>

      {/* Speaker Names in Dialogue Mode */}
      {story.mode === 'dialogue' && (
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="speaker-1-name"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {t.speaker1NameLabel}
            </label>
            <input
              id="speaker-1-name"
              type="text"
              value={story.speaker1Name}
              onChange={(e) => onChangeStory({ speaker1Name: e.target.value })}
              className="w-full h-9 px-2.5 text-sm bg-[#F7F8FA] border border-neutral-200 rounded-lg text-[#111315] focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
            />
          </div>
          <div>
            <label
              htmlFor="speaker-2-name"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {t.speaker2NameLabel}
            </label>
            <input
              id="speaker-2-name"
              type="text"
              value={story.speaker2Name}
              onChange={(e) => onChangeStory({ speaker2Name: e.target.value })}
              className="w-full h-9 px-2.5 text-sm bg-[#F7F8FA] border border-neutral-200 rounded-lg text-[#111315] focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
            />
          </div>
        </div>
      )}

      {/* Primary Narrator / Speaker 1 Voice */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-neutral-600">
          {story.mode === 'dialogue' ? t.speaker1VoiceLabel : t.primaryVoiceLabel}
        </span>
        <div className="flex flex-col gap-1">
          {VOICE_PROFILES.map((voice) => {
            const selected = story.voiceName === voice.id;
            return (
              <button
                key={voice.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onChangeStory({ voiceName: voice.id as VoiceId })}
                className={`w-full text-start px-3.5 py-3 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#1D4ED8]/[0.06] border-[#1D4ED8]/40 text-[#111315]'
                    : 'bg-white border-neutral-200 hover:bg-neutral-50 text-[#111315]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      selected ? 'text-[#1D4ED8]' : 'text-[#111315]'
                    }`}
                  >
                    {locale === 'ar' ? voice.labelAr : voice.labelEn}
                  </span>
                  <span className="text-xs text-neutral-500">
                    {locale === 'ar' ? voice.pitchLabelAr : voice.pitchLabelEn}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-neutral-500 leading-snug line-clamp-1">
                  {locale === 'ar' ? voice.characterAr : voice.characterEn}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Secondary Speaker Voice in Dialogue Mode */}
      {story.mode === 'dialogue' && (
        <div>
          <label
            htmlFor="secondary-voice-select"
            className="block text-xs font-medium text-neutral-600 mb-1"
          >
            {t.speaker2VoiceLabel}
          </label>
          <select
            id="secondary-voice-select"
            value={story.secondaryVoiceName}
            onChange={(e) => onChangeStory({ secondaryVoiceName: e.target.value as VoiceId })}
            className="w-full h-9 px-3 text-sm bg-[#F7F8FA] border border-neutral-200 rounded-lg text-[#111315] focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
          >
            {VOICE_PROFILES.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {locale === 'ar'
                  ? `${voice.labelAr} · ${voice.pitchLabelAr}`
                  : `${voice.labelEn} · ${voice.pitchLabelEn}`}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Delivery Style Presets */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-neutral-600">{t.stylePresetLabel}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {STYLE_PRESETS.map((preset) => {
            const active = story.stylePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleStylePreset(preset.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#111315] text-white border-[#111315]'
                    : 'bg-[#F7F8FA] text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                }`}
              >
                {locale === 'ar' ? preset.labelAr : preset.labelEn}
              </button>
            );
          })}
        </div>

        <label
          htmlFor="custom-style-input"
          className="block text-xs font-medium text-neutral-600 mt-1"
        >
          {t.customStyleLabel}
        </label>
        <input
          id="custom-style-input"
          type="text"
          value={story.customStyle}
          onChange={(e) => onChangeStory({ customStyle: e.target.value })}
          placeholder={t.customStylePlaceholder}
          className="w-full h-9 px-3 text-xs bg-[#F7F8FA] border border-neutral-200 rounded-lg text-[#111315] placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
        />
      </div>

      {/* API Error Alert */}
      {apiError && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed"
        >
          {apiError}
        </div>
      )}

      {/* Primary Generate Audio CTA */}
      <div className="flex flex-col gap-1.5 pt-0.5">
        <button
          type="button"
          disabled={isGeneratingAudio}
          onClick={onGenerateAudio}
          className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
        >
          {isGeneratingAudio && (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          )}
          <span>{isGeneratingAudio ? t.generatingAudioBtn : t.generateAudioBtn}</span>
        </button>

        {isGeneratingAudio && (
          <p className="text-xs text-neutral-500 text-center leading-relaxed">
            {t.generatingHint}
          </p>
        )}
      </div>
    </section>
  );
}
