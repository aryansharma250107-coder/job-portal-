import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clapperboard,
  Clock,
  Play,
  PlayCircle,
  Search,
  Sparkles,
  Video,
} from 'lucide-react';
import heroBannerImg from '../../assets/images/video_academy_hero_1798449246765.jpg';
import {
  formatDuration,
  getRelatedVideos,
  VIDEO_CATALOG,
  VIDEO_CATEGORIES,
  type VideoCategoryId,
  type VideoItem,
} from '../../data/videoCatalog';
import { useI18n } from '../../lib/i18n';
import { UserRole, type CustomUser } from '../../types/models';
import { SectionHeader } from '../ui/Primitives';
import { useAcademyState } from './academyProgress';
import { SceneStageVisual } from './SceneStage';
import { ScreenRecorderPanel } from './ScreenRecorderPanel';
import { WalkthroughPlayer } from './WalkthroughPlayer';

export function VideoAcademyView({
  user,
  initialVideoId,
  onNavigate,
  onToast,
}: {
  user: CustomUser | null;
  initialVideoId?: string | null;
  onNavigate?: (viewId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const { lang } = useI18n();
  const { progressMap, overrideMap, recordProgress, saveOverride, removeOverride } = useAcademyState(user);

  const [selectedId, setSelectedId] = useState<string>(initialVideoId || VIDEO_CATALOG[0].id);
  const [autoPlay, setAutoPlay] = useState(Boolean(initialVideoId));
  const [category, setCategory] = useState<'all' | VideoCategoryId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'completed'>('all');
  const [search, setSearch] = useState('');
  const [showStudio, setShowStudio] = useState(false);

  const activeVideo: VideoItem = useMemo(
    () => VIDEO_CATALOG.find((v) => v.id === selectedId) || VIDEO_CATALOG[0],
    [selectedId]
  );

  const related = useMemo(() => getRelatedVideos(activeVideo, 5), [activeVideo]);

  const continueWatching = useMemo(() => {
    return VIDEO_CATALOG.filter((v) => {
      const p = progressMap[v.id];
      return p && p.watchedSeconds > 0 && !p.completed;
    }).sort((a, b) => (progressMap[a.id].lastWatchedAt < progressMap[b.id].lastWatchedAt ? 1 : -1));
  }, [progressMap]);

  const completedCount = useMemo(
    () => VIDEO_CATALOG.filter((v) => progressMap[v.id]?.completed).length,
    [progressMap]
  );

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VIDEO_CATALOG.filter((v) => {
      if (category !== 'all' && v.category !== category) return false;
      const p = progressMap[v.id];
      if (statusFilter === 'completed' && !p?.completed) return false;
      if (statusFilter === 'in_progress' && !(p && p.watchedSeconds > 0 && !p.completed)) return false;
      if (!q) return true;
      return (
        v.title.en.toLowerCase().includes(q) ||
        v.title[lang].toLowerCase().includes(q) ||
        v.summary.en.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    });
  }, [category, statusFilter, search, progressMap, lang]);

  const openVideo = (id: string, playNow = true) => {
    setSelectedId(id);
    setAutoPlay(playNow);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-7">
      <SectionHeader
        title="HireSmart AI Video Academy"
        description={`${VIDEO_CATALOG.length} feature-specific interactive narrated walkthroughs in English, Hindi, and Gujarati—plus a real screen recording studio.`}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums">
              {completedCount} / {VIDEO_CATALOG.length} Completed
            </span>
            <button
              type="button"
              onClick={() => setShowStudio((s) => !s)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                showStudio
                  ? 'border-[#4169E1] bg-[#4169E1] text-white'
                  : 'border-slate-300 dark:border-[#263A66] text-[#101B3D] dark:text-white hover:border-[#4169E1]'
              }`}
            >
              <Clapperboard className="w-3.5 h-3.5" />
              {showStudio ? 'Hide Production Studio' : 'Production Studio'}
            </button>
          </div>
        }
      />

      {/* Optional Production Studio (Screen Recorder + Super Admin Hosted Video URL) */}
      {showStudio && (
        <ScreenRecorderPanel
          isAdmin={user?.role === UserRole.SUPER_ADMIN}
          overrideMap={overrideMap}
          onSaveOverride={saveOverride}
          onRemoveOverride={removeOverride}
          onToast={onToast}
        />
      )}

      {/* Hero Intro Spotlight Banner (when viewing top / non-filtered) */}
      {!search && category === 'all' && statusFilter === 'all' && (
        <div className="relative rounded-2xl overflow-hidden border border-[#203159] shadow-xl">
          <img
            src={heroBannerImg}
            alt="HireSmart AI Video Academy Studio"
            className="w-full h-52 sm:h-60 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1224]/92 via-[#0B1224]/75 to-transparent flex items-center">
            <div className="p-6 sm:p-8 max-w-xl space-y-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#22D3EE]">
                <Sparkles className="w-3.5 h-3.5" /> Featured Brand Walkthrough
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white font-display leading-tight">
                {VIDEO_CATALOG[0].title[lang] || VIDEO_CATALOG[0].title.en}
              </h2>
              <p className="text-xs text-slate-200 leading-relaxed line-clamp-2">
                {VIDEO_CATALOG[0].summary[lang] || VIDEO_CATALOG[0].summary.en}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openVideo('brand-intro', true)}
                  className="px-4 py-2 text-xs font-bold text-white sh-btn-gradient rounded-xl inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Watch Intro ({formatDuration(VIDEO_CATALOG[0].durationSec)})
                </button>
                <button
                  type="button"
                  onClick={() => openVideo('ai-resume', true)}
                  className="px-4 py-2 text-xs font-semibold text-white border border-white/30 rounded-xl hover:bg-white/10"
                >
                  AI Resume Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Player + Related Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <WalkthroughPlayer
            video={activeVideo}
            override={overrideMap[activeVideo.id]}
            progress={progressMap[activeVideo.id]}
            autoPlay={autoPlay}
            onProgress={recordProgress}
            onOpenFeature={onNavigate}
          />
          <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="font-semibold text-[#4169E1] dark:text-[#22D3EE]">
                  {VIDEO_CATEGORIES.find((c) => c.id === activeVideo.category)?.label[lang]}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-[#64748B] dark:text-slate-400">{activeVideo.level}</span>
                <span className="text-slate-400">·</span>
                <span className="text-[#64748B] dark:text-slate-400 font-mono">{formatDuration(activeVideo.durationSec)}</span>
              </div>
              <h2 className="text-lg font-bold text-[#101B3D] dark:text-white font-display">
                {activeVideo.title[lang] || activeVideo.title.en}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-300 leading-relaxed max-w-2xl">
                {activeVideo.summary[lang] || activeVideo.summary.en}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#162447] text-[10px] font-semibold text-slate-600 dark:text-slate-300 shrink-0 whitespace-nowrap">
              {overrideMap[activeVideo.id] ? 'Hosted Video' : 'Interactive Walkthrough'}
            </span>
          </div>
        </div>

        {/* Related Videos Sidebar */}
        <div className="lg:col-span-4 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display px-1">Up Next &amp; Related</h3>
          <div className="space-y-2.5">
            {related.map((rv) => {
              const p = progressMap[rv.id];
              return (
                <button
                  key={rv.id}
                  type="button"
                  onClick={() => openVideo(rv.id, true)}
                  className="w-full text-left flex gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#162447] transition-colors group"
                >
                  <div className="relative w-28 h-16 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-[#203159]">
                    <SceneStageVisual visual={rv.previewVisual} accentFrom={rv.accentFrom} accentTo={rv.accentTo} compact />
                    <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/75 text-white text-[9px] font-mono">
                      {formatDuration(rv.durationSec)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 py-0.5">
                    <p className="text-xs font-bold text-[#101B3D] dark:text-white group-hover:text-[#4169E1] line-clamp-2 leading-snug">
                      {rv.title[lang] || rv.title.en}
                    </p>
                    <p className="text-[10px] text-[#64748B] dark:text-slate-400 mt-1 flex items-center gap-1">
                      {p?.completed ? (
                        <><CheckCircle2 className="w-3 h-3 text-emerald-500" /> Completed</>
                      ) : p?.percentComplete ? (
                        `${p.percentComplete}% watched`
                      ) : (
                        overrideMap[rv.id] ? 'Hosted Video' : 'Interactive Walkthrough'
                      )}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Continue Watching Row */}
      {continueWatching.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#4169E1] dark:text-[#22D3EE]" /> Continue Watching
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {continueWatching.slice(0, 4).map((v) => {
              const p = progressMap[v.id];
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => openVideo(v.id, true)}
                  className="text-left bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-xl overflow-hidden hover:border-[#4169E1] transition-colors group"
                >
                  <div className="relative h-28">
                    <SceneStageVisual visual={v.previewVisual} accentFrom={v.accentFrom} accentTo={v.accentTo} compact />
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40">
                      <div className="h-full bg-[#22D3EE]" style={{ width: `${p?.percentComplete || 0}%` }} />
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-bold text-[#101B3D] dark:text-white line-clamp-1 group-hover:text-[#4169E1]">
                      {v.title[lang] || v.title.en}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 font-mono">
                      {p?.percentComplete || 0}% · {formatDuration(v.durationSec)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Category Filter Bar */}
      <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 border border-slate-300 dark:border-[#263A66] rounded-xl">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tutorials (e.g. Resume, Mock Interview, Fake Job, Remote...)"
              className="w-full text-sm bg-transparent focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'in_progress' | 'completed')}
            className="px-3 py-2 text-xs font-semibold border border-slate-300 dark:border-[#263A66] rounded-xl bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              category === 'all'
                ? 'bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white'
                : 'bg-slate-100 dark:bg-[#162447] text-[#64748B] dark:text-slate-300 hover:text-[#101B3D]'
            }`}
          >
            All ({VIDEO_CATALOG.length})
          </button>
          {VIDEO_CATEGORIES.map((cat) => {
            const count = VIDEO_CATALOG.filter((v) => v.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  category === cat.id
                    ? 'bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white'
                    : 'bg-slate-100 dark:bg-[#162447] text-[#64748B] dark:text-slate-300 hover:text-[#101B3D]'
                }`}
              >
                {cat.label[lang]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Category-Wise Video Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredVideos.map((v) => {
          const p = progressMap[v.id];
          const isSelected = v.id === activeVideo.id;
          const catMeta = VIDEO_CATEGORIES.find((c) => c.id === v.category);
          return (
            <div
              key={v.id}
              onClick={() => openVideo(v.id, true)}
              className={`sh-card-hover cursor-pointer bg-white dark:bg-[#111C38] border rounded-2xl overflow-hidden flex flex-col group ${
                isSelected
                  ? 'border-[#4169E1] ring-2 ring-[#4169E1]/20'
                  : 'border-slate-200 dark:border-[#203159] hover:border-[#4169E1]/60'
              }`}
            >
              <div className="relative h-40 overflow-hidden">
                <SceneStageVisual visual={v.previewVisual} accentFrom={v.accentFrom} accentTo={v.accentTo} compact />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                  <span className="w-11 h-11 rounded-full bg-white/95 text-[#4169E1] flex items-center justify-center opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all shadow-lg">
                    <Play className="w-5 h-5 ml-0.5 fill-current" />
                  </span>
                </div>
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#0B1224]/75 backdrop-blur-sm text-[10px] font-semibold text-white">
                  {overrideMap[v.id] ? 'Hosted Video' : 'Interactive Walkthrough'}
                </span>
                <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-[#0B1224]/80 text-[10px] font-mono text-white tabular-nums">
                  {formatDuration(v.durationSec)}
                </span>
                {p && p.percentComplete > 0 && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30">
                    <div
                      className={`h-full ${p.completed ? 'bg-emerald-400' : 'bg-[#22D3EE]'}`}
                      style={{ width: `${p.percentComplete}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold" style={{ color: catMeta?.accent || '#4169E1' }}>
                    {catMeta?.label[lang]}
                  </span>
                  {p?.completed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Done
                    </span>
                  ) : (
                    <span className="text-[#64748B] dark:text-slate-400">{v.level}</span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-[#101B3D] dark:text-white group-hover:text-[#4169E1] line-clamp-2 font-display leading-snug">
                  {v.title[lang] || v.title.en}
                </h4>
                <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 leading-relaxed flex-1">
                  {v.summary[lang] || v.summary.en}
                </p>
                <div className="pt-2 border-t border-slate-100 dark:border-[#203159] flex items-center justify-between text-[11px] font-semibold text-[#4169E1] dark:text-[#22D3EE]">
                  <span className="inline-flex items-center gap-1">
                    {overrideMap[v.id] ? <Video className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
                    {p?.completed ? 'Rewatch' : p?.percentComplete ? `Resume (${p.percentComplete}%)` : 'Watch Walkthrough'}
                  </span>
                  <span className="text-[#64748B] dark:text-slate-400 font-normal">EN · HI · GU</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredVideos.length === 0 && (
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-10 text-center text-sm text-[#64748B]">
          No tutorials match your current filter. Try clearing the search or choosing “All”.
        </div>
      )}
    </div>
  );
}
