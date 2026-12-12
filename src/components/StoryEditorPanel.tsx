import { useState } from 'react';
import { BookmarkPlus, Check, ChevronDown, ChevronUp, Loader2, PenTool, Users } from 'lucide-react';
import { getCategoryLabel, UI_COPY } from '../data/copy';
import type { StoryCategory, StoryItem, UiLocale } from '../types/story';
import {
  countWords,
  estimateDurationSeconds,
  formatAudioTime,
  splitStoryIntoSegments,
} from '../utils/storyAudio';

interface StoryEditorPanelProps {
  story: StoryItem;
  locale: UiLocale;
  isSavedInLibrary: boolean;
  isDraftingAi: boolean;
  isFormattingDialogue: boolean;
  validationError: string | null;
  onChangeStory: (patch: Partial<StoryItem>) => void;
  onSaveToLibrary: () => void;
  onGenerateDraft: (topic: string, length: 'short' | 'medium') => Promise<void>;
  onFormatDialogue: () => Promise<void>;
}

export function StoryEditorPanel({
  story,
  locale,
  isSavedInLibrary,
  isDraftingAi,
  isFormattingDialogue,
  validationError,
  onChangeStory,
  onSaveToLibrary,
  onGenerateDraft,
  onFormatDialogue,
}: StoryEditorPanelProps) {
  const t = UI_COPY[locale];
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiLength, setAiLength] = useState<'short' | 'medium'>('short');
  const [topicError, setTopicError] = useState<string | null>(null);

  const words = countWords(story.content);
  const chars = story.content.trim().length;
  const estSeconds = estimateDurationSeconds(story.content);
  const segmentsCount = splitStoryIntoSegments(story.content, 900).length;

  const categories: StoryCategory[] = ['heritage', 'children', 'adventure', 'dialogue'];

  const handleDraftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) {
      setTopicError(t.validationEmptyTopic);
      return;
    }
    setTopicError(null);
    await onGenerateDraft(aiTopic.trim(), aiLength);
  };

  return (
    <section
      id="editor"
      aria-labelledby="editor-heading"
      className="studio-card flex h-full min-h-0 flex-col gap-2 rounded-2xl border p-3 shadow-sm"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b pb-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 id="editor-heading" className="text-sm font-bold text-[#192A3A]">
            {t.editorBodyLabel}
          </h2>
          <label htmlFor="story-category-select" className="sr-only">
            {t.categoryLabel}
          </label>
          <select
            id="story-category-select"
            value={story.category}
            onChange={(e) => onChangeStory({ category: e.target.value as StoryCategory })}
            className="h-9 px-3 text-xs font-medium bg-[#F7F8FA] border border-neutral-200 rounded-lg text-[#111315] focus:outline-none focus:border-[#1D4ED8] cursor-pointer shrink-0"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {getCategoryLabel(cat, locale)}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 tabular-nums">
            <span className="whitespace-nowrap">
              {words} {t.wordsLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              {segmentsCount} {t.segmentsLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono whitespace-nowrap">
              {t.estimatedTime} {formatAudioTime(estSeconds)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSavedInLibrary ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 whitespace-nowrap shrink-0">
              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>{t.savedInLibraryLabel}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onSaveToLibrary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111315] bg-[#F7F8FA] border border-neutral-200 rounded-lg hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.saveToLibraryBtn}</span>
            </button>
          )}

          {story.mode === 'dialogue' && (
            <button
              type="button"
              disabled={isFormattingDialogue || !story.content.trim()}
              onClick={onFormatDialogue}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111315] bg-[#F7F8FA] border border-neutral-200 rounded-lg hover:bg-neutral-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isFormattingDialogue ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {isFormattingDialogue ? t.formattingDialogueBtn : t.formatDialogueBtn}
              </span>
            </button>
          )}

          <button
            type="button"
            aria-expanded={aiPanelOpen}
            onClick={() => setAiPanelOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#1D4ED8]/[0.06] border border-[#1D4ED8]/20 rounded-lg hover:bg-[#1D4ED8]/[0.1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.aiAssistToggle}</span>
            {aiPanelOpen ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => onChangeStory({ content: story.content.replace(/[ \\t]+/g, ' ').replace(/\\n{3,}/g, '\\n\\n').trim() })} className="compact-tool">تنظيف النص</button>
        <button type="button" onClick={() => onChangeStory({ content: story.content + (story.content.trim() ? ' … ' : '…') })} className="compact-tool">وقفة صمت</button>
        {story.mode === 'dialogue' && <span className="text-[10px] text-slate-400">استخدم تنسيق الحوار من الأعلى</span>}
      </div>

      {/* Collapsible AI Story Drafting Drawer */}
      {aiPanelOpen && (
        <form
          onSubmit={handleDraftSubmit}
          className="p-4 bg-[#F7F8FA] border border-neutral-200 rounded-lg flex flex-col gap-3"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label
                htmlFor="ai-story-topic"
                className="block text-xs font-medium text-neutral-700 mb-1"
              >
                {t.aiTopicLabel}
              </label>
              <input
                id="ai-story-topic"
                type="text"
                value={aiTopic}
                onChange={(e) => {
                  setAiTopic(e.target.value);
                  if (topicError) setTopicError(null);
                }}
                placeholder={t.aiTopicPlaceholder}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-200 rounded-lg text-[#111315] placeholder:text-neutral-400 focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div className="sm:w-44">
              <label
                htmlFor="ai-story-length"
                className="block text-xs font-medium text-neutral-700 mb-1"
              >
                {t.estimatedTime}
              </label>
              <select
                id="ai-story-length"
                value={aiLength}
                onChange={(e) => setAiLength(e.target.value as 'short' | 'medium')}
                className="w-full h-10 px-3 text-sm bg-white border border-neutral-200 rounded-lg text-[#111315] focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="short">{t.aiLengthShort}</option>
                <option value="medium">{t.aiLengthMedium}</option>
              </select>
            </div>
          </div>

          {topicError && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {topicError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isDraftingAi}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDraftingAi && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{isDraftingAi ? t.aiGeneratingBtn : t.aiGenerateBtn}</span>
            </button>
          </div>
        </form>
      )}

      {/* Story Title */}
      <div>
        <label htmlFor="story-title-input" className="sr-only">
          {t.editorTitleLabel}
        </label>
        <input
          id="story-title-input"
          type="text"
          value={story.title}
          onChange={(e) => onChangeStory({ title: e.target.value })}
          placeholder={t.editorTitlePlaceholder}
          style={{ fontFamily: 'var(--font-serif)' }}
          className="w-full shrink-0 border-b border-[#E8E0D5] bg-transparent px-1 py-2 text-xl font-bold text-[#192A3A] placeholder:text-[#C6BFBF] transition-colors focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {/* Story Body */}
      <div className="flex min-h-0 flex-1 flex-col gap-1.5">
        <label htmlFor="story-body-textarea" className="sr-only">
          {t.editorBodyLabel}
        </label>
        <textarea
          id="story-body-textarea"
          value={story.content}
          onChange={(e) => onChangeStory({ content: e.target.value })}
          placeholder={t.editorBodyPlaceholder}
          rows={8}
          className="w-full min-h-0 flex-1 resize-none overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-base leading-[2] text-[#243346] placeholder:text-[#A9A196] transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none"
        />
        <div className="flex items-center justify-between text-xs text-neutral-400 tabular-nums px-1">
          <span>
            {chars} {locale === 'ar' ? 'حرف' : 'chars'}
          </span>
          {validationError && (
            <span role="alert" className="font-medium text-red-600">
              {validationError}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
