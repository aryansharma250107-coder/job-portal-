import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Copy,
  Download,
  Loader2,
  Map,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { CustomUser, UserRole } from '../../types/models';
import { SectionHeader } from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

const AI_TAB_VIDEO_MAP: Record<AiToolTab, string> = {
  ranking: 'rec-ai-match',
  resume: 'ai-resume',
  mock: 'ai-mock',
  'skill-gap': 'ai-skill-gap',
  roadmap: 'ai-roadmap',
  match: 'ai-match',
  'cover-letter': 'ai-cover-letter',
  salary: 'ai-salary',
  jd: 'rec-post-job',
  coach: 'ai-coach',
};

export type AiToolTab =
  | 'ranking'
  | 'resume'
  | 'mock'
  | 'skill-gap'
  | 'roadmap'
  | 'match'
  | 'cover-letter'
  | 'salary'
  | 'jd'
  | 'coach';

interface AiEnvelope<T> {
  source: 'gemini_ai' | 'rule_based_fallback';
  isAiGenerated: boolean;
  notice?: string;
  result: T;
}

interface ResumeAnalysis {
  resumeScore: number;
  summary: string;
  overallReadiness: string;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  missingKeywords: string[];
  atsFormattingNotes: string[];
}

interface CandidateMatch {
  matchLevel: string;
  fitScorePercent: number;
  executiveExplanation: string;
  matchedSkills: string[];
  missingSkills: string[];
  skillGapRecommendations: string[];
  screeningQuestions: string[];
}

interface GeneratedJD {
  title: string;
  summary: string;
  responsibilities: string[];
  qualifications: string[];
  preferredSkills: string[];
  benefits: string[];
  interviewProcessOverview: string;
}

interface InterviewPack {
  roleFocus: string;
  questions: Array<{
    round: string;
    question: string;
    whatGoodLooksLike: string;
    followUp: string;
  }>;
  prepTips: string[];
}

interface AnswerEval {
  score: number;
  ratingLabel: string;
  strengths: string[];
  improvements: string[];
  sampleImprovedAnswer: string;
}

interface SkillGapCourse {
  compatibilityPercent: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendedCourses: Array<{
    skill: string;
    courseTitle: string;
    provider: string;
    estimatedWeeks: number;
    level: string;
  }>;
  summary: string;
}

interface CareerRoadmap {
  targetRole: string;
  estimatedMonths: number;
  overview: string;
  phases: Array<{
    phaseNumber: number;
    title: string;
    durationWeeks: number;
    skills: string[];
    milestones: string[];
    recommendedCert: string;
  }>;
}

interface CoverLetter {
  subjectLine: string;
  coverLetterText: string;
  toneSummary: string;
}

interface SalaryPred {
  currency: string;
  estimatedMin: number;
  estimatedMedian: number;
  estimatedMax: number;
  marketDemand: string;
  keyDrivers: string[];
  disclaimer: string;
}

interface RankedCandidate {
  applicationId: string;
  candidateName: string;
  jobTitle: string;
  rankScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  explanation: string;
  recommendationNote: string;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  actionItems?: string[];
  source?: 'gemini_ai' | 'rule_based_fallback';
}

function SourceNotice({ envelope }: { envelope: { source: string; isAiGenerated: boolean; notice?: string } | null }) {
  if (!envelope) return null;
  if (envelope.source === 'rule_based_fallback' || !envelope.isAiGenerated) {
    return (
      <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Rule-based fallback (not AI-generated)</p>
          <p className="text-amber-800 mt-0.5">{envelope.notice || 'Deterministic logic was used instead of live Gemini AI.'}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 inline-flex items-center gap-2">
      <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
      <span>Generated live with server-side Gemini AI</span>
    </div>
  );
}

export function AIStudioView({
  user,
  prefillResumeText,
  prefillTargetRole,
  prefillJobText,
  initialTab,
  onToast,
}: {
  user: CustomUser;
  prefillResumeText?: string;
  prefillTargetRole?: string;
  prefillJobText?: string;
  initialTab?: AiToolTab;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const canGenerateJd =
    user.role === UserRole.COMPANY_ADMIN ||
    user.role === UserRole.HR_MANAGER ||
    user.role === UserRole.RECRUITER ||
    user.role === UserRole.SUPER_ADMIN;

  const [tab, setTab] = useState<AiToolTab>(initialTab || (canGenerateJd ? 'ranking' : 'resume'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Ranking & live profile context
  const [jobsList, setJobsList] = useState<Array<{ id: string; title: string }>>([]);
  const [rankJobId, setRankJobId] = useState('');
  const [rankingEnv, setRankingEnv] = useState<AiEnvelope<RankedCandidate[]> | null>(null);
  const [savedResumes, setSavedResumes] = useState<Array<{ id: string; title: string; summary: string; skills: string[]; location: string }>>([]);
  const [recommendedJobs, setRecommendedJobs] = useState<Array<{
    id: string;
    title: string;
    description: string;
    skills: string[];
    location: string;
    overlapPct: number;
    matchedSkills: string[];
    company: { name: string } | null;
  }>>([]);

  // Resume analyzer
  const [resumeText, setResumeText] = useState(
    prefillResumeText ||
      'Senior Full-Stack Engineer with 6 years building Django REST APIs, normalized MySQL databases, and React/TypeScript web applications. Reduced API p95 latency by 58% through query indexing and Redis caching.'
  );
  const [targetRole, setTargetRole] = useState(prefillTargetRole || 'Senior Full-Stack Engineer');
  const [resumeEnv, setResumeEnv] = useState<AiEnvelope<ResumeAnalysis> | null>(null);

  // Mock interview & answer evaluation
  const [iqForm, setIqForm] = useState({
    jobTitle: 'Full-Stack Developer',
    skills: 'Python, Django, React, MySQL, REST APIs',
    experienceLevel: 'Mid-Level',
    mode: (canGenerateJd ? 'interviewer' : 'candidate') as 'interviewer' | 'candidate',
  });
  const [iqEnv, setIqEnv] = useState<AiEnvelope<InterviewPack> | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState('');
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [evalEnv, setEvalEnv] = useState<AiEnvelope<AnswerEval> | null>(null);

  // Skill Gap Analyzer with Courses
  const [sgForm, setSgForm] = useState({
    candidateSkills: 'Python, Django, HTML, CSS, JavaScript, SQL',
    targetRole: 'Senior Backend Engineer',
    jobRequirements: 'Seeking Senior Backend Engineer skilled in Python, Django REST Framework, MySQL, Redis, Docker, Kubernetes, AWS, and CI/CD.',
  });
  const [sgEnv, setSgEnv] = useState<AiEnvelope<SkillGapCourse> | null>(null);

  // Career Roadmap
  const [rmForm, setRmForm] = useState({
    currentRole: 'Junior Web Developer',
    targetRole: 'Full-Stack AI Engineer',
    currentSkills: 'HTML, CSS, JavaScript, Python',
    experienceYears: 1,
  });
  const [rmEnv, setRmEnv] = useState<AiEnvelope<CareerRoadmap> | null>(null);

  // Matching
  const [candidateText, setCandidateText] = useState(
    '6 years Python, Django REST Framework, React, TypeScript, MySQL, AWS EC2/RDS, Docker. Built enterprise RBAC portals.'
  );
  const [jobText, setJobText] = useState(
    prefillJobText ||
      'Seeking Senior Full-Stack Engineer with 5+ years in Python, Django, React, TypeScript, MySQL, Kubernetes, and Terraform.'
  );
  const [matchEnv, setMatchEnv] = useState<AiEnvelope<CandidateMatch> | null>(null);

  // Cover Letter Generator
  const [clForm, setClForm] = useState({
    candidateName: `${user.firstName} ${user.lastName}`,
    candidateSummary: 'Full-stack engineer experienced with Python, Django, React, and MySQL delivering scalable web products.',
    jobTitle: 'Full-Stack Software Engineer',
    companyName: 'Northstar Cloud Systems',
    jobDescription: 'Build reliable backend APIs and intuitive React interfaces in a collaborative engineering team.',
    tone: 'Professional' as 'Professional' | 'Confident' | 'Concise',
  });
  const [clEnv, setClEnv] = useState<AiEnvelope<CoverLetter> | null>(null);
  const [clEditedText, setClEditedText] = useState('');

  // Salary Predictor
  const [salForm, setSalForm] = useState({
    role: 'Full-Stack Software Engineer',
    skills: 'Python, Django, React, MySQL, AWS',
    experienceYears: 2,
    location: 'Ahmedabad, India',
  });
  const [salEnv, setSalEnv] = useState<AiEnvelope<SalaryPred> | null>(null);

  // JD Generator
  const [jdForm, setJdForm] = useState({
    title: 'Senior Backend Engineer',
    companyName: 'Northstar Cloud Systems',
    experienceLevel: '5–8 years',
    workMode: 'Hybrid',
    skills: 'Python, Django REST Framework, MySQL, Redis, Docker',
    notes: 'High-trust SaaS engineering team.',
  });
  const [jdEnv, setJdEnv] = useState<AiEnvelope<GeneratedJD> | null>(null);

  // Multi-turn Career Assistant Chatbot
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hi ${user.firstName}! I am your HireSmart AI Career Assistant. Ask me anything about resumes, interviews, Django/React projects, internships, or salary negotiation.`,
    },
  ]);

  useEffect(() => {
    if (prefillResumeText) setResumeText(prefillResumeText);
    if (prefillTargetRole) setTargetRole(prefillTargetRole);
    if (prefillJobText) setJobText(prefillJobText);
    if (initialTab) setTab(initialTab);
  }, [prefillResumeText, prefillTargetRole, prefillJobText, initialTab]);

  const loadWorkspaceContext = useCallback(async () => {
    try {
      const [recRes, resumeRes, profRes] = await Promise.all([
        apiRequest<{ jobs: typeof recommendedJobs }>('/api/jobs/recommended'),
        apiRequest<{ resumes: typeof savedResumes }>('/api/resumes'),
        apiRequest<{
          profile: { headline: string; bio: string; location: string; experienceYears: number };
          skills: Array<{ name: string }>;
        }>('/api/profile/me'),
      ]);
      setRecommendedJobs((recRes.jobs || []).slice(0, 6));
      setSavedResumes(resumeRes.resumes || []);
      const skillNames = (profRes.skills || []).map((s) => s.name);
      if (skillNames.length > 0 && !prefillJobText) {
        const expYears = profRes.profile?.experienceYears ?? 0;
        const summary = profRes.profile?.bio || profRes.profile?.headline || '';
        setSgForm((prev) => ({ ...prev, candidateSkills: skillNames.join(', ') }));
        setCandidateText(`${expYears} years experience. Skills: ${skillNames.join(', ')}. ${summary}`.trim());
        if (summary) {
          setClForm((prev) => ({ ...prev, candidateSummary: summary }));
        }
        if (profRes.profile?.location) {
          setSalForm((prev) => ({ ...prev, skills: skillNames.join(', '), experienceYears: expYears, location: profRes.profile.location || prev.location }));
        }
      }
    } catch {
      // silent non-blocking context enrichment
    }
    if (canGenerateJd) {
      try {
        const data = await apiRequest<{ jobs: Array<{ id: string; title: string }> }>('/api/jobs?scope=manage&pageSize=50');
        setJobsList(data.jobs);
      } catch {
        // silent
      }
    }
  }, [canGenerateJd, prefillJobText]);

  useEffect(() => {
    loadWorkspaceContext();
  }, [loadWorkspaceContext]);

  const runAction = async (fn: () => Promise<void>) => {
    setError('');
    setLoading(true);
    try {
      await fn();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      onToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResumeUpload = (file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onToast('error', 'File exceeds 5MB limit. Please upload a smaller resume.');
      return;
    }
    if (file.name.match(/\.(txt|md|csv)$/i)) {
      file.text().then((txt) => {
        setResumeText(txt.slice(0, 14000));
        onToast('success', `Loaded ${file.name} into analyzer.`);
      });
    } else if (file.name.match(/\.(pdf|docx|doc)$/i)) {
      onToast('info', `${file.name} validated (<= 5MB). For exact PDF/DOCX extraction without binary artifacts, paste your resume text below and click Analyze.`);
    } else {
      onToast('error', 'Unsupported format. Upload .pdf, .docx, .txt, or .md.');
    }
  };

  const handleDownloadCoverLetter = () => {
    const content = `${clEnv?.result.subjectLine || 'Cover Letter'}\n\n${clEditedText}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cover-letter-${clForm.companyName.toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('success', 'Cover letter downloaded.');
  };

  const handleSendChat = async (questionOverride?: string) => {
    const q = (questionOverride ?? chatInput).trim();
    if (q.length < 5) {
      onToast('info', 'Please enter at least 5 characters.');
      return;
    }
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, sender: 'user', text: q };
    setChatMessages((prev) => [...prev, userMsg]);
    if (!questionOverride) setChatInput('');
    await runAction(async () => {
      const historyContext = chatMessages
        .slice(-4)
        .map((m) => `${m.sender === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
        .join('\n');
      const res = await apiRequest<AiEnvelope<{ answer: string; actionItems: string[] }>>('/api/ai/coach', {
        method: 'POST',
        body: JSON.stringify({ question: q, context: `Role: ${user.role}\n${historyContext}`.slice(0, 1400) }),
      });
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          sender: 'assistant',
          text: res.result.answer,
          actionItems: res.result.actionItems,
          source: res.source,
        },
      ]);
    });
  };

  const tabs: Array<[AiToolTab, string]> = [
    ...(canGenerateJd ? ([['ranking', 'Candidate Ranking']] as Array<[AiToolTab, string]>) : []),
    ['resume', 'Resume Analyzer'],
    ['mock', 'Mock Interview'],
    ['skill-gap', 'Skill Gap & Courses'],
    ['roadmap', 'Career Roadmap'],
    ['match', 'Job Matching'],
    ['cover-letter', 'Cover Letter'],
    ['salary', 'Salary Predictor'],
    ...(canGenerateJd ? ([['jd', 'JD Generator']] as Array<[AiToolTab, string]>) : []),
    ['coach', 'AI Assistant'],
  ];

  const formatMoney = (val: number, cur: string) =>
    new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: cur === 'INR' ? 'INR' : 'USD',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="HireSmart AI Studio"
        description="8 intelligent career & hiring tools powered by server-side Gemini AI. Outputs explicitly disclose rule-based fallbacks when Gemini is unavailable."
      />
      <FeatureVideoBanner videoId={AI_TAB_VIDEO_MAP[tab]} user={user} />

      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-[#162447] rounded-xl">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            onClick={() => { setTab(id); setError(''); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
              tab === id
                ? 'bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white shadow-sm'
                : 'text-[#64748B] dark:text-slate-300 hover:text-[#101B3D] dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl">{error}</div>
      )}

      {/* Candidate Ranking (Staff) */}
      {tab === 'ranking' && canGenerateJd && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-[260px] flex-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">Filter by Vacancy</label>
              <select value={rankJobId} onChange={(e) => setRankJobId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value="">All active company applications</option>
                {jobsList.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
            </div>
            <button
              disabled={loading}
              onClick={() => runAction(async () => {
                const res = await apiRequest<AiEnvelope<RankedCandidate[]>>('/api/ai/rank-candidates', {
                  method: 'POST',
                  body: JSON.stringify({ jobId: rankJobId || undefined }),
                });
                setRankingEnv(res);
              })}
              className="px-5 py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl inline-flex items-center gap-2 disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Compute Explainable Ranking
            </button>
          </div>
          {rankingEnv && (
            <div className="space-y-4">
              <SourceNotice envelope={rankingEnv} />
              <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl overflow-x-auto jc-scroll">
                <table className="w-full text-sm text-left min-w-[740px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Candidate &amp; Role</th>
                      <th className="px-4 py-3 text-right">Score</th>
                      <th className="px-4 py-3">Explanation</th>
                      <th className="px-5 py-3">HR Decision Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rankingEnv.result.map((c) => (
                      <tr key={c.applicationId}>
                        <td className="px-5 py-3.5"><p className="font-semibold text-slate-900">{c.candidateName}</p><p className="text-xs text-slate-500">{c.jobTitle}</p></td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums">{c.rankScore}/100</td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">{c.explanation}</td>
                        <td className="px-5 py-3.5 text-xs text-slate-700">{c.recommendationNote}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 1. AI Resume Analyzer with /100 Score */}
      {tab === 'resume' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Role</label>
              <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            {savedResumes.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Load from My Saved Resumes</label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const r = savedResumes.find((item) => item.id === e.target.value);
                    if (r) {
                      setResumeText(`${r.title}\nLocation: ${r.location}\n\nSummary:\n${r.summary}\n\nSkills: ${r.skills.join(', ')}`.trim());
                      onToast('success', `Loaded "${r.title}" from your saved resumes.`);
                    }
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Select a saved resume...</option>
                  {savedResumes.map((r) => (
                    <option key={r.id} value={r.id}>{r.title}</option>
                  ))}
                </select>
              </div>
            )}
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleResumeUpload(e.dataTransfer.files?.[0]); }}
              className="flex flex-col items-center justify-center gap-1.5 border border-dashed border-[#4169E1]/50 bg-blue-50/40 dark:bg-[#4169E1]/10 rounded-xl p-4 cursor-pointer hover:border-[#4169E1] text-center"
            >
              <Upload className="w-4 h-4 text-[#4169E1] dark:text-[#22D3EE]" />
              <span className="text-xs font-semibold text-[#101B3D] dark:text-white">Upload PDF, DOCX, TXT or MD (max 5MB)</span>
              <span className="text-[11px] text-[#64748B]">.txt/.md auto-load; for PDF/DOCX paste extracted text below</span>
              <input type="file" accept=".pdf,.docx,.doc,.txt,.md" className="sr-only" onChange={(e) => handleResumeUpload(e.target.files?.[0])} />
            </label>
            <textarea rows={7} value={resumeText} onChange={(e) => setResumeText(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg leading-relaxed" />
            <button
              disabled={loading}
              onClick={() => runAction(async () => {
                const res = await apiRequest<AiEnvelope<ResumeAnalysis>>('/api/ai/analyze-resume', {
                  method: 'POST',
                  body: JSON.stringify({ resumeText, targetRole }),
                });
                setResumeEnv(res);
              })}
              className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Analyze &amp; Score Resume
            </button>
          </div>
          <div className="lg:col-span-7 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-5">
            {!resumeEnv ? (
              <p className="text-sm text-slate-500 py-12 text-center">Submit your resume to get a score out of 100, missing skills, strengths, and ATS formatting tips.</p>
            ) : (
              <>
                <SourceNotice envelope={resumeEnv} />
                <div className="space-y-2.5 pb-4 border-b border-slate-100">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#4169E1]">Resume Score</p>
                      <p className="text-sm text-slate-800 mt-0.5">{resumeEnv.result.summary}</p>
                    </div>
                    <span className="text-3xl font-bold text-[#101B3D] dark:text-white font-display tabular-nums shrink-0">
                      {resumeEnv.result.resumeScore}<span className="text-base text-slate-400">/100</span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#4169E1] via-[#6366F1] to-[#22D3EE]"
                      style={{ width: `${Math.min(100, Math.max(5, resumeEnv.result.resumeScore))}%` }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <h4 className="font-semibold text-emerald-700 mb-1">Strengths</h4>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">{resumeEnv.result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-amber-700 mb-1">Areas to Strengthen</h4>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">{resumeEnv.result.weaknesses.map((w, i) => <li key={i}>{w}</li>)}</ul>
                  </div>
                </div>
                <div className="text-xs">
                  <h4 className="font-semibold text-slate-900 mb-1">Improvements</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">{resumeEnv.result.improvementSuggestions.map((s, i) => <li key={i}>{s}</li>)}</ul>
                </div>
                <p className="text-xs text-slate-600"><strong className="text-slate-900">Missing Keywords:</strong> {resumeEnv.result.missingKeywords.join(' · ')}</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* 2. Interactive AI Mock Interview */}
      {tab === 'mock' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display">Interview Setup</h3>
            <input value={iqForm.jobTitle} onChange={(e) => setIqForm({ ...iqForm, jobTitle: e.target.value })} placeholder="Job Title" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={iqForm.skills} onChange={(e) => setIqForm({ ...iqForm, skills: e.target.value })} placeholder="Core Skills" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <select value={iqForm.experienceLevel} onChange={(e) => setIqForm({ ...iqForm, experienceLevel: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Fresher / Entry">Fresher / Entry Level</option>
              <option value="Mid-Level">Mid-Level</option>
              <option value="Senior">Senior</option>
            </select>
            <button
              disabled={loading}
              onClick={() => runAction(async () => {
                const res = await apiRequest<AiEnvelope<InterviewPack>>('/api/ai/interview-questions', {
                  method: 'POST',
                  body: JSON.stringify(iqForm),
                });
                setIqEnv(res);
                if (res.result.questions[0]) setSelectedQuestion(res.result.questions[0].question);
                setEvalEnv(null);
              })}
              className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl inline-flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Interview Questions
            </button>
          </div>
          <div className="lg:col-span-8 space-y-5">
            {!iqEnv ? (
              <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-8 text-center text-sm text-slate-500">
                Generate tailored interview questions, select any question to practice, and submit your answer for instant scoring and feedback.
              </div>
            ) : (
              <>
                <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
                  <SourceNotice envelope={iqEnv} />
                  {iqEnv.result.questions.map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => { setSelectedQuestion(q.question); setEvalEnv(null); }}
                      className={`w-full text-left border rounded-xl p-3.5 text-xs transition-colors ${
                        selectedQuestion === q.question ? 'border-[#4169E1] bg-blue-50/40' : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <span className="font-semibold text-[#4169E1]">{q.round}</span>
                      <p className="text-sm font-semibold text-slate-900 mt-1">{q.question}</p>
                    </button>
                  ))}
                </div>

                {selectedQuestion && (
                  <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-[#4169E1]">Practice Answer Evaluation</p>
                      <p className="text-sm font-bold text-slate-900 mt-1">{selectedQuestion}</p>
                    </div>
                    <textarea
                      rows={4}
                      value={practiceAnswer}
                      onChange={(e) => setPracticeAnswer(e.target.value)}
                      placeholder="Type your interview answer here (use Situation → Task → Action → Result)..."
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                    <button
                      disabled={loading || practiceAnswer.trim().length < 10}
                      onClick={() => runAction(async () => {
                        const res = await apiRequest<AiEnvelope<AnswerEval>>('/api/ai/evaluate-answer', {
                          method: 'POST',
                          body: JSON.stringify({ jobTitle: iqForm.jobTitle, question: selectedQuestion, answer: practiceAnswer }),
                        });
                        setEvalEnv(res);
                      })}
                      className="px-5 py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl disabled:opacity-50"
                    >
                      Evaluate My Answer
                    </button>

                    {evalEnv && (
                      <div className="pt-4 border-t border-slate-200 space-y-3 text-xs">
                        <SourceNotice envelope={evalEnv} />
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900 text-sm">{evalEnv.result.ratingLabel}</span>
                          <span className="text-2xl font-bold font-display tabular-nums text-[#4169E1]">{evalEnv.result.score}/100</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div><p className="font-semibold text-emerald-700 mb-1">Strengths</p><ul className="list-disc pl-4 space-y-1">{evalEnv.result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                          <div><p className="font-semibold text-amber-700 mb-1">Improvements</p><ul className="list-disc pl-4 space-y-1">{evalEnv.result.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                        </div>
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                          <p className="font-semibold text-slate-900 mb-1">Sample Stronger Answer</p>
                          <p className="text-slate-600 leading-relaxed">{evalEnv.result.sampleImprovedAnswer}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. AI Skill Gap Analyzer & Courses */}
      {tab === 'skill-gap' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
            <input value={sgForm.targetRole} onChange={(e) => setSgForm({ ...sgForm, targetRole: e.target.value })} placeholder="Target Role" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Your Current Skills</label>
              <textarea rows={3} value={sgForm.candidateSkills} onChange={(e) => setSgForm({ ...sgForm, candidateSkills: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Job Requirements</label>
              <textarea rows={4} value={sgForm.jobRequirements} onChange={(e) => setSgForm({ ...sgForm, jobRequirements: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <button
              disabled={loading}
              onClick={() => runAction(async () => {
                const res = await apiRequest<AiEnvelope<SkillGapCourse>>('/api/ai/skill-gap', { method: 'POST', body: JSON.stringify(sgForm) });
                setSgEnv(res);
              })}
              className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl inline-flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
              Analyze Gaps &amp; Recommend Courses
            </button>
          </div>
          <div className="lg:col-span-7 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-4">
            {!sgEnv ? (
              <p className="text-sm text-slate-500 py-12 text-center">Compare your skills to any job description to discover missing skills and recommended courses or certifications.</p>
            ) : (
              <>
                <SourceNotice envelope={sgEnv} />
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <p className="text-sm text-slate-800">{sgEnv.result.summary}</p>
                  <span className="text-2xl font-bold tabular-nums text-[#4169E1] shrink-0">{sgEnv.result.compatibilityPercent}%</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div><p className="font-semibold text-emerald-700 mb-1">Matched Skills</p><p>{sgEnv.result.matchedSkills.join(' · ') || 'None'}</p></div>
                  <div><p className="font-semibold text-red-700 mb-1">Missing Skills</p><p>{sgEnv.result.missingSkills.join(' · ') || 'None'}</p></div>
                </div>
                <div className="space-y-2.5 pt-2">
                  <h4 className="text-xs font-bold text-slate-900">Recommended Courses &amp; Certifications</h4>
                  {sgEnv.result.recommendedCourses.map((c, i) => (
                    <div key={i} className="border border-slate-200 rounded-xl p-3.5 text-xs flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{c.courseTitle}</p>
                        <p className="text-slate-500 mt-0.5">{c.provider} · Focus: {c.skill} · {c.level}</p>
                      </div>
                      <span className="font-mono text-[#4169E1] shrink-0">{c.estimatedWeeks} wks</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 4. AI Career Roadmap */}
      {tab === 'roadmap' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
            <input value={rmForm.currentRole} onChange={(e) => setRmForm({ ...rmForm, currentRole: e.target.value })} placeholder="Current Role" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={rmForm.targetRole} onChange={(e) => setRmForm({ ...rmForm, targetRole: e.target.value })} placeholder="Target Role" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input type="number" min={0} max={40} value={rmForm.experienceYears} onChange={(e) => setRmForm({ ...rmForm, experienceYears: Number(e.target.value) })} placeholder="Years Exp" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <textarea rows={3} value={rmForm.currentSkills} onChange={(e) => setRmForm({ ...rmForm, currentSkills: e.target.value })} placeholder="Current Skills" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <button
              disabled={loading}
              onClick={() => runAction(async () => {
                const res = await apiRequest<AiEnvelope<CareerRoadmap>>('/api/ai/career-roadmap', { method: 'POST', body: JSON.stringify(rmForm) });
                setRmEnv(res);
              })}
              className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl inline-flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Map className="w-4 h-4" />}
              Generate Visual Roadmap
            </button>
          </div>
          <div className="lg:col-span-8 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-5">
            {!rmEnv ? (
              <p className="text-sm text-slate-500 py-12 text-center">Generate a step-by-step career progression roadmap tailored to your target role and current skills.</p>
            ) : (
              <>
                <SourceNotice envelope={rmEnv} />
                <div>
                  <h3 className="text-lg font-bold text-[#101B3D] dark:text-white font-display">{rmEnv.result.targetRole} ({rmEnv.result.estimatedMonths} months)</h3>
                  <p className="text-xs text-slate-600 mt-1">{rmEnv.result.overview}</p>
                </div>
                <div className="space-y-4 border-l-2 border-[#4169E1]/30 pl-5 ml-2">
                  {rmEnv.result.phases.map((p) => (
                    <div key={p.phaseNumber} className="relative bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                      <span className="absolute -left-[29px] top-4 w-4 h-4 rounded-full bg-gradient-to-br from-[#4169E1] to-[#22D3EE] ring-4 ring-white dark:ring-[#111C38]" />
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-slate-900 text-sm">Phase {p.phaseNumber}: {p.title}</p>
                        <span className="font-mono text-[#4169E1]">{p.durationWeeks} weeks</span>
                      </div>
                      <p className="text-slate-600"><strong className="text-slate-800">Skills:</strong> {p.skills.join(' · ')}</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-700">{p.milestones.map((m, i) => <li key={i}>{m}</li>)}</ul>
                      <p className="text-emerald-700 font-medium">Milestone Cert: {p.recommendedCert}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 5. Personalized Job Recommendations & Compatibility Matching */}
      {tab === 'match' && (
        <div className="space-y-6">
          {recommendedJobs.length > 0 && (
            <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display">Recommended Jobs for Your Profile</h3>
                  <p className="text-[11px] text-[#64748B]">Ranked from live database vacancies using your profile skills. Click Explain Match to run an AI breakdown.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {recommendedJobs.map((rj) => (
                  <div key={rj.id} className="border border-slate-200 dark:border-[#203159] rounded-xl p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 line-clamp-1">{rj.title}</p>
                        <span className="text-xs font-mono font-bold text-[#4169E1] tabular-nums shrink-0">{rj.overlapPct}%</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{rj.company?.name || 'Employer'} · {rj.location}</p>
                      <p className="text-[11px] text-emerald-700 mt-1.5 line-clamp-1">
                        {rj.matchedSkills.length > 0 ? `Matched: ${rj.matchedSkills.join(', ')}` : 'Add skills in Profile to boost score'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        const formattedJob = `${rj.title} at ${rj.company?.name || 'Employer'}\nRequired skills: ${rj.skills.join(', ')}\n\n${rj.description}`;
                        setJobText(formattedJob);
                        runAction(async () => {
                          const res = await apiRequest<AiEnvelope<CandidateMatch>>('/api/ai/match-candidate', {
                            method: 'POST',
                            body: JSON.stringify({ candidateText, jobText: formattedJob }),
                          });
                          setMatchEnv(res);
                        });
                      }}
                      className="w-full py-1.5 text-xs font-semibold text-[#4169E1] border border-[#4169E1]/40 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      Explain Match
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Candidate Skills &amp; Summary</label>
                <textarea rows={5} value={candidateText} onChange={(e) => setCandidateText(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Job Description</label>
                <textarea rows={5} value={jobText} onChange={(e) => setJobText(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <button
                disabled={loading}
                onClick={() => runAction(async () => {
                  const res = await apiRequest<AiEnvelope<CandidateMatch>>('/api/ai/match-candidate', { method: 'POST', body: JSON.stringify({ candidateText, jobText }) });
                  setMatchEnv(res);
                })}
                className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl"
              >
                Run Compatibility Check
              </button>
            </div>
            <div className="lg:col-span-7 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-4">
              {!matchEnv ? (
                <p className="text-sm text-slate-500 py-12 text-center">Select a recommended role above or paste a job description to see why it matches and which skills to add.</p>
              ) : (
                <>
                  <SourceNotice envelope={matchEnv} />
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-sm text-slate-800">{matchEnv.result.executiveExplanation}</p>
                    <span className="text-3xl font-bold text-[#4169E1] font-display tabular-nums shrink-0">{matchEnv.result.fitScorePercent}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#4169E1] to-[#22D3EE]" style={{ width: `${matchEnv.result.fitScorePercent}%` }} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div><p className="font-semibold text-emerald-700 mb-1">Matched Skills</p><p>{matchEnv.result.matchedSkills.join(' · ') || 'None'}</p></div>
                    <div><p className="font-semibold text-red-700 mb-1">Missing Skills</p><p>{matchEnv.result.missingSkills.join(' · ') || 'None'}</p></div>
                  </div>
                  {matchEnv.result.skillGapRecommendations?.length > 0 && (
                    <div className="text-xs pt-2 border-t border-slate-100">
                      <p className="font-semibold text-slate-900 mb-1">Recommendations</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                        {matchEnv.result.skillGapRecommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. AI Cover Letter Generator */}
      {tab === 'cover-letter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
            <input value={clForm.jobTitle} onChange={(e) => setClForm({ ...clForm, jobTitle: e.target.value })} placeholder="Target Job Title" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={clForm.companyName} onChange={(e) => setClForm({ ...clForm, companyName: e.target.value })} placeholder="Company Name" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <select value={clForm.tone} onChange={(e) => setClForm({ ...clForm, tone: e.target.value as 'Professional' | 'Confident' | 'Concise' })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Professional">Tone: Professional</option>
              <option value="Confident">Tone: Confident</option>
              <option value="Concise">Tone: Concise</option>
            </select>
            <textarea rows={3} value={clForm.candidateSummary} onChange={(e) => setClForm({ ...clForm, candidateSummary: e.target.value })} placeholder="Your profile summary" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <textarea rows={3} value={clForm.jobDescription} onChange={(e) => setClForm({ ...clForm, jobDescription: e.target.value })} placeholder="Job description" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <button
              disabled={loading}
              onClick={() => runAction(async () => {
                const res = await apiRequest<AiEnvelope<CoverLetter>>('/api/ai/cover-letter', { method: 'POST', body: JSON.stringify(clForm) });
                setClEnv(res);
                setClEditedText(res.result.coverLetterText);
              })}
              className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl"
            >
              Generate Cover Letter
            </button>
          </div>
          <div className="lg:col-span-7 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-4">
            {!clEnv ? (
              <p className="text-sm text-slate-500 py-12 text-center">Generate a tailored cover letter, edit freely, copy, or download as a text file.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <SourceNotice envelope={clEnv} />
                  <div className="flex items-center gap-2">
                    <button onClick={() => { navigator.clipboard.writeText(clEditedText); onToast('success', 'Copied to clipboard.'); }} className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg inline-flex items-center gap-1">
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                    <button onClick={handleDownloadCoverLetter} className="px-3 py-1.5 text-xs font-semibold text-white bg-[#101B3D] rounded-lg inline-flex items-center gap-1">
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                </div>
                <p className="text-xs font-semibold text-slate-700">Subject: {clEnv.result.subjectLine}</p>
                <textarea rows={12} value={clEditedText} onChange={(e) => setClEditedText(e.target.value)} className="w-full px-4 py-3 text-sm border border-slate-300 rounded-xl leading-relaxed" />
              </>
            )}
          </div>
        </div>
      )}

      {/* 7. AI Salary Predictor */}
      {tab === 'salary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
            <input value={salForm.role} onChange={(e) => setSalForm({ ...salForm, role: e.target.value })} placeholder="Job Role" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={salForm.location} onChange={(e) => setSalForm({ ...salForm, location: e.target.value })} placeholder="City / Country (e.g. Ahmedabad, India or Remote, US)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input type="number" min={0} max={40} value={salForm.experienceYears} onChange={(e) => setSalForm({ ...salForm, experienceYears: Number(e.target.value) })} placeholder="Years of Experience" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={salForm.skills} onChange={(e) => setSalForm({ ...salForm, skills: e.target.value })} placeholder="Key Skills (comma separated)" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <button
              disabled={loading}
              onClick={() => runAction(async () => {
                const res = await apiRequest<AiEnvelope<SalaryPred>>('/api/ai/salary-predict', { method: 'POST', body: JSON.stringify(salForm) });
                setSalEnv(res);
              })}
              className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl"
            >
              Estimate Salary Range
            </button>
          </div>
          <div className="lg:col-span-7 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-5">
            {!salEnv ? (
              <p className="text-sm text-slate-500 py-12 text-center">Predict an indicative annual salary band (USD or INR) based on role, location, experience, and skills.</p>
            ) : (
              <>
                <SourceNotice envelope={salEnv} />
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <p className="text-[11px] text-slate-500">Low Estimate</p>
                    <p className="text-lg font-bold tabular-nums font-display mt-1">{formatMoney(salEnv.result.estimatedMin, salEnv.result.currency)}</p>
                  </div>
                  <div className="bg-gradient-to-br from-[#4169E1] to-[#6366F1] text-white rounded-xl p-4">
                    <p className="text-[11px] text-blue-100">Median</p>
                    <p className="text-lg font-bold tabular-nums font-display mt-1">{formatMoney(salEnv.result.estimatedMedian, salEnv.result.currency)}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <p className="text-[11px] text-slate-500">High Estimate</p>
                    <p className="text-lg font-bold tabular-nums font-display mt-1">{formatMoney(salEnv.result.estimatedMax, salEnv.result.currency)}</p>
                  </div>
                </div>
                <div className="text-xs space-y-1.5">
                  <p><strong className="text-slate-900">Market Demand:</strong> {salEnv.result.marketDemand}</p>
                  <p className="text-slate-600"><strong className="text-slate-900">Drivers:</strong> {salEnv.result.keyDrivers.join(' · ')}</p>
                </div>
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
                  <strong>Disclaimer:</strong> {salEnv.result.disclaimer}
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* JD Generator (Staff) */}
      {tab === 'jd' && canGenerateJd && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 space-y-3">
            <input value={jdForm.title} onChange={(e) => setJdForm({ ...jdForm, title: e.target.value })} placeholder="Role title" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={jdForm.companyName} onChange={(e) => setJdForm({ ...jdForm, companyName: e.target.value })} placeholder="Company name" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={jdForm.skills} onChange={(e) => setJdForm({ ...jdForm, skills: e.target.value })} placeholder="Skills" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <button
              disabled={loading}
              onClick={() => runAction(async () => {
                const res = await apiRequest<AiEnvelope<GeneratedJD>>('/api/ai/generate-jd', { method: 'POST', body: JSON.stringify(jdForm) });
                setJdEnv(res);
              })}
              className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl"
            >
              Generate Job Description
            </button>
          </div>
          <div className="lg:col-span-7 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-3 text-xs">
            {!jdEnv ? <p className="text-sm text-slate-500 py-10 text-center">Draft a polished enterprise job description.</p> : (
              <>
                <SourceNotice envelope={jdEnv} />
                <h3 className="text-lg font-bold text-slate-900 font-display">{jdEnv.result.title}</h3>
                <p className="text-slate-700 leading-relaxed">{jdEnv.result.summary}</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-700">{jdEnv.result.responsibilities.map((r, i) => <li key={i}>{r}</li>)}</ul>
              </>
            )}
          </div>
        </div>
      )}

      {/* 8. Multi-Turn AI Career Assistant Chatbot */}
      {tab === 'coach' && (
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl overflow-hidden flex flex-col max-w-4xl h-[540px]">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-[#203159] flex items-center gap-2.5 bg-slate-50 dark:bg-[#162447]">
            <Bot className="w-5 h-5 text-[#4169E1] dark:text-[#22D3EE]" />
            <div>
              <p className="text-sm font-bold text-[#101B3D] dark:text-white">HireSmart AI Career Assistant</p>
              <p className="text-[11px] text-[#64748B]">Answers career, interview, resume &amp; internship questions</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto jc-scroll p-5 space-y-4">
            {chatMessages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-2 ${
                    m.sender === 'user'
                      ? 'bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white'
                      : 'bg-slate-100 dark:bg-[#162447] text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.actionItems && m.actionItems.length > 0 && (
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] opacity-90">
                      {m.actionItems.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  )}
                  {m.source === 'rule_based_fallback' && (
                    <p className="text-[10px] text-amber-700 font-medium pt-1">Rule-based fallback (not AI-generated)</p>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 dark:bg-[#162447] rounded-2xl px-4 py-3 text-xs text-slate-500 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Thinking...
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-200 dark:border-[#203159] space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                'How do I crack my first internship interview?',
                'What should a fresher resume include?',
                'How do I negotiate remote job salary?',
              ].map((s) => (
                <button key={s} onClick={() => handleSendChat(s)} className="text-[11px] px-2.5 py-1 border border-slate-200 rounded-lg text-slate-600 hover:border-[#4169E1] hover:text-[#4169E1]">
                  {s}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendChat(); } }}
                placeholder="Ask your career question..."
                className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
              <button
                disabled={loading}
                onClick={() => handleSendChat()}
                className="px-4 py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl inline-flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" /> Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
