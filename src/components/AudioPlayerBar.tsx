import { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play, RotateCcw, RotateCw, Volume2 } from 'lucide-react';
import { UI_COPY } from '../data/copy';
import type { GeneratedAudioAsset, UiLocale } from '../types/story';
import { formatAudioTime, formatFileSize, sanitizeFilename } from '../utils/storyAudio';

interface AudioPlayerBarProps {
  storyTitle: string;
  audioAsset: GeneratedAudioAsset | null;
  waveformPeaks: number[];
  locale: UiLocale;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

export function AudioPlayerBar({
  storyTitle,
  audioAsset,
  waveformPeaks,
  locale,
}: AudioPlayerBarProps) {
  const t = UI_COPY[locale];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(audioAsset?.durationSeconds ?? 0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.playbackRate = playbackRate;
    }
  }, [audioAsset?.audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el || !audioAsset) return;
    if (el.paused) {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const seekBy = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    const total = el.duration || duration || 0;
    const next = Math.max(0, Math.min(total, el.currentTime + delta));
    el.currentTime = next;
    setCurrentTime(next);
  };

  const handleSeekRatio = (ratio: number) => {
    const el = audioRef.current;
    if (!el) return;
    const total = el.duration || duration || 0;
    const target = Math.max(0, Math.min(total, ratio * total));
    el.currentTime = target;
    setCurrentTime(target);
  };

  const effectiveDuration = duration || audioAsset?.durationSeconds || 0;
  const progressRatio =
    effectiveDuration > 0 ? Math.min(1, currentTime / effectiveDuration) : 0;

  if (!audioAsset) {
    return (
      <section
        id="player"
        aria-labelledby="player-heading"
        className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#F7F8FA] border border-neutral-200 flex items-center justify-center shrink-0 text-neutral-500">
            <Volume2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="player-heading" className="text-sm font-semibold text-[#111315]">
              {t.playerEmptyTitle}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5 leading-relaxed">
              {t.playerEmptyDesc}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const downloadFilename = sanitizeFilename(storyTitle || t.untitledStory);

  return (
    <section
      id="player"
      aria-labelledby="player-heading"
      className="bg-[#111315] text-white rounded-2xl p-5 sm:p-6 shadow-lg flex flex-col gap-5"
    >
      <audio
        ref={audioRef}
        src={audioAsset.audioUrl}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="player-heading" className="text-sm font-semibold text-white truncate">
            {storyTitle.trim() || t.untitledStory}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            <span>{audioAsset.voiceSummary}</span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="font-mono tabular-nums">
              WAV 24kHz
            </span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="font-mono tabular-nums">
              {formatFileSize(audioAsset.byteLength)}
            </span>
          </div>
        </div>

        <a
          href={audioAsset.audioUrl}
          download={downloadFilename}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#111315] bg-white rounded-lg hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.downloadBtn}</span>
        </a>
      </div>

      {/* Interactive Waveform Scrubber */}
      <div
        dir="ltr"
        className="flex flex-col gap-2"
      >
        <div
          className="h-10 flex items-end gap-1 select-none"
          role="group"
          aria-label={t.playerTitle}
        >
          {waveformPeaks.map((peak, index) => {
            const barRatio = (index + 0.5) / waveformPeaks.length;
            const isPlayed = barRatio <= progressRatio;
            return (
              <button
                key={index}
                type="button"
                aria-label={`${Math.round(barRatio * 100)}%`}
                onClick={() => handleSeekRatio(index / waveformPeaks.length)}
                className="flex-1 h-full flex items-end cursor-pointer group focus-visible:outline-1 focus-visible:outline-white"
              >
                <span
                  style={{ height: `${Math.round(peak * 100)}%` }}
                  className={`w-full rounded-xs transition-colors ${
                    isPlayed
                      ? 'bg-[#60A5FA]'
                      : 'bg-white/25 group-hover:bg-white/45'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <input
          type="range"
          min={0}
          max={effectiveDuration || 1}
          step={0.1}
          value={currentTime}
          aria-label={t.playerTitle}
          onChange={(e) => {
            const val = Number(e.target.value);
            if (audioRef.current) {
              audioRef.current.currentTime = val;
            }
            setCurrentTime(val);
          }}
          className="w-full accent-[#60A5FA] h-1.5 cursor-pointer"
        />
      </div>

      {/* Playback Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={isPlaying ? t.pauseBtn : t.playBtn}
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-white text-[#111315] hover:bg-neutral-100 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 ms-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            aria-label={t.rewindBtn}
            onClick={() => seekBy(-10)}
            className="w-9 h-9 rounded-lg border border-white/15 text-neutral-300 hover:text-white hover:border-white/30 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={t.forwardBtn}
            onClick={() => seekBy(10)}
            className="w-9 h-9 rounded-lg border border-white/15 text-neutral-300 hover:text-white hover:border-white/30 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
          </button>

          <span dir="ltr" className="font-mono text-xs text-neutral-300 tabular-nums ms-2">
            {formatAudioTime(currentTime)} / {formatAudioTime(effectiveDuration)}
          </span>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-1" role="group" aria-label={t.speedLabel}>
          {SPEED_OPTIONS.map((rate) => {
            const active = playbackRate === rate;
            return (
              <button
                key={rate}
                type="button"
                aria-pressed={active}
                onClick={() => setPlaybackRate(rate)}
                className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#111315] font-semibold'
                    : 'text-neutral-400 hover:text-white bg-white/5'
                }`}
              >
                {rate}x
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
