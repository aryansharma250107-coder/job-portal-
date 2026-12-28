import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import {
  APPLICATION_STATUS_LABELS,
  ApplicationStatus,
  ConsultantAppointment,
  CustomUser,
  ROLE_LABELS,
  UserRole,
} from '../../types/models';
import { MonthlyTrendsChart, PipelineStagesChart } from '../charts/AnalyticsCharts';
import { applicationStatusTone, formatDateTime, SectionHeader, SkeletonCard, StatTile, StatusIndicator } from '../ui/Primitives';

interface AnalyticsSummary {
  kpis: {
    totalUsers: number;
    totalCompanies: number;
    activeVacancies: number;
    totalApplications: number;
    hiringSuccessRate: number;
    interviewsScheduled: number;
    assessmentsCompleted: number;
    pendingVerifications: number;
  };
  stageCounts: Record<string, number>;
  trends: {
    labels: string[];
    monthlyApplications: number[];
    monthlyRegistrations: number[];
  };
}

export function RoleDashboardOverview({
  user,
  onNavigate,
}: {
  user: CustomUser;
  onNavigate: (view: string) => void;
}) {
  const { t } = useI18n();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [completionPct, setCompletionPct] = useState(0);
  const [myApps, setMyApps] = useState<Array<{ id: string; status: ApplicationStatus; job: { title: string } | null; company: { name: string } | null }>>([]);
  const [interviews, setInterviews] = useState<Array<{ id: string; round: string; scheduledAt: string; job: { title: string } | null }>>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [badges, setBadges] = useState<Array<{ id: string; title: string; desc: string; earned: boolean }>>([]);
  const [appointments, setAppointments] = useState<Array<ConsultantAppointment & { candidate: CustomUser }>>([]);

  const loadData = useCallback(async () => {
    try {
      if (user.role === UserRole.JOB_SEEKER) {
        const [prof, apps, ints, sav, badgeRes] = await Promise.all([
          apiRequest<{ completionPercent: number }>('/api/profile/me'),
          apiRequest<{ applications: typeof myApps }>('/api/applications'),
          apiRequest<{ interviews: typeof interviews }>('/api/interviews'),
          apiRequest<{ savedJobs: unknown[] }>('/api/saved-jobs'),
          apiRequest<{ badges: typeof badges }>('/api/profile/badges'),
        ]);
        setCompletionPct(prof.completionPercent);
        setMyApps(apps.applications);
        setInterviews(ints.interviews);
        setSavedCount(sav.savedJobs.length);
        setBadges(badgeRes.badges);
      } else if (user.role === UserRole.CAREER_CONSULTANT) {
        const data = await apiRequest<{ appointments: typeof appointments }>('/api/appointments');
        setAppointments(data.appointments);
      } else {
        const [an, ints] = await Promise.all([
          apiRequest<AnalyticsSummary>('/api/analytics/summary'),
          apiRequest<{ interviews: typeof interviews }>('/api/interviews'),
        ]);
        setAnalytics(an);
        setInterviews(ints.interviews);
      }
    } catch {
      // Non-fatal dashboard widget loading
    }
  }, [user.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 1. JOB SEEKER DASHBOARD
  if (user.role === UserRole.JOB_SEEKER) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#101B3D] via-[#1B2F6E] to-[#4169E1] text-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg shadow-[#101B3D]/15">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold text-[#22D3EE] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Job Seeker Workspace
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight">
              {t('dash.welcome')}, {user.firstName}
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              Track active applications, review upcoming interviews, polish your PDF resume, and check AI role fit scores.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onNavigate('jobs')}
              className="px-5 py-2.5 text-sm font-bold text-[#101B3D] bg-white rounded-xl hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              Find Jobs
            </button>
            <button
              onClick={() => onNavigate('ai-studio')}
              className="px-4 py-2.5 text-sm font-semibold text-white border border-white/30 rounded-xl hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              AI Studio
            </button>
          </div>
        </div>

        {/* Profile completion progress strip */}
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#101B3D] dark:text-white">{t('dash.profileProgress')}</span>
              <span className="font-mono font-bold text-[#4169E1] dark:text-[#22D3EE] tabular-nums">{completionPct}%</span>
            </div>
            <div className="h-2.5 bg-slate-100 dark:bg-[#1B2B52] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4169E1] via-[#6366F1] to-[#22D3EE] transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(4, completionPct))}%` }}
              />
            </div>
          </div>
          <button
            onClick={() => onNavigate('profile')}
            className="text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] hover:underline whitespace-nowrap shrink-0"
          >
            Complete profile →
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile label="Profile Completion" value={`${completionPct}%`} sublabel="Target 100% visibility" icon={<CheckCircle2 className="w-5 h-5" />} accent="emerald" />
          <StatTile label="Applied Jobs" value={myApps.length} sublabel="Active hiring stages" icon={<Briefcase className="w-5 h-5" />} accent="blue" />
          <StatTile label="Saved Vacancies" value={savedCount} sublabel="Bookmarked roles" icon={<Bookmark className="w-5 h-5" />} accent="indigo" />
          <StatTile label="Upcoming Interviews" value={interviews.length} sublabel="Check links & prep" icon={<Calendar className="w-5 h-5" />} accent="cyan" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display">Recent Applications</h3>
              <button onClick={() => onNavigate('applications')} className="text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] hover:underline inline-flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-[#203159]">
              {myApps.slice(0, 5).map((a) => (
                <div key={a.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#101B3D] dark:text-white truncate">{a.job?.title}</p>
                    <p className="text-[#64748B] dark:text-slate-400 truncate mt-0.5">{a.company?.name}</p>
                  </div>
                  <StatusIndicator tone={applicationStatusTone(a.status)} label={APPLICATION_STATUS_LABELS[a.status]} />
                </div>
              ))}
              {myApps.length === 0 && (
                <p className="text-xs text-[#64748B] dark:text-slate-400 py-8 text-center">
                  No applications yet. Visit Find Jobs to discover matching opportunities.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display">Quick Workspace Actions</h3>
            <div className="space-y-2.5">
              {[
                { id: 'resume-builder', icon: <FileText className="w-4 h-4" />, label: 'Update Resume & Download PDF', sub: 'Sync experience & templates' },
                { id: 'assessments', icon: <ClipboardCheck className="w-4 h-4" />, label: 'Take Skill Assessments', sub: 'Timed MCQs with explanations' },
                { id: 'ai-studio', icon: <Sparkles className="w-4 h-4" />, label: 'AI Resume Analyzer & Coach', sub: 'Scoring, gaps & mock Q&A' },
                { id: 'guidance', icon: <Calendar className="w-4 h-4" />, label: 'Book Career Consultation', sub: '1-on-1 roadmap review' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className="sh-card-hover w-full text-left px-4 py-3 rounded-xl border border-slate-200 dark:border-[#203159] hover:border-[#4169E1] transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#4169E1]/10 text-[#4169E1] dark:text-[#22D3EE] flex items-center justify-center shrink-0">
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#101B3D] dark:text-white truncate">{item.label}</p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">{item.sub}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Career Achievement Badges */}
        {badges.length > 0 && (
          <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#4169E1] dark:text-[#22D3EE]" />
                <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display">{t('dash.badges')}</h3>
              </div>
              <span className="text-xs font-mono font-semibold text-[#64748B] dark:text-slate-400 tabular-nums">
                {badges.filter((b) => b.earned).length} / {badges.length} earned
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                    b.earned
                      ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                      : 'border-slate-200 bg-slate-50/60 dark:border-[#203159] dark:bg-[#0E1830] opacity-70'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      b.earned
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 dark:bg-[#1B2B52] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {b.earned ? <CheckCircle2 className="w-4 h-4" /> : <Award className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#101B3D] dark:text-white truncate">{b.title}</p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 leading-snug">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. CAREER CONSULTANT DASHBOARD
  if (user.role === UserRole.CAREER_CONSULTANT) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Career Consultant Workspace"
          description="Manage candidate appointments, career roadmaps, feedback notes, and published career resources."
          action={
            <button onClick={() => onNavigate('guidance')} className="px-4 py-2 text-xs font-semibold text-white sh-btn-gradient rounded-lg">
              Open Consultations &amp; Articles
            </button>
          }
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile label="Total Appointments" value={appointments.length} icon={<Calendar className="w-5 h-5" />} accent="blue" />
          <StatTile label="Confirmed Sessions" value={appointments.filter((a) => a.status === 'Confirmed').length} icon={<CheckCircle2 className="w-5 h-5" />} accent="emerald" />
          <StatTile label="Pending Requests" value={appointments.filter((a) => a.status === 'Requested').length} icon={<Briefcase className="w-5 h-5" />} accent="amber" />
          <StatTile label="Completed Plans" value={appointments.filter((a) => a.status === 'Completed').length} icon={<TrendingUp className="w-5 h-5" />} accent="indigo" />
        </div>
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display mb-4">Upcoming Candidate Sessions</h3>
          <div className="divide-y divide-slate-100 dark:divide-[#203159]">
            {appointments.map((apt) => (
              <div key={apt.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-[#101B3D] dark:text-white">{apt.topic}</p>
                  <p className="text-[#64748B] dark:text-slate-400 tabular-nums mt-0.5">
                    {apt.candidate.firstName} {apt.candidate.lastName} · {formatDateTime(apt.scheduledAt)}
                  </p>
                </div>
                <StatusIndicator tone={apt.status === 'Confirmed' ? 'success' : 'warning'} label={apt.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 3. SUPER ADMIN / COMPANY / HR MANAGER / RECRUITER DASHBOARDS
  if (!analytics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <SkeletonCard rows={5} />
          <SkeletonCard rows={5} />
        </div>
      </div>
    );
  }

  const titleByRole: Record<string, string> = {
    [UserRole.SUPER_ADMIN]: 'Platform Executive Overview',
    [UserRole.COMPANY_ADMIN]: 'Company Hiring Overview',
    [UserRole.HR_MANAGER]: 'HR Recruitment Pipeline Overview',
    [UserRole.RECRUITER]: 'Recruiter Screening Workbench',
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={titleByRole[user.role] || `${ROLE_LABELS[user.role]} Dashboard`}
        description={
          user.role === UserRole.SUPER_ADMIN
            ? 'Global monitoring across users, verified employers, job moderation queues, revenue, and system analytics.'
            : 'Real-time visibility into active vacancies, 7-stage candidate pipelines, assessments, and scheduled interviews.'
        }
        action={
          <div className="flex items-center gap-2">
            {user.role === UserRole.SUPER_ADMIN ? (
              <button onClick={() => onNavigate('admin-console')} className="px-4 py-2 text-xs font-semibold text-white sh-btn-gradient rounded-lg">
                Open Admin Console
              </button>
            ) : (
              <button onClick={() => onNavigate('pipeline')} className="px-4 py-2 text-xs font-semibold text-white sh-btn-gradient rounded-lg">
                Open ATS Pipeline
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {user.role === UserRole.SUPER_ADMIN ? (
          <>
            <StatTile label="Total Platform Users" value={analytics.kpis.totalUsers} icon={<Users className="w-5 h-5" />} accent="blue" />
            <StatTile label="Registered Companies" value={analytics.kpis.totalCompanies} sublabel={`${analytics.kpis.pendingVerifications} awaiting approval`} icon={<Building2 className="w-5 h-5" />} accent="indigo" />
            <StatTile label="Active Vacancies" value={analytics.kpis.activeVacancies} icon={<Briefcase className="w-5 h-5" />} accent="cyan" />
            <StatTile label="Total Applications" value={analytics.kpis.totalApplications} sublabel={`${analytics.kpis.hiringSuccessRate}% hire conversion`} icon={<TrendingUp className="w-5 h-5" />} accent="emerald" />
          </>
        ) : (
          <>
            <StatTile label="Open Vacancies" value={analytics.kpis.activeVacancies} icon={<Briefcase className="w-5 h-5" />} accent="blue" />
            <StatTile label="Pipeline Applications" value={analytics.kpis.totalApplications} icon={<Users className="w-5 h-5" />} accent="indigo" />
            <StatTile label="Interviews Scheduled" value={analytics.kpis.interviewsScheduled} icon={<Calendar className="w-5 h-5" />} accent="cyan" />
            <StatTile label="Hiring Success Rate" value={`${analytics.kpis.hiringSuccessRate}%`} sublabel="Selected / Total" icon={<TrendingUp className="w-5 h-5" />} accent="emerald" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display mb-4">Application &amp; Registration Trends</h3>
          <MonthlyTrendsChart
            labels={analytics.trends.labels}
            applications={analytics.trends.monthlyApplications}
            registrations={analytics.trends.monthlyRegistrations}
          />
        </div>
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display mb-4">Candidates by Pipeline Stage</h3>
          <PipelineStagesChart stageCounts={analytics.stageCounts} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display">Upcoming Interviews</h3>
            <button onClick={() => onNavigate('interviews')} className="text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] hover:underline">
              View schedule
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#203159]">
            {interviews.slice(0, 4).map((i) => (
              <div key={i.id} className="py-3 flex items-center justify-between text-xs gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-[#101B3D] dark:text-white truncate">{i.job?.title}</p>
                  <p className="text-[#64748B] dark:text-slate-400">{i.round} Round</p>
                </div>
                <span className="text-[#64748B] dark:text-slate-300 tabular-nums whitespace-nowrap">{formatDateTime(i.scheduledAt)}</span>
              </div>
            ))}
            {interviews.length === 0 && <p className="text-xs text-[#64748B] dark:text-slate-400 py-6 text-center">No interviews currently scheduled.</p>}
          </div>
        </div>
        <div className="lg:col-span-5 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 space-y-2.5">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display mb-2">Role Shortcuts</h3>
          {(user.role === UserRole.SUPER_ADMIN
            ? [
                ['admin-verifications', 'Review Company Approvals'],
                ['admin-jobs', 'Moderate Flagged Vacancies'],
                ['reports', 'Export Analytics Report'],
                ['architecture', 'Inspect Django / MySQL Backend'],
              ]
            : [
                ['manage-jobs', 'Create or Edit Vacancies'],
                ['pipeline', 'Review & Compare Candidates'],
                ['ai-studio', 'AI Candidate Ranking & JD Draft'],
                ['reports', 'View Hiring Conversion Reports'],
              ]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className="sh-card-hover w-full text-left px-4 py-3 text-xs font-semibold text-[#101B3D] dark:text-white border border-slate-200 dark:border-[#203159] rounded-xl hover:border-[#4169E1] flex items-center justify-between transition-all"
            >
              <span>{label}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#4169E1] dark:text-[#22D3EE]" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
