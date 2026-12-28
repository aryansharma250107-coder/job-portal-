import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Captions,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDuration, type VideoItem } from '../../data/videoTypes';
import { useI18n, type LanguageCode } from '../../lib/i18n';
import type { VideoOverride, VideoProgress } from '../../types/models';
import { SceneStageVisual } from './SceneStage';

function extractYouTubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').replace(/[^a-zA-Z0-9_-]/g, '');
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube-nocookie.com/embed/${v.replace(/[^a-zA-Z0-9_-]/g, '')}`;
      if (u.pathname.startsWith('/embed/')) return url;
    }
  } catch {
    return null;
  }
  return null;
}

function extractVimeoEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('vimeo.com')) {
      const match = u.pathname.match(/(\d+)/);
      return match ? `https://player.vimeo.com/video/${match[1]}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function speechLangTag(lang: LanguageCode): string {
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'gu') return 'gu-IN';
  return 'en-US';
}

export function WalkthroughPlayer({
  video,
  override,
  progress,
  autoPlay = false,
  onProgress,
  onOpenFeature,
  onCompletedNext,
}: {
  video: VideoItem;
  override?: VideoOverride;
  progress?: VideoProgress;
  autoPlay?: boolean;
  onProgress: (videoId: string, watchedSeconds: number, durationSeconds: number, completed?: boolean) => void;
  onOpenFeature?: (viewId: string) => void;
  onCompletedNext?: () => void;
}) {
  const { lang, setLang } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const lastSavedRef = useRef<number>(0);

  const [playing, setPlaying] = useState(autoPlay);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [voiceOn, setVoiceOn] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const totalSec = video.durationSec;

  // Reset cleanly on video switch
  useEffect(() => {
    const startAt = progress && !progress.completed && progress.watchedSeconds < totalSec - 2
      ? progress.watchedSeconds
      : 0;
    setElapsed(startAt);
    setPlaying(autoPlay);
    lastSavedRef.current = startAt;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [video.id, autoPlay, totalSec]);

  // Compute active scene & offset
  const { sceneIndex, activeScene, sceneStarts } = useMemo(() => {
    let cursor = 0;
    const starts: number[] = [];
    for (const s of video.scenes) {
      starts.push(cursor);
      cursor += s.durationSec;
    }
    let idx = 0;
    for (let i = 0; i < starts.length; i++) {
      if (elapsed >= starts[i]) idx = i;
    }
    return { sceneIndex: idx, activeScene: video.scenes[idx] || video.scenes[0], sceneStarts: starts };
  }, [elapsed, video.scenes]);

  // Gentle ambient Web Audio pad
  useEffect(() => {
    if (override) return;
    if (!playing || !musicOn) {
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.2);
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        const freqs = [220, 277.18, 329.63, 415.3]; // warm A maj7 pad
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.value = f;
          const subGain = ctx.createGain();
          subGain.gain.value = 0.012;
          osc.connect(subGain);
          subGain.connect(master);
          osc.start();
        });
        audioCtxRef.current = ctx;
        gainRef.current = master;
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      gainRef.current?.gain.setTargetAtTime(0.6, audioCtxRef.current.currentTime, 0.4);
    } catch {
      // silent fallback
    }
  }, [playing, musicOn, override]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Web Speech voice-over per scene
  useEffect(() => {
    if (override || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    if (!playing || !voiceOn || !activeScene) return;

    const text = activeScene.narration[lang] || activeScene.narration.en;
    const utter = new SpeechSynthesisUtterance(text);
    const targetTag = speechLangTag(lang);
    utter.lang = targetTag;
    utter.rate = Math.min(1.5, Math.max(0.75, speed));
    const voices = synth.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(lang)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (matchedVoice) utter.voice = matchedVoice;
    synth.speak(utter);

    return () => {
      synth.cancel();
    };
  }, [playing, voiceOn, activeScene, lang, speed, override]);

  // Playback tick loop + throttled progress persistence
  useEffect(() => {
    if (override || !playing) return;
    const interval = window.setInterval(() => {
      setElapsed((prev) => {
        const next = Math.min(totalSec, prev + 0.25 * speed);
        if (next - lastSavedRef.current >= 4 || next >= totalSec) {
          lastSavedRef.current = next;
          onProgress(video.id, next, totalSec, next >= totalSec);
        }
        if (next >= totalSec) {
          setPlaying(false);
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
          onCompletedNext?.();
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [playing, speed, totalSec, video.id, onProgress, override, onCompletedNext]);

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore if browser disallows
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const jumpScene = (dir: -1 | 1) => {
    const nextIdx = Math.min(video.scenes.length - 1, Math.max(0, sceneIndex + dir));
    const sec = sceneStarts[nextIdx] || 0;
    setElapsed(sec);
    lastSavedRef.current = sec;
  };

  const pct = Math.min(100, (elapsed / Math.max(1, totalSec)) * 100);
  const ytEmbed = override?.provider === 'youtube' ? extractYouTubeEmbed(override.videoUrl) : null;
  const vimeoEmbed = override?.provider === 'vimeo' ? extractVimeoEmbed(override.videoUrl) : null;

  return (
    <div ref={containerRef} className="bg-[#0B1224] text-white rounded-2xl overflow-hidden border border-[#203159] shadow-2xl flex flex-col">
      {/* Real Hosted Video Playback when Super Admin attaches a verified video URL */}
      {override ? (
        <div className="relative aspect-video bg-black">
          {ytEmbed || vimeoEmbed ? (
            <iframe
              src={ytEmbed || vimeoEmbed || ''}
              title={video.title[lang] || video.title.en}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <video
              controls
              autoPlay={autoPlay}
              src={override.videoUrl}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration && v.currentTime - lastSavedRef.current >= 5) {
                  lastSavedRef.current = v.currentTime;
                  onProgress(video.id, v.currentTime, v.duration, v.currentTime / v.duration >= 0.9);
                }
              }}
              onEnded={(e) => onProgress(video.id, e.currentTarget.duration || totalSec, e.currentTarget.duration || totalSec, true)}
              className="w-full h-full"
            />
          )}
        </div>
      ) : (
        /* Interactive Narrated Walkthrough Stage */
        <div className="relative aspect-video overflow-hidden">
          <SceneStageVisual
            visual={activeScene.visual}
            accentFrom={video.accentFrom}
            accentTo={video.accentTo}
          />

          {/* Top-left honest format badge + scene indicator */}
          <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-20">
            <span className="px-2.5 py-1 rounded-lg bg-[#0B1224]/75 backdrop-blur-md border border-white/15 text-[10px] font-semibold tracking-wide text-[#22D3EE]">
              Interactive Walkthrough · {activeScene.badge}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#0B1224]/75 backdrop-blur-md border border-white/15 text-[10px] font-mono text-slate-200 tabular-nums">
              Scene {sceneIndex + 1}/{video.scenes.length}
            </span>
          </div>

          {/* Animated floating callout card (top right desktop) */}
          <div className="hidden sm:block absolute top-12 right-4 max-w-[230px] bg-[#101B3D]/90 backdrop-blur-md border border-[#22D3EE]/30 rounded-xl p-3 shadow-xl z-20 animate-fade-up">
            <p className="text-[10px] font-bold text-[#22D3EE]">{activeScene.highlightLabel}</p>
            <p className="text-[11px] font-semibold text-white mt-0.5 leading-snug">{activeScene.heading}</p>
            <p className="text-[10px] text-slate-300 mt-1 leading-snug">{activeScene.uiCallout}</p>
            {activeScene.metrics && (
              <div className="grid grid-cols-3 gap-1 mt-2 pt-2 border-t border-white/10 text-center">
                {activeScene.metrics.map((m) => (
                  <div key={m.label}>
                    <p className="text-[9px] font-mono font-bold text-white">{m.value}</p>
                    <p className="text-[8px] text-slate-400 truncate">{m.label}</p>
                  </div>
                ))}
              </div>
            )}
            {activeScene.bullets && !activeScene.metrics && (
              <ul className="mt-2 pt-2 border-t border-white/10 space-y-0.5 text-[9px] text-slate-200 list-disc pl-3">
                {activeScene.bullets.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            )}
          </div>

          {/* Center play overlay when paused */}
          {!playing && (
            <button
              type="button"
              onClick={() => {
                if (elapsed >= totalSec - 0.5) setElapsed(0);
                setPlaying(true);
              }}
              aria-label="Play walkthrough"
              className="absolute inset-0 z-10 flex items-center justify-center bg-[#0B1224]/30 hover:bg-[#0B1224]/20 transition-colors"
            >
              <span className="w-16 h-16 rounded-full bg-gradient-to-br from-[#4169E1] to-[#22D3EE] text-white shadow-2xl shadow-[#4169E1]/40 flex items-center justify-center hover:scale-105 transition-transform">
                <Play className="w-7 h-7 ml-1 fill-current" />
              </span>
            </button>
          )}

          {/* Live synchronized captions */}
          {captionsOn && (
            <div className="absolute bottom-3 left-3 right-3 z-20 flex justify-center pointer-events-none">
              <p className="max-w-3xl text-center px-4 py-2 rounded-xl bg-[#0B1224]/85 backdrop-blur-md border border-white/15 text-xs sm:text-[13px] text-white leading-snug shadow-lg">
                {activeScene.narration[lang] || activeScene.narration.en}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Playback Controls Bar */}
      <div className="bg-[#0D162C] px-4 py-3 space-y-2.5 border-t border-white/10">
        {!override && (
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-slate-300 tabular-nums w-10">{formatDuration(elapsed)}</span>
            <input
              type="range"
              min={0}
              max={totalSec}
              step={0.5}
              value={elapsed}
              aria-label="Seek timeline"
              onChange={(e) => {
                const sec = Number(e.target.value);
                setElapsed(sec);
                lastSavedRef.current = sec;
              }}
              className="flex-1 h-1.5 accent-[#22D3EE] cursor-pointer"
            />
            <span className="text-[11px] font-mono text-slate-400 tabular-nums w-10 text-right">{formatDuration(totalSec)}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {!override && (
              <>
                <button
                  type="button"
                  onClick={() => jumpScene(-1)}
                  aria-label="Previous scene"
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (elapsed >= totalSec - 0.5) setElapsed(0);
                    setPlaying((p) => !p);
                  }}
                  aria-label={playing ? 'Pause' : 'Play'}
                  className="px-3.5 py-2 rounded-lg bg-[#4169E1] hover:bg-[#5277E8] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => jumpScene(1)}
                  aria-label="Next scene"
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  aria-label="Playback speed"
                  className="ml-1 px-2 py-1.5 text-[11px] font-mono bg-white/10 border border-white/15 rounded-lg text-white cursor-pointer"
                >
                  <option value={0.75} className="text-slate-900">0.75x</option>
                  <option value={1} className="text-slate-900">1x</option>
                  <option value={1.25} className="text-slate-900">1.25x</option>
                  <option value={1.5} className="text-slate-900">1.5x</option>
                </select>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!override && (
              <>
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LanguageCode)}
                  aria-label="Narration language"
                  className="px-2 py-1.5 text-[11px] font-semibold bg-white/10 border border-white/15 rounded-lg text-white cursor-pointer"
                >
                  <option value="en" className="text-slate-900">EN</option>
                  <option value="hi" className="text-slate-900">हिंदी</option>
                  <option value="gu" className="text-slate-900">ગુજરાતી</option>
                </select>
                <button
                  type="button"
                  onClick={() => setVoiceOn((v) => !v)}
                  title={voiceOn ? 'Mute voice-over' : 'Enable voice-over'}
                  className={`p-2 rounded-lg border text-xs ${voiceOn ? 'border-[#22D3EE]/50 text-[#22D3EE] bg-[#22D3EE]/10' : 'border-white/15 text-slate-400 hover:text-white'}`}
                >
                  {voiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setMusicOn((m) => !m)}
                  title={musicOn ? 'Mute background music' : 'Play soft ambient music'}
                  className={`p-2 rounded-lg border text-xs ${musicOn ? 'border-[#6366F1]/60 text-indigo-300 bg-[#6366F1]/20' : 'border-white/15 text-slate-400 hover:text-white'}`}
                >
                  <Music className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCaptionsOn((c) => !c)}
                  title={captionsOn ? 'Hide captions' : 'Show captions'}
                  className={`p-2 rounded-lg border text-xs ${captionsOn ? 'border-white/40 text-white bg-white/10' : 'border-white/15 text-slate-400 hover:text-white'}`}
                >
                  <Captions className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onProgress(video.id, totalSec, totalSec, true)}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                progress?.completed
                  ? 'border-emerald-400/50 text-emerald-300 bg-emerald-500/15'
                  : 'border-white/20 text-slate-200 hover:bg-white/10'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {progress?.completed ? 'Completed' : 'Mark Complete'}
            </button>

            {video.targetView && onOpenFeature && (
              <button
                type="button"
                onClick={() => onOpenFeature(video.targetView!)}
                className="px-2.5 py-1.5 rounded-lg bg-white text-[#101B3D] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-slate-100"
              >
                Open Feature <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              className="p-2 rounded-lg border border-white/15 text-slate-300 hover:text-white hover:bg-white/10"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Honest disclosure note */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 pt-1 border-t border-white/5">
          <span>
            {override
              ? `Playing hosted ${override.provider.toUpperCase()} video attached by Super Admin.`
              : 'Interactive narrated walkthrough using live UI scenes, browser voice-over & synchronized captions (not a pre-rendered .mp4 file).'}
          </span>
          {!override && <span className="font-mono tabular-nums">{Math.round(pct)}% watched</span>}
        </div>
      </div>
    </div>
  );
}
