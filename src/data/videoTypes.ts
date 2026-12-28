import type { LanguageCode } from '../lib/i18n';

export type VideoCategoryId =
  | 'intro'
  | 'candidate'
  | 'ai'
  | 'recruiter'
  | 'admin'
  | 'career';

export type SceneVisualType =
  | 'brand-hero'
  | 'auth-login'
  | 'profile-builder'
  | 'resume-upload'
  | 'job-search'
  | 'job-apply'
  | 'timeline-tracker'
  | 'saved-bookmarks'
  | 'ai-resume-score'
  | 'ai-mock-interview'
  | 'ai-skill-gap'
  | 'ai-roadmap'
  | 'ai-match'
  | 'ai-cover-letter'
  | 'ai-salary'
  | 'ai-chatbot'
  | 'company-profile'
  | 'job-post'
  | 'ats-pipeline'
  | 'interview-schedule'
  | 'analytics-chart'
  | 'admin-dashboard'
  | 'admin-users'
  | 'admin-verify'
  | 'fake-job-scan'
  | 'career-lesson';

export interface VideoScene {
  id: string;
  durationSec: number;
  visual: SceneVisualType;
  badge: string;
  heading: string;
  uiCallout: string;
  highlightLabel: string;
  metrics?: Array<{ label: string; value: string }>;
  bullets?: string[];
  narration: Record<LanguageCode, string>;
}

export interface VideoItem {
  id: string;
  title: Record<LanguageCode, string>;
  summary: Record<LanguageCode, string>;
  category: VideoCategoryId;
  durationSec: number;
  featured?: boolean;
  targetView?: string;
  level: 'Beginner' | 'Essential' | 'Pro';
  accentFrom: string;
  accentTo: string;
  previewVisual: SceneVisualType;
  scenes: VideoScene[];
}

export interface VideoCategoryMeta {
  id: VideoCategoryId;
  label: Record<LanguageCode, string>;
  shortDesc: string;
  accent: string;
}

export const VIDEO_CATEGORIES: VideoCategoryMeta[] = [
  {
    id: 'intro',
    label: { en: 'Platform Intro', hi: 'प्लेटफ़ॉर्म परिचय', gu: 'પ્લેટફોર્મ પરિચય' },
    shortDesc: 'How HireSmart AI unites candidates, recruiters, and admins.',
    accent: '#4169E1',
  },
  {
    id: 'candidate',
    label: { en: 'Candidate Guides', hi: 'उम्मीदवार गाइड', gu: 'ઉમેદવાર માર્ગદર્શિકા' },
    shortDesc: 'Registration, resumes, filters, internships, remote jobs, and tracking.',
    accent: '#0EA5E9',
  },
  {
    id: 'ai',
    label: { en: 'AI Feature Demos', hi: 'AI फ़ीचर डेमो', gu: 'AI ફીચર ડેમો' },
    shortDesc: 'Live walkthroughs of all 8 intelligent HireSmart AI tools.',
    accent: '#6366F1',
  },
  {
    id: 'recruiter',
    label: { en: 'Recruiter & HR', hi: 'रिक्रूटर और HR', gu: 'રિક્રૂટર અને HR' },
    shortDesc: 'Company setup, posting jobs, matching, interviews, and hiring analytics.',
    accent: '#10B981',
  },
  {
    id: 'admin',
    label: { en: 'Admin Tutorials', hi: 'एडमिन ट्यूटोरियल', gu: 'એડમિન ટ્યુટોરિયલ્સ' },
    shortDesc: 'Platform governance, verification, fake job detection, and reports.',
    accent: '#F59E0B',
  },
  {
    id: 'career',
    label: { en: 'Career Guidance', hi: 'करियर मार्गदर्शन', gu: 'કારકિર્દી માર્ગદર્શન' },
    shortDesc: 'Practical advice for resumes, technical & HR interviews, and freshers.',
    accent: '#EC4899',
  },
];

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}
