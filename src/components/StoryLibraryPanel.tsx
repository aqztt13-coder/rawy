import { BookOpen, Search, Trash2, Volume2 } from 'lucide-react';
import { getCategoryLabel, UI_COPY } from '../data/copy';
import type { GeneratedAudioAsset, StoryCategory, StoryItem, UiLocale } from '../types/story';
import { countWords, estimateDurationSeconds, formatAudioTime } from '../utils/storyAudio';

interface StoryLibraryPanelProps {
  stories: StoryItem[];
  activeStoryId: string | null;
  audioByStoryId: Record<string, GeneratedAudioAsset>;
  locale: UiLocale;
  searchQuery: string;
  categoryFilter: StoryCategory | 'all';
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: StoryCategory | 'all') => void;
  onSelectStory: (storyId: string) => void;
  onDeleteStory: (storyId: string) => void;
}

export function StoryLibraryPanel({
  stories,
  activeStoryId,
  audioByStoryId,
  locale,
  searchQuery,
  categoryFilter,
  onSearchChange,
  onCategoryChange,
  onSelectStory,
  onDeleteStory,
}: StoryLibraryPanelProps) {
  const t = UI_COPY[locale];

  const categories: Array<{ id: StoryCategory | 'all'; label: string }> = [
    { id: 'all', label: t.filterAll },
    { id: 'heritage', label: t.filterHeritage },
    { id: 'children', label: t.filterChildren },
    { id: 'adventure', label: t.filterAdventure },
    { id: 'dialogue', label: t.filterDialogue },
  ];

  const filtered = stories.filter((story) => {
    const matchesCategory = categoryFilter === 'all' || story.category === categoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      story.title.toLowerCase().includes(q) ||
      story.content.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <section
      id="library"
      aria-labelledby="library-heading"
      className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="library-heading" className="text-lg font-semibold text-[#111315]">
          {t.libraryTitle}
        </h2>
        <span className="text-xs text-neutral-500 tabular-nums">
          {stories.length === 0 ? '0' : `${filtered.length} / ${stories.length}`}
        </span>
      </div>

      {/* Search */}
      <div className="relative">
        <label htmlFor="story-search" className="sr-only">
          {t.searchPlaceholder}
        </label>
        <Search
          className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id="story-search"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full h-10 ps-9 pe-3 text-sm bg-[#F7F8FA] border border-neutral-200 rounded-lg text-[#111315] placeholder:text-neutral-400 focus:outline-none focus:border-[#1D4ED8] focus:bg-white transition-colors"
        />
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label={t.categoryLabel}
        className="flex flex-wrap items-center gap-1 p-1 bg-[#F7F8FA] rounded-lg border border-neutral-200/80"
      >
        {categories.map((cat) => {
          const isActive = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onCategoryChange(cat.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white text-[#111315] shadow-xs'
                  : 'text-neutral-600 hover:text-[#111315]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Story List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {stories.length === 0 ? (
          <div className="sm:col-span-2 xl:col-span-3 py-10 px-4 text-center flex flex-col items-center gap-2">
            <BookOpen className="w-6 h-6 text-neutral-300" aria-hidden="true" />
            <p className="text-sm font-medium text-[#111315]">
              {t.emptyUserLibraryTitle}
            </p>
            <p className="text-xs text-neutral-500 leading-relaxed">
              {t.emptyUserLibraryDesc}
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="sm:col-span-2 xl:col-span-3 py-10 text-center flex flex-col items-center gap-3">
            <p className="text-sm text-neutral-500">{t.emptyLibrary}</p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('all');
              }}
              className="px-3 py-1.5 text-xs font-medium text-[#1D4ED8] border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.clearSearch}
            </button>
          </div>
        ) : (
          filtered.map((story) => {
            const isSelected = story.id === activeStoryId;
            const words = countWords(story.content);
            const estSeconds = estimateDurationSeconds(story.content);
            const hasAudio = Boolean(audioByStoryId[story.id]);
            const canDelete = true;

            return (
              <div
                key={story.id}
                className={`min-w-0 p-3 flex items-start gap-3 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-[#1D4ED8]/[0.05] border-[#1D4ED8]/35 shadow-sm'
                    : 'bg-white border-neutral-200 hover:border-neutral-300 hover:shadow-sm'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectStory(story.id)}
                  className="flex-1 min-w-0 flex items-start gap-3 text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded-md"
                >
                  {/* Cover Thumbnail with styled SVG fallback */}
                  <div className="w-14 h-16 rounded-lg overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0 flex items-center justify-center">
                    {story.coverImage ? (
                      <img
                        src={story.coverImage}
                        alt={story.title || t.untitledStory}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-neutral-100 to-neutral-200 flex items-center justify-center text-neutral-500">
                        <BookOpen className="w-5 h-5" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-sm font-semibold leading-snug line-clamp-2 ${
                        isSelected ? 'text-[#1D4ED8]' : 'text-[#111315]'
                      }`}
                    >
                      {story.title.trim() || t.untitledStory}
                    </div>

                    {/* Zero-pill unboxed metadata */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
                      <span>{getCategoryLabel(story.category, locale)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {words} {t.wordsLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatAudioTime(estSeconds)}
                      </span>
                    </div>

                    {hasAudio && (
                      <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8]">
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.audioReadyTag}</span>
                      </div>
                    )}
                  </div>
                </button>

                {canDelete && (
                  <button
                    type="button"
                    aria-label={`${t.deleteStoryPrefix} ${story.title || t.untitledStory}`}
                    onClick={() => onDeleteStory(story.id)}
                    className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
