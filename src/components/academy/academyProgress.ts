import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import type { CustomUser, VideoOverride, VideoProgress } from '../../types/models';

const LOCAL_KEY = 'hiresmart_video_progress_v1';

export type ProgressMap = Record<string, VideoProgress>;
export type OverrideMap = Record<string, VideoOverride>;

function loadLocalProgress(): ProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ProgressMap;
  } catch {
    return {};
  }
}

function saveLocalProgress(map: ProgressMap): void {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota
  }
}

export function useAcademyState(user: CustomUser | null) {
  const [progressMap, setProgressMap] = useState<ProgressMap>(loadLocalProgress);
  const [overrideMap, setOverrideMap] = useState<OverrideMap>({});

  const refresh = useCallback(async () => {
    try {
      const ovRes = await apiRequest<{ overrides: VideoOverride[] }>('/api/academy/overrides');
      const nextOv: OverrideMap = {};
      for (const o of ovRes.overrides || []) nextOv[o.videoId] = o;
      setOverrideMap(nextOv);
    } catch {
      // non-fatal
    }
    if (user) {
      try {
        const res = await apiRequest<{ progress: VideoProgress[] }>('/api/academy/progress');
        const next: ProgressMap = {};
        for (const p of res.progress || []) next[p.videoId] = p;
        setProgressMap(next);
      } catch {
        // non-fatal
      }
    } else {
      setProgressMap(loadLocalProgress());
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const recordProgress = useCallback(
    async (videoId: string, watchedSeconds: number, durationSeconds: number, completed?: boolean) => {
      const pct = Math.min(100, Math.round((watchedSeconds / Math.max(1, durationSeconds)) * 100));
      const isDone = Boolean(completed || pct >= 90);
      const now = new Date().toISOString();

      setProgressMap((prev) => {
        const existing = prev[videoId];
        const updated: VideoProgress = {
          id: existing?.id || `local_${videoId}`,
          userId: user?.id || 'guest',
          videoId,
          watchedSeconds: Math.max(existing?.watchedSeconds || 0, watchedSeconds),
          durationSeconds,
          percentComplete: Math.max(existing?.percentComplete || 0, isDone ? 100 : pct),
          completed: Boolean(existing?.completed || isDone),
          lastWatchedAt: now,
        };
        const next = { ...prev, [videoId]: updated };
        if (!user) saveLocalProgress(next);
        return next;
      });

      if (user) {
        try {
          await apiRequest('/api/academy/progress', {
            method: 'POST',
            body: JSON.stringify({
              videoId,
              watchedSeconds: Math.round(watchedSeconds),
              durationSeconds: Math.max(1, Math.round(durationSeconds)),
              completed: isDone,
            }),
          });
        } catch {
          // optimistic UI stays smooth
        }
      }
    },
    [user]
  );

  const saveOverride = useCallback(
    async (videoId: string, videoUrl: string, provider: VideoOverride['provider'], label?: string) => {
      const res = await apiRequest<{ override: VideoOverride }>(`/api/academy/overrides/${videoId}`, {
        method: 'PUT',
        body: JSON.stringify({ videoUrl, provider, label }),
      });
      setOverrideMap((prev) => ({ ...prev, [videoId]: res.override }));
      return res.override;
    },
    []
  );

  const removeOverride = useCallback(async (videoId: string) => {
    await apiRequest(`/api/academy/overrides/${videoId}`, { method: 'DELETE' });
    setOverrideMap((prev) => {
      const next = { ...prev };
      delete next[videoId];
      return next;
    });
  }, []);

  return { progressMap, overrideMap, recordProgress, saveOverride, removeOverride, refresh };
}
