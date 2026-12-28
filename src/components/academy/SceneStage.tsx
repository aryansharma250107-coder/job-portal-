import React from 'react';
import {
  Award,
  BarChart3,
  BookmarkCheck,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  FileSearch,
  FileText,
  Lock,
  Map,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { SceneVisualType } from '../../data/videoTypes';

function MiniWindow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="w-full h-full rounded-xl bg-white/95 dark:bg-[#0D162C]/95 text-[#101B3D] dark:text-slate-100 border border-white/25 shadow-2xl overflow-hidden flex flex-col">
      <div className="h-6 px-3 bg-slate-100 dark:bg-[#131F3D] border-b border-slate-200 dark:border-[#203159] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-400" />
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
        </div>
        <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate">{title}</span>
        <span className="w-6" />
      </div>
      <div className="flex-1 p-3 overflow-hidden flex flex-col justify-center">{children}</div>
    </div>
  );
}

export function SceneStageVisual({
  visual,
  accentFrom,
  accentTo,
  compact = false,
}: {
  visual: SceneVisualType;
  accentFrom: string;
  accentTo: string;
  compact?: boolean;
}) {
  const renderBody = () => {
    switch (visual) {
      case 'brand-hero':
        return (
          <MiniWindow title="hiresmart.ai/workspace">
            <div className="grid grid-cols-12 gap-2 items-center h-full">
              <div className="col-span-7 space-y-1.5">
                <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#4169E1]">
                  <Sparkles className="w-2.5 h-2.5" /> HireSmart AI
                </span>
                <p className={`${compact ? 'text-[11px]' : 'text-sm sm:text-base'} font-bold leading-tight font-display`}>
                  Smart Career &amp; Recruitment
                </p>
                <div className="flex gap-1.5 pt-1">
                  <span className="px-2 py-0.5 rounded bg-[#4169E1] text-white text-[8px] font-semibold">Search Jobs</span>
                  <span className="px-2 py-0.5 rounded border border-slate-300 text-[8px] font-semibold">AI Studio</span>
                </div>
              </div>
              <div className="col-span-5 grid grid-cols-1 gap-1.5">
                <div className="p-1.5 rounded-lg bg-[#4169E1]/10 border border-[#4169E1]/20 text-[8px] font-semibold text-[#4169E1]">8 AI Career Tools</div>
                <div className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[8px] font-semibold text-emerald-700">Verified Employers</div>
                <div className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-[8px] font-semibold text-indigo-700">EN · हिंदी · ગુજરાતી</div>
              </div>
            </div>
          </MiniWindow>
        );
      case 'auth-login':
        return (
          <MiniWindow title="hiresmart.ai/auth">
            <div className="max-w-[210px] mx-auto w-full space-y-1.5">
              <div className="flex items-center gap-1 text-[9px] font-bold">
                <Lock className="w-3 h-3 text-[#4169E1]" /> Secure JWT Sign In
              </div>
              <div className="h-5 rounded bg-slate-100 dark:bg-[#162447] border border-slate-200 dark:border-[#203159] px-2 flex items-center text-[8px] text-slate-400">alex@example.com</div>
              <div className="h-5 rounded bg-slate-100 dark:bg-[#162447] border border-slate-200 dark:border-[#203159] px-2 flex items-center text-[8px] text-slate-400">••••••••••</div>
              <div className="h-5 rounded bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white text-[8px] font-bold flex items-center justify-center">Sign In to Workspace</div>
            </div>
          </MiniWindow>
        );
      case 'profile-builder':
        return (
          <MiniWindow title="hiresmart.ai/profile">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[9px]">
                <span className="font-bold">Profile Completion</span>
                <span className="font-mono font-bold text-[#4169E1]">88%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-[#4169E1] to-[#22D3EE]" />
              </div>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {['Python', 'Django', 'React', 'MySQL'].map((s) => (
                  <span key={s} className="px-1.5 py-0.5 rounded bg-blue-50 text-[#4169E1] text-[8px] font-semibold">{s}</span>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-[8px] text-emerald-700 font-semibold">
                <Award className="w-3 h-3" /> Skill Builder Badge Earned
              </div>
            </div>
          </MiniWindow>
        );
      case 'resume-upload':
        return (
          <MiniWindow title="hiresmart.ai/resume">
            <div className="grid grid-cols-12 gap-2 items-stretch">
              <div className="col-span-5 rounded-lg border border-dashed border-[#4169E1] bg-blue-50/60 p-2 flex flex-col items-center justify-center text-center gap-1">
                <FileText className="w-4 h-4 text-[#4169E1]" />
                <span className="text-[8px] font-semibold text-[#101B3D]">PDF / DOCX</span>
              </div>
              <div className="col-span-7 space-y-1.5">
                <div className="h-2.5 w-3/4 rounded bg-slate-800/80 dark:bg-white/80" />
                <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-600" />
                <div className="h-1.5 w-5/6 rounded bg-slate-200 dark:bg-slate-600" />
                <div className="h-1.5 w-2/3 rounded bg-slate-200 dark:bg-slate-600" />
                <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[7px] font-semibold">Primary Resume</span>
              </div>
            </div>
          </MiniWindow>
        );
      case 'job-search':
        return (
          <MiniWindow title="hiresmart.ai/jobs">
            <div className="space-y-1.5">
              <div className="h-5 rounded-lg border border-slate-300 px-2 flex items-center gap-1.5 text-[8px] text-slate-400">
                <Search className="w-2.5 h-2.5 text-[#4169E1]" /> Search title, skill, remote...
              </div>
              <div className="flex gap-1 text-[7px]">
                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#4169E1] font-semibold">Internships</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">Fresher</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">Remote</span>
              </div>
              <div className="p-1.5 rounded-lg border border-slate-200 flex items-center justify-between text-[8px]">
                <span className="font-bold truncate">Full-Stack Engineer</span>
                <span className="font-mono text-[#4169E1] font-bold">92%</span>
              </div>
            </div>
          </MiniWindow>
        );
      case 'job-apply':
        return (
          <MiniWindow title="hiresmart.ai/apply">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[9px] font-bold">
                <Briefcase className="w-3 h-3 text-[#4169E1]" /> Quick Application
              </div>
              <div className="p-1.5 rounded bg-slate-50 border border-slate-200 text-[8px]">Resume: Primary Software Engineer</div>
              <div className="h-7 rounded bg-slate-50 border border-slate-200 p-1.5 text-[7px] text-slate-400">Tailored cover letter attached...</div>
              <div className="h-5 rounded bg-[#4169E1] text-white text-[8px] font-bold flex items-center justify-center">Submit Application</div>
            </div>
          </MiniWindow>
        );
      case 'timeline-tracker':
        return (
          <MiniWindow title="hiresmart.ai/applications">
            <div className="space-y-2">
              <p className="text-[9px] font-bold">7-Stage Application Timeline</p>
              <div className="flex items-center justify-between gap-1">
                {['Applied', 'Review', 'Shortlist', 'Assess', 'Interview', 'Offer'].map((st, i) => (
                  <div key={st} className="flex-1 text-center">
                    <div className={`w-3.5 h-3.5 mx-auto rounded-full flex items-center justify-center ${i <= 3 ? 'bg-[#4169E1] text-white' : 'bg-slate-200 text-slate-400'}`}>
                      <CheckCircle2 className="w-2.5 h-2.5" />
                    </div>
                    <p className="text-[6px] mt-0.5 truncate text-slate-600">{st}</p>
                  </div>
                ))}
              </div>
            </div>
          </MiniWindow>
        );
      case 'saved-bookmarks':
        return (
          <MiniWindow title="hiresmart.ai/saved">
            <div className="space-y-1.5">
              {['Frontend React Developer · Remote', 'Backend Django Engineer · Hybrid'].map((item) => (
                <div key={item} className="p-1.5 rounded-lg border border-slate-200 flex items-center justify-between gap-2 text-[8px]">
                  <span className="font-semibold truncate">{item}</span>
                  <BookmarkCheck className="w-3 h-3 text-[#4169E1] shrink-0" />
                </div>
              ))}
              <div className="text-[7px] font-semibold text-emerald-700">● Job alert active for “Django”</div>
            </div>
          </MiniWindow>
        );
      case 'ai-resume-score':
        return (
          <MiniWindow title="ai-studio/resume-analyzer">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#4169E1]">
                  <FileSearch className="w-3 h-3" /> Resume Score
                </span>
                <span className="text-base font-bold font-display text-[#4169E1] tabular-nums">86/100</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full w-[86%] rounded-full bg-gradient-to-r from-[#4169E1] via-[#6366F1] to-[#22D3EE]" />
              </div>
              <div className="flex justify-between text-[7px] text-slate-500">
                <span className="text-emerald-700 font-semibold">✓ Strong impact verbs</span>
                <span className="text-amber-700 font-semibold">+ Add Docker, AWS</span>
              </div>
            </div>
          </MiniWindow>
        );
      case 'ai-mock-interview':
        return (
          <MiniWindow title="ai-studio/mock-interview">
            <div className="space-y-1.5">
              <div className="p-1.5 rounded-lg bg-slate-100 text-[8px] font-semibold">Q: How do B-Tree indexes speed up queries?</div>
              <div className="p-1.5 rounded-lg bg-[#4169E1]/10 text-[7px] text-[#4169E1]">STAR answer submitted → Evaluating...</div>
              <div className="flex items-center justify-between text-[8px] font-bold text-emerald-700">
                <span>Performance Score</span>
                <span className="font-mono">88 / 100</span>
              </div>
            </div>
          </MiniWindow>
        );
      case 'ai-skill-gap':
        return (
          <MiniWindow title="ai-studio/skill-gap">
            <div className="space-y-1.5 text-[8px]">
              <div className="flex justify-between font-bold">
                <span>Role Fit</span>
                <span className="text-[#4169E1] font-mono">74%</span>
              </div>
              <div className="flex flex-wrap gap-1">
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">✓ Python</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">✓ Django</span>
                <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold">− Kubernetes</span>
              </div>
              <div className="p-1 rounded bg-indigo-50 text-indigo-700 text-[7px] font-semibold">Recommended: Docker &amp; K8s Essentials (4 wks)</div>
            </div>
          </MiniWindow>
        );
      case 'ai-roadmap':
        return (
          <MiniWindow title="ai-studio/career-roadmap">
            <div className="space-y-1.5 pl-3 border-l-2 border-[#4169E1]/40 text-[8px]">
              {['Phase 1 · Foundations', 'Phase 2 · Full-Stack APIs', 'Phase 3 · Cloud & AI'].map((p, i) => (
                <div key={p} className="relative flex items-center justify-between">
                  <span className="absolute -left-[17px] w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#4169E1] to-[#22D3EE]" />
                  <span className="font-semibold">{p}</span>
                  <span className="font-mono text-[7px] text-[#4169E1]">{(i + 1) * 4}w</span>
                </div>
              ))}
            </div>
          </MiniWindow>
        );
      case 'ai-match':
        return (
          <MiniWindow title="ai-studio/job-match">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[9px] font-bold">
                <span>Compatibility Match</span>
                <span className="text-[#4169E1] font-mono">94%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-[#4169E1] to-[#10B981]" />
              </div>
              <p className="text-[7px] text-slate-600">Explains matched &amp; missing skills transparently.</p>
            </div>
          </MiniWindow>
        );
      case 'ai-cover-letter':
        return (
          <MiniWindow title="ai-studio/cover-letter">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[8px] font-bold">
                <span>Tone: Professional</span>
                <span className="px-1.5 py-0.5 rounded bg-[#101B3D] text-white text-[7px]">Download .txt</span>
              </div>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded bg-slate-200" />
                <div className="h-1.5 w-11/12 rounded bg-slate-200" />
                <div className="h-1.5 w-4/5 rounded bg-slate-200" />
                <div className="h-1.5 w-full rounded bg-slate-200" />
              </div>
            </div>
          </MiniWindow>
        );
      case 'ai-salary':
        return (
          <MiniWindow title="ai-studio/salary-predictor">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="p-1.5 rounded-lg bg-slate-100">
                <p className="text-[6px] text-slate-500">Low</p>
                <p className="text-[9px] font-bold font-mono">₹6.5L</p>
              </div>
              <div className="p-1.5 rounded-lg bg-gradient-to-br from-[#4169E1] to-[#6366F1] text-white">
                <p className="text-[6px] opacity-80">Median</p>
                <p className="text-[9px] font-bold font-mono">₹9.2L</p>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-100">
                <p className="text-[6px] text-slate-500">High</p>
                <p className="text-[9px] font-bold font-mono">₹12.8L</p>
              </div>
            </div>
          </MiniWindow>
        );
      case 'ai-chatbot':
        return (
          <MiniWindow title="ai-studio/assistant">
            <div className="space-y-1.5 text-[7px]">
              <div className="flex items-center gap-1 font-bold text-[#4169E1] text-[8px]">
                <Bot className="w-3 h-3" /> Career Assistant
              </div>
              <div className="ml-auto w-3/4 p-1.5 rounded-xl bg-[#4169E1] text-white">How do I prep for my first internship?</div>
              <div className="w-5/6 p-1.5 rounded-xl bg-slate-100 text-slate-700">Focus on 2 shipped projects, core fundamentals &amp; STAR stories.</div>
            </div>
          </MiniWindow>
        );
      case 'company-profile':
        return (
          <MiniWindow title="hiresmart.ai/company">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#101B3D] text-white flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-[10px] font-bold truncate">Northstar Cloud Systems</p>
                <p className="text-[8px] text-emerald-700 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-2.5 h-2.5" /> Verified Employer
                </p>
              </div>
            </div>
          </MiniWindow>
        );
      case 'job-post':
        return (
          <MiniWindow title="hiresmart.ai/manage-jobs">
            <div className="space-y-1.5 text-[8px]">
              <div className="flex items-center justify-between font-bold">
                <span>New Vacancy</span>
                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[7px]">Draft with AI</span>
              </div>
              <div className="h-4 rounded bg-slate-100 px-2 flex items-center text-slate-600">Senior Backend Engineer</div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="h-4 rounded bg-slate-100 px-2 flex items-center text-slate-500">Hybrid</div>
                <div className="h-4 rounded bg-emerald-600 text-white font-bold flex items-center justify-center">Publish</div>
              </div>
            </div>
          </MiniWindow>
        );
      case 'ats-pipeline':
        return (
          <MiniWindow title="hiresmart.ai/pipeline">
            <div className="grid grid-cols-3 gap-1.5 text-[7px]">
              {[
                { col: 'Review', count: 4 },
                { col: 'Shortlisted', count: 3 },
                { col: 'Interview', count: 2 },
              ].map((c) => (
                <div key={c.col} className="rounded-lg bg-slate-50 border border-slate-200 p-1.5 space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{c.col}</span>
                    <span className="text-[#4169E1]">{c.count}</span>
                  </div>
                  <div className="h-3 rounded bg-white border border-slate-200" />
                  <div className="h-3 rounded bg-white border border-slate-200" />
                </div>
              ))}
            </div>
          </MiniWindow>
        );
      case 'interview-schedule':
        return (
          <MiniWindow title="hiresmart.ai/interviews">
            <div className="space-y-1.5 text-[8px]">
              <div className="flex items-center gap-1.5 font-bold">
                <Calendar className="w-3 h-3 text-[#4169E1]" /> Technical Round · Thu 10:30 AM
              </div>
              <div className="p-1.5 rounded bg-blue-50 text-[#4169E1] font-semibold">Meeting link synced to candidate</div>
            </div>
          </MiniWindow>
        );
      case 'analytics-chart':
        return (
          <MiniWindow title="hiresmart.ai/analytics">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[8px] font-bold">
                <span className="inline-flex items-center gap-1"><BarChart3 className="w-3 h-3 text-[#4169E1]" /> Monthly Trends</span>
                <span className="text-emerald-700">CSV Ready</span>
              </div>
              <div className="h-12 flex items-end gap-1.5 px-1">
                {[38, 56, 48, 72, 65, 88].map((h, i) => (
                  <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-[#4169E1] to-[#22D3EE]" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          </MiniWindow>
        );
      case 'admin-dashboard':
        return (
          <MiniWindow title="hiresmart.ai/admin">
            <div className="grid grid-cols-2 gap-1.5 text-[8px]">
              <div className="p-1.5 rounded bg-blue-50 font-bold text-[#4169E1]">Users · Active</div>
              <div className="p-1.5 rounded bg-amber-50 font-bold text-amber-700">Verify Queue</div>
              <div className="p-1.5 rounded bg-rose-50 font-bold text-rose-700">Risk Scanner</div>
              <div className="p-1.5 rounded bg-emerald-50 font-bold text-emerald-700">MRR Analytics</div>
            </div>
          </MiniWindow>
        );
      case 'admin-users':
        return (
          <MiniWindow title="hiresmart.ai/admin/users">
            <div className="space-y-1 text-[8px]">
              <div className="flex items-center gap-1 font-bold"><Users className="w-3 h-3 text-[#4169E1]" /> Account Governance</div>
              {['Job Seeker · Active', 'Employer Admin · Active'].map((row) => (
                <div key={row} className="p-1 rounded bg-slate-50 border border-slate-200 flex justify-between">
                  <span>{row}</span>
                  <span className="text-emerald-700 font-semibold">Audit OK</span>
                </div>
              ))}
            </div>
          </MiniWindow>
        );
      case 'admin-verify':
        return (
          <MiniWindow title="hiresmart.ai/admin/verifications">
            <div className="space-y-1.5 text-[8px]">
              <div className="flex items-center gap-1 font-bold text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" /> Registration Verified
              </div>
              <div className="flex gap-1.5">
                <span className="flex-1 py-0.5 rounded bg-emerald-600 text-white text-center font-bold">Approve</span>
                <span className="flex-1 py-0.5 rounded border border-rose-300 text-rose-700 text-center font-bold">Reject</span>
              </div>
            </div>
          </MiniWindow>
        );
      case 'fake-job-scan':
        return (
          <MiniWindow title="hiresmart.ai/admin/risk-scan">
            <div className="space-y-1.5 text-[8px]">
              <div className="flex items-center justify-between font-bold text-rose-700">
                <span className="inline-flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> Risk Scanner</span>
                <span className="font-mono">82/100 High</span>
              </div>
              <div className="p-1 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[7px]">Flag: Upfront fee keyword detected</div>
            </div>
          </MiniWindow>
        );
      case 'career-lesson':
      default:
        return (
          <MiniWindow title="hiresmart.ai/academy">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[9px] font-bold text-[#4169E1]">
                <TrendingUp className="w-3 h-3" /> Career Playbook Lesson
              </div>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded bg-slate-200" />
                <div className="h-1.5 w-4/5 rounded bg-slate-200" />
                <div className="h-1.5 w-2/3 rounded bg-slate-200" />
              </div>
              <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[7px] font-semibold">Actionable Framework</span>
            </div>
          </MiniWindow>
        );
    }
  };

  return (
    <div
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${accentFrom} 0%, ${accentTo} 100%)`,
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.18),transparent_55%)] pointer-events-none" />
      <div className={`relative z-10 w-full h-full ${compact ? 'p-3' : 'p-4 sm:p-6 max-w-xl max-h-[260px]'}`}>
        {renderBody()}
      </div>
    </div>
  );
}
