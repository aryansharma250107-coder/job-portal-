import { CORE_VIDEOS } from './videoCatalogCore';
import { PRO_VIDEOS } from './videoCatalogPro';
import { formatDuration, VIDEO_CATEGORIES, type VideoCategoryId, type VideoItem } from './videoTypes';

export { formatDuration, VIDEO_CATEGORIES };
export type { VideoCategoryId, VideoItem };

export const VIDEO_CATALOG: VideoItem[] = [...CORE_VIDEOS, ...PRO_VIDEOS];

export function getVideoById(id: string | null | undefined): VideoItem | undefined {
  if (!id) return undefined;
  return VIDEO_CATALOG.find((v) => v.id === id);
}

export function getRelatedVideos(video: VideoItem, count = 5): VideoItem[] {
  const sameCategory = VIDEO_CATALOG.filter((v) => v.id !== video.id && v.category === video.category);
  const others = VIDEO_CATALOG.filter((v) => v.id !== video.id && v.category !== video.category && v.featured);
  return [...sameCategory, ...others].slice(0, count);
}

export const TOTAL_VIDEO_COUNT = VIDEO_CATALOG.length;
