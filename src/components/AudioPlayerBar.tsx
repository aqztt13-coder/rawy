import { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play, Volume2 } from 'lucide-react';
import { UI_COPY } from '../data/copy';
import type { GeneratedAudioAsset, UiLocale } from '../types/story';
import { formatAudioTime, sanitizeFilename } from '../utils/storyAudio';

interface AudioPlayerBarProps { storyTitle:string; audioAsset:GeneratedAudioAsset|null; waveformPeaks:number[]; locale:UiLocale; }
const SPEED_OPTIONS=[0.75,1,1.25,1.5];

export function AudioPlayerBar({storyTitle,audioAsset,waveformPeaks,locale}:AudioPlayerBarProps) {
  const t=UI_COPY[locale];
  const audioRef=useRef<HTMLAudioElement|null>(null);
  const [isPlaying,setIsPlaying]=useState(false);
  const [currentTime,setCurrentTime]=useState(0);
  const [duration,setDuration]=useState(0);
  const [playbackRate,setPlaybackRate]=useState(1);
  useEffect(()=>{setIsPlaying(false);setCurrentTime(0);setDuration(audioAsset?.durationSeconds??0);if(audioRef.current){audioRef.current.pause();audioRef.current.currentTime=0;audioRef.current.playbackRate=playbackRate;}},[audioAsset?.audioUrl]);
  useEffect(()=>{if(audioRef.current)audioRef.current.playbackRate=playbackRate;},[playbackRate]);
  const togglePlay=async()=>{const el=audioRef.current;if(!el||!audioAsset)return;if(el.paused){try{await el.play();setIsPlaying(true);}catch{setIsPlaying(false);}}else{el.pause();setIsPlaying(false);}};
  const total=duration||audioAsset?.durationSeconds||0;
  const ratio=total>0?Math.min(1,currentTime/total):0;
  const filename=sanitizeFilename(storyTitle||t.untitledStory);
  return <section aria-labelledby="player-heading" className="player-bar flex min-h-[58px] items-center gap-3 rounded-2xl border px-3 py-2 shadow-sm">
    {audioAsset && <audio ref={audioRef} src={audioAsset.audioUrl} onTimeUpdate={e=>setCurrentTime(e.currentTarget.currentTime)} onLoadedMetadata={e=>{if(Number.isFinite(e.currentTarget.duration))setDuration(e.currentTarget.duration);}} onEnded={()=>setIsPlaying(false)} onPause={()=>setIsPlaying(false)} onPlay={()=>setIsPlaying(true)}/>}
    <button type="button" disabled={!audioAsset} onClick={togglePlay} aria-label={isPlaying?t.pauseBtn:t.playBtn} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400">{isPlaying?<Pause size={16}/>:<Play size={16} className="translate-x-px"/>}</button>
    <div className="min-w-0 flex-1">
      {audioAsset ? <><div className="mb-1 flex items-center justify-between gap-2"><h2 id="player-heading" className="truncate text-[11px] font-bold text-slate-700">{storyTitle||t.untitledStory}</h2><span dir="ltr" className="shrink-0 font-mono text-[10px] tabular-nums text-slate-500">{formatAudioTime(currentTime)} / {formatAudioTime(total)}</span></div>
        <div dir="ltr" className="flex h-6 items-end gap-[3px]" role="group" aria-label={t.playerTitle}>{waveformPeaks.slice(0,48).map((peak,index)=>{const played=(index+.5)/Math.min(waveformPeaks.length,48)<=ratio;return <button key={index} type="button" aria-label={Math.round((index+1)/Math.min(waveformPeaks.length,48)*100)+'%'} onClick={()=>{if(audioRef.current){const target=((index+.5)/Math.min(waveformPeaks.length,48))*total;audioRef.current.currentTime=target;setCurrentTime(target);}}} className="flex h-full flex-1 items-end"><span style={{height:Math.max(15,Math.round(peak*100))+'%'}} className={'w-full rounded-full '+(played?'bg-indigo-600':'bg-slate-300')}/></button>;})}</div>
      </> : <div className="flex items-center gap-2"><Volume2 size={15} className="shrink-0 text-slate-400"/><div className="min-w-0"><h2 id="player-heading" className="text-[11px] font-bold text-slate-700">{t.playerEmptyTitle}</h2><p className="truncate text-[10px] text-slate-500">{locale==='ar'?'اكتب القصة واختر الراوي ثم أنشئ الملف الصوتي للاستماع والتحميل.':t.playerEmptyDesc}</p></div></div>}
    </div>
    {audioAsset && <div className="flex shrink-0 items-center gap-1"><div className="hidden items-center gap-0.5 sm:flex" aria-label={t.speedLabel}>{SPEED_OPTIONS.map(rate=><button key={rate} type="button" aria-pressed={playbackRate===rate} onClick={()=>setPlaybackRate(rate)} className={'rounded-md px-1.5 py-1 font-mono text-[9px] '+(playbackRate===rate?'bg-indigo-100 font-bold text-indigo-700':'text-slate-500 hover:bg-slate-100')}>{rate}x</button>)}</div><a href={audioAsset.audioUrl} download={filename} className="flex h-8 items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50 px-2 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100"><Download size={13}/><span>WAV</span></a></div>}
  </section>;
}
