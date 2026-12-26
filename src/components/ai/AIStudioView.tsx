import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { CustomUser, UserRole } from '../../types/models';
import { SectionHeader } from '../ui/Primitives';

type ToolTab = 'resume' | 'match' | 'jd' | 'questions' | 'coach';

interface ResumeAnalysis {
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
  initialTab?: ToolTab;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const canGenerateJd =
    user.role === UserRole.COMPANY_ADMIN ||
    user.role === UserRole.HR_MANAGER ||
    user.role === UserRole.RECRUITER ||
    user.role === UserRole.SUPER_ADMIN;

  const [tab, setTab] = useState<ToolTab>(initialTab || 'resume');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Resume analysis
  const [resumeText, setResumeText] = useState(
    prefillResumeText ||
      'Senior Full-Stack Engineer with 6 years building Django REST APIs, normalized MySQL databases, and React/TypeScript web applications. Reduced API p95 latency by 58% through query indexing and Redis caching.'
  );
  const [targetRole, setTargetRole] = useState(prefillTargetRole || 'Senior Full-Stack Engineer');
  const [resumeResult, setResumeResult] = useState<ResumeAnalysis | null>(null);

  // Matching
  const [candidateText, setCandidateText] = useState(
    '6 years Python, Django REST Framework, React, TypeScript, MySQL, AWS EC2/RDS, Docker. Built enterprise RBAC portals and analytics dashboards.'
  );
  const [jobText, setJobText] = useState(
    prefillJobText ||
      'Seeking Senior Full-Stack Engineer with 5+ years in Python, Django, React, TypeScript, MySQL, Kubernetes, Terraform, and JWT security.'
  );
  const [matchResult, setMatchResult] = useState<CandidateMatch | null>(null);

  // JD Generator
  const [jdForm, setJdForm] = useState({
    title: 'Senior Backend Engineer',
    companyName: 'Northstar Cloud Systems',
    experienceLevel: '5–8 years',
    workMode: 'Hybrid',
    skills: 'Python, Django REST Framework, MySQL, Redis, Docker',
    notes: 'High-trust compliance SaaS engineering team.',
  });
  const [jdResult, setJdResult] = useState<GeneratedJD | null>(null);

  // Interview Questions
  const [iqForm, setIqForm] = useState({
    jobTitle: 'Senior Full-Stack Engineer',
    skills: 'Python, Django, React, MySQL, System Design',
    experienceLevel: 'Senior',
    mode: (canGenerateJd ? 'interviewer' : 'candidate') as 'interviewer' | 'candidate',
  });
  const [iqResult, setIqResult] = useState<InterviewPack | null>(null);

  // Coach
  const [coachQuestion, setCoachQuestion] = useState(
    'How should I structure my answer when asked about reducing database bottlenecks in a past project?'
  );
  const [coachReply, setCoachReply] = useState<{ answer: string; actionItems: string[] } | null>(null);

  useEffect(() => {
    if (prefillResumeText) setResumeText(prefillResumeText);
    if (prefillTargetRole) setTargetRole(prefillTargetRole);
    if (prefillJobText) setJobText(prefillJobText);
    if (initialTab) setTab(initialTab);
  }, [prefillResumeText, prefillTargetRole, prefillJobText, initialTab]);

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

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI Recruitment Studio"
        description="Server-side Google Gemini tools providing explainable resume feedback, skill gap analysis, job description drafts, and structured interview prep."
      />

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            ['resume', 'Resume Analysis'],
            ['match', 'Match & Skill Gap'],
            ...(canGenerateJd ? [['jd', 'Job Description']] : []),
            ['questions', 'Interview Questions'],
            ['coach', 'Prep Coach'],
          ] as Array<[ToolTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => { setTab(id); setError(''); }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}

      {/* 1. Resume Analysis */}
      {tab === 'resume' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Role</label>
              <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Resume Text</label>
              <textarea rows={9} value={resumeText} onChange={(e) => setResumeText(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg leading-relaxed" />
            </div>
            <button
              disabled={loading}
              onClick={() =>
                runAction(async () => {
                  const res = await apiRequest<{ result: ResumeAnalysis }>('/api/ai/analyze-resume', {
                    method: 'POST',
                    body: JSON.stringify({ resumeText, targetRole }),
                  });
                  setResumeResult(res.result);
                })
              }
              className="w-full py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Analyze Resume
            </button>
          </div>
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            {!resumeResult ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                Submit a resume to receive an explainable readiness assessment, strengths, missing keywords, and rewrite suggestions.
              </p>
            ) : (
              <>
                <div className="pb-4 border-b border-slate-100">
                  <p className="text-xs font-semibold text-blue-800">Executive Summary</p>
                  <p className="text-sm text-slate-800 mt-1 leading-relaxed">{resumeResult.summary}</p>
                  <p className="text-xs text-slate-600 mt-2">{resumeResult.overallReadiness}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                  <div>
                    <h4 className="font-semibold text-emerald-800 mb-1.5">Evidence-Backed Strengths</h4>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      {resumeResult.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-amber-800 mb-1.5">Areas to Strengthen</h4>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      {resumeResult.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                  </div>
                </div>
                <div className="text-xs">
                  <h4 className="font-semibold text-slate-900 mb-1.5">Recommended Improvements</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    {resumeResult.improvementSuggestions.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div className="pt-3 border-t border-slate-100 text-xs">
                  <p className="font-semibold text-slate-900">Missing Keywords</p>
                  <p className="text-slate-600 mt-1">{resumeResult.missingKeywords.join(' · ')}</p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 2. Candidate-Job Matching */}
      {tab === 'match' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Candidate Profile / Resume</label>
              <textarea rows={5} value={candidateText} onChange={(e) => setCandidateText(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Description</label>
              <textarea rows={5} value={jobText} onChange={(e) => setJobText(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <button
              disabled={loading}
              onClick={() =>
                runAction(async () => {
                  const res = await apiRequest<{ result: CandidateMatch }>('/api/ai/match-candidate', {
                    method: 'POST',
                    body: JSON.stringify({ candidateText, jobText }),
                  });
                  setMatchResult(res.result);
                })
              }
              className="w-full py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Run Fit &amp; Skill Gap Analysis
            </button>
          </div>
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            {!matchResult ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                Compare any candidate against a job requirement to inspect matched skills, missing gaps, and screening questions.
              </p>
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-semibold text-blue-800">{matchResult.matchLevel}</p>
                    <p className="text-sm text-slate-800 mt-1 leading-relaxed">{matchResult.executiveExplanation}</p>
                  </div>
                  <span className="text-2xl font-bold text-slate-900 font-display tabular-nums shrink-0">
                    {matchResult.fitScorePercent}%
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <h4 className="font-semibold text-emerald-800 mb-1">Matched Skills</h4>
                    <p className="text-slate-700 leading-relaxed">{matchResult.matchedSkills.join(' · ')}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-red-800 mb-1">Skill Gaps</h4>
                    <p className="text-slate-700 leading-relaxed">{matchResult.missingSkills.join(' · ') || 'None identified'}</p>
                  </div>
                </div>
                <div className="text-xs">
                  <h4 className="font-semibold text-slate-900 mb-1.5">Skill Gap Recommendations</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    {matchResult.skillGapRecommendations.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
                <div className="text-xs pt-3 border-t border-slate-100">
                  <h4 className="font-semibold text-slate-900 mb-1.5">Suggested Screening Questions</h4>
                  <ul className="list-decimal pl-4 space-y-1 text-slate-700">
                    {matchResult.screeningQuestions.map((q, i) => <li key={i}>{q}</li>)}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. Job Description Generator */}
      {tab === 'jd' && canGenerateJd && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <input value={jdForm.title} onChange={(e) => setJdForm({ ...jdForm, title: e.target.value })} placeholder="Role title" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={jdForm.companyName} onChange={(e) => setJdForm({ ...jdForm, companyName: e.target.value })} placeholder="Company name" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <div className="grid grid-cols-2 gap-3">
              <input value={jdForm.experienceLevel} onChange={(e) => setJdForm({ ...jdForm, experienceLevel: e.target.value })} placeholder="Experience" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <select value={jdForm.workMode} onChange={(e) => setJdForm({ ...jdForm, workMode: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
            <input value={jdForm.skills} onChange={(e) => setJdForm({ ...jdForm, skills: e.target.value })} placeholder="Core skills" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <textarea rows={3} value={jdForm.notes} onChange={(e) => setJdForm({ ...jdForm, notes: e.target.value })} placeholder="Team context..." className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <button
              disabled={loading}
              onClick={() =>
                runAction(async () => {
                  const res = await apiRequest<{ result: GeneratedJD }>('/api/ai/generate-jd', {
                    method: 'POST',
                    body: JSON.stringify(jdForm),
                  });
                  setJdResult(res.result);
                })
              }
              className="w-full py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Job Description
            </button>
          </div>
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            {!jdResult ? (
              <p className="text-sm text-slate-500 py-10 text-center">Generate a structured, inclusive enterprise job description ready to publish.</p>
            ) : (
              <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
                <h3 className="text-lg font-semibold text-slate-900 font-display">{jdResult.title}</h3>
                <p>{jdResult.summary}</p>
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">Responsibilities</h4>
                  <ul className="list-disc pl-4 space-y-1">{jdResult.responsibilities.map((r, i) => <li key={i}>{r}</li>)}</ul>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">Qualifications</h4>
                  <ul className="list-disc pl-4 space-y-1">{jdResult.qualifications.map((q, i) => <li key={i}>{q}</li>)}</ul>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">Interview Process</h4>
                  <p>{jdResult.interviewProcessOverview}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Interview Questions */}
      {tab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <input value={iqForm.jobTitle} onChange={(e) => setIqForm({ ...iqForm, jobTitle: e.target.value })} placeholder="Job Title" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input value={iqForm.skills} onChange={(e) => setIqForm({ ...iqForm, skills: e.target.value })} placeholder="Skills" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <select value={iqForm.experienceLevel} onChange={(e) => setIqForm({ ...iqForm, experienceLevel: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              <option value="Entry">Entry Level</option>
              <option value="Mid-Level">Mid-Level</option>
              <option value="Senior">Senior</option>
              <option value="Staff / Principal">Staff / Principal</option>
            </select>
            <button
              disabled={loading}
              onClick={() =>
                runAction(async () => {
                  const res = await apiRequest<{ result: InterviewPack }>('/api/ai/interview-questions', {
                    method: 'POST',
                    body: JSON.stringify(iqForm),
                  });
                  setIqResult(res.result);
                })
              }
              className="w-full py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Questions
            </button>
          </div>
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            {!iqResult ? (
              <p className="text-sm text-slate-500 py-10 text-center">Create structured screening, technical, system design, and behavioral questions with evaluation rubrics.</p>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-semibold text-blue-800">{iqResult.roleFocus}</p>
                {iqResult.questions.map((q, i) => (
                  <div key={i} className="border border-slate-200 rounded-lg p-4 text-xs space-y-1.5">
                    <p className="text-slate-500 font-medium">{q.round}</p>
                    <p className="text-sm font-semibold text-slate-900">{q.question}</p>
                    <p className="text-slate-600"><span className="font-semibold text-slate-800">Strong answer signals:</span> {q.whatGoodLooksLike}</p>
                    <p className="text-slate-500"><span className="font-semibold">Follow-up:</span> {q.followUp}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Interview Prep Coach */}
      {tab === 'coach' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-3xl">
          <textarea
            rows={3}
            value={coachQuestion}
            onChange={(e) => setCoachQuestion(e.target.value)}
            placeholder="Ask an interview preparation or career positioning question..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button
            disabled={loading}
            onClick={() =>
              runAction(async () => {
                const res = await apiRequest<{ result: { answer: string; actionItems: string[] } }>('/api/ai/coach', {
                  method: 'POST',
                  body: JSON.stringify({ question: coachQuestion, context: `Role: ${user.role}` }),
                });
                setCoachReply(res.result);
              })
            }
            className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Get Guidance
          </button>
          {coachReply && (
            <div className="pt-4 border-t border-slate-100 space-y-3 text-sm text-slate-700 leading-relaxed">
              <p>{coachReply.answer}</p>
              <ul className="list-disc pl-5 text-xs space-y-1">
                {coachReply.actionItems.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
