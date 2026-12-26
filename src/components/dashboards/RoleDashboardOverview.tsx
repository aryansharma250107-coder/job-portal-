import { useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  APPLICATION_STATUS_LABELS,
  ApplicationStatus,
  ConsultantAppointment,
  CustomUser,
  ROLE_LABELS,
  UserRole,
} from '../../types/models';
import { MonthlyTrendsChart, PipelineStagesChart } from '../charts/AnalyticsCharts';
import { applicationStatusTone, formatDateTime, SectionHeader, StatTile, StatusIndicator } from '../ui/Primitives';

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
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [completionPct, setCompletionPct] = useState(0);
  const [myApps, setMyApps] = useState<Array<{ id: string; status: ApplicationStatus; job: { title: string } | null; company: { name: string } | null }>>([]);
  const [interviews, setInterviews] = useState<Array<{ id: string; round: string; scheduledAt: string; job: { title: string } | null }>>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [appointments, setAppointments] = useState<Array<ConsultantAppointment & { candidate: CustomUser }>>([]);

  const loadData = useCallback(async () => {
    try {
      if (user.role === UserRole.JOB_SEEKER) {
        const [prof, apps, ints, sav] = await Promise.all([
          apiRequest<{ completionPercent: number }>('/api/profile/me'),
          apiRequest<{ applications: typeof myApps }>('/api/applications'),
          apiRequest<{ interviews: typeof interviews }>('/api/interviews'),
          apiRequest<{ savedJobs: unknown[] }>('/api/saved-jobs'),
        ]);
        setCompletionPct(prof.completionPercent);
        setMyApps(apps.applications);
        setInterviews(ints.interviews);
        setSavedCount(sav.savedJobs.length);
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
        <SectionHeader
          title={`Welcome back, ${user.firstName}`}
          description="Track active applications, upcoming interviews, resume readiness, and tailored role matches."
          action={
            <button
              onClick={() => onNavigate('jobs')}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900"
            >
              Browse Open Roles
            </button>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile label="Profile Completion" value={`${completionPct}%`} sublabel="Target 100% for top visibility" />
          <StatTile label="Applied Jobs" value={myApps.length} sublabel="Tracked across hiring stages" />
          <StatTile label="Saved Vacancies" value={savedCount} sublabel="Bookmarked for later review" />
          <StatTile label="Upcoming Interviews" value={interviews.length} sublabel="Check meeting links & prep" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900 font-display">Recent Applications</h3>
              <button onClick={() => onNavigate('applications')} className="text-xs font-medium text-blue-800 hover:underline inline-flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {myApps.slice(0, 5).map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{a.job?.title}</p>
                    <p className="text-slate-500">{a.company?.name}</p>
                  </div>
                  <StatusIndicator tone={applicationStatusTone(a.status)} label={APPLICATION_STATUS_LABELS[a.status]} />
                </div>
              ))}
              {myApps.length === 0 && <p className="text-xs text-slate-500 py-6">No applications yet. Visit Job Search to apply.</p>}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 font-display">Quick Workspace Actions</h3>
            <div className="space-y-2">
              {[
                ['resume-builder', 'Update Resume & Download PDF', 'Sync experience and switch templates'],
                ['assessments', 'Take Technical / SQL Assessment', 'Timed MCQs with instant explanations'],
                ['ai-studio', 'Run AI Resume Analysis', 'Gemini-powered feedback & skill gaps'],
                ['guidance', 'Book Career Consultation', '1-on-1 mock interview or roadmap'],
              ].map(([id, label, sub]) => (
                <button
                  key={id}
                  onClick={() => onNavigate(id)}
                  className="w-full text-left px-4 py-3 rounded-lg border border-slate-200 hover:border-blue-700 hover:bg-blue-50/30 transition-colors flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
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
            <button onClick={() => onNavigate('guidance')} className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">
              Open Consultations &amp; Articles
            </button>
          }
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile label="Total Appointments" value={appointments.length} />
          <StatTile label="Confirmed Sessions" value={appointments.filter((a) => a.status === 'Confirmed').length} />
          <StatTile label="Pending Requests" value={appointments.filter((a) => a.status === 'Requested').length} />
          <StatTile label="Completed Plans" value={appointments.filter((a) => a.status === 'Completed').length} />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 font-display mb-4">Upcoming Candidate Sessions</h3>
          <div className="divide-y divide-slate-100">
            {appointments.map((apt) => (
              <div key={apt.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{apt.topic}</p>
                  <p className="text-slate-500 tabular-nums">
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

  // 3. SUPER ADMIN / COMPANY ADMIN / HR MANAGER / RECRUITER DASHBOARDS
  if (!analytics) return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;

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
            ? 'Global monitoring across users, verified employers, job moderation queues, and system analytics.'
            : 'Real-time visibility into your organization’s active vacancies, candidate stages, and scheduled interviews.'
        }
        action={
          <div className="flex items-center gap-2">
            {user.role === UserRole.SUPER_ADMIN ? (
              <button onClick={() => onNavigate('admin-console')} className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">
                Open Admin Console
              </button>
            ) : (
              <button onClick={() => onNavigate('pipeline')} className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">
                Open ATS Pipeline
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {user.role === UserRole.SUPER_ADMIN ? (
          <>
            <StatTile label="Total Platform Users" value={analytics.kpis.totalUsers} />
            <StatTile label="Registered Companies" value={analytics.kpis.totalCompanies} sublabel={`${analytics.kpis.pendingVerifications} awaiting approval`} />
            <StatTile label="Active Vacancies" value={analytics.kpis.activeVacancies} />
            <StatTile label="Total Applications" value={analytics.kpis.totalApplications} sublabel={`${analytics.kpis.hiringSuccessRate}% hire conversion`} />
          </>
        ) : (
          <>
            <StatTile label="Open Vacancies" value={analytics.kpis.activeVacancies} />
            <StatTile label="Pipeline Applications" value={analytics.kpis.totalApplications} />
            <StatTile label="Interviews Scheduled" value={analytics.kpis.interviewsScheduled} />
            <StatTile label="Hiring Success Rate" value={`${analytics.kpis.hiringSuccessRate}%`} sublabel="Selected / Total" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 font-display mb-4">Application &amp; Registration Trends</h3>
          <MonthlyTrendsChart
            labels={analytics.trends.labels}
            applications={analytics.trends.monthlyApplications}
            registrations={analytics.trends.monthlyRegistrations}
          />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 font-display mb-4">Candidates by Stage</h3>
          <PipelineStagesChart stageCounts={analytics.stageCounts} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900 font-display">Upcoming Interviews</h3>
            <button onClick={() => onNavigate('interviews')} className="text-xs font-medium text-blue-800 hover:underline">
              View schedule
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {interviews.slice(0, 4).map((i) => (
              <div key={i.id} className="py-3 flex items-center justify-between text-xs gap-4">
                <div>
                  <p className="font-semibold text-slate-900">{i.job?.title}</p>
                  <p className="text-slate-500">{i.round} Round</p>
                </div>
                <span className="text-slate-600 tabular-nums whitespace-nowrap">{formatDateTime(i.scheduledAt)}</span>
              </div>
            ))}
            {interviews.length === 0 && <p className="text-xs text-slate-500 py-4">No interviews currently scheduled.</p>}
          </div>
        </div>
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900 font-display mb-2">Role Shortcuts</h3>
          {(user.role === UserRole.SUPER_ADMIN
            ? [
                ['admin-verifications', 'Review Company Approvals'],
                ['admin-jobs', 'Moderate Flagged Vacancies'],
                ['reports', 'Export Analytics Report'],
                ['architecture', 'Inspect Django / MySQL Spec'],
              ]
            : [
                ['manage-jobs', 'Create or Edit Vacancies'],
                ['pipeline', 'Review & Shortlist Candidates'],
                ['ai-studio', 'Draft JD or Match Candidate with AI'],
                ['reports', 'View Hiring Conversion Reports'],
              ]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-800 border border-slate-200 rounded-lg hover:border-blue-700 hover:bg-blue-50/30 flex items-center justify-between"
            >
              <span>{label}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
