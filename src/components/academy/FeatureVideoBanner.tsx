import React, { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import { formatDuration, getVideoById } from '../../data/videoCatalog';
import { useI18n } from '../../lib/i18n';
import type { CustomUser } from '../../types/models';
import { Modal } from '../ui/Primitives';
import { useAcademyState } from './academyProgress';
import { WalkthroughPlayer } from './WalkthroughPlayer';

export function FeatureVideoBanner({
  videoId,
  user,
  onOpenFeature,
}: {
  videoId: string;
  user: CustomUser | null;
  onOpenFeature?: (viewId: string) => void;
}) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const { progressMap, overrideMap, recordProgress } = useAcademyState(user);
  const video = getVideoById(videoId);

  if (!video) return null;
  const prog = progressMap[video.id];
  const isDone = Boolean(prog?.completed);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#101B3D]/5 via-[#4169E1]/8 to-[#22D3EE]/10 dark:from-[#162447] dark:to-[#111C38] border border-[#4169E1]/20 dark:border-[#263A66]">
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayCircle className="w-4 h-4 text-[#4169E1] dark:text-[#22D3EE] shrink-0" />
          <p className="text-xs text-[#172033] dark:text-slate-200 truncate">
            <span className="font-semibold">Quick Guide:</span> {video.title[lang] || video.title.en}
            <span className="text-[#64748B] dark:text-slate-400 font-mono ml-2">({formatDuration(video.durationSec)})</span>
            {isDone && <span className="ml-2 text-emerald-600 dark:text-emerald-400 font-semibold">· Completed</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-3 py-1 text-xs font-semibold text-white bg-[#4169E1] hover:bg-[#355AD0] rounded-lg whitespace-nowrap shrink-0 transition-colors"
        >
          {prog && !isDone ? 'Resume Walkthrough' : 'Watch Walkthrough'}
        </button>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={video.title[lang] || video.title.en}
        subtitle={video.summary[lang] || video.summary.en}
        size="xl"
      >
        <WalkthroughPlayer
          video={video}
          override={overrideMap[video.id]}
          progress={prog}
          autoPlay
          onProgress={recordProgress}
          onOpenFeature={onOpenFeature ? (v) => { setOpen(false); onOpenFeature(v); } : undefined}
        />
      </Modal>
    </>
  );
}
