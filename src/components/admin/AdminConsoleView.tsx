import React, { useCallback, useEffect, useState } from 'react';
import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { Plus, RefreshCw, Save, ShieldAlert, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  Announcement,
  AuditLog,
  Company,
  CompanyVerification,
  Complaint,
  CustomUser,
  IndustryItem,
  Job,
  JobCategory,
  JobStatus,
  MasterSkill,
  PlatformSettings,
  ROLE_LABELS,
  Subscription,
  VerificationStatus,
} from '../../types/models';
import { ConfirmDialog, formatDateTime, formatShortDate, SectionHeader, StatTile, StatusIndicator } from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

const ADMIN_TAB_VIDEO_MAP: Record<AdminTab, string> = {
  users: 'adm-users',
  verifications: 'adm-verify',
  jobs: 'adm-fake-detect',
  taxonomy: 'adm-jobs',
  announcements: 'adm-dashboard',
  revenue: 'adm-reports',
  complaints: 'adm-fake-detect',
  audit: 'adm-reports',
  settings: 'adm-dashboard',
};

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

type AdminTab = 'users' | 'verifications' | 'jobs' | 'taxonomy' | 'announcements' | 'revenue' | 'complaints' | 'audit' | 'settings';

interface AdminPayload {
  users: Array<CustomUser & { companyName: string }>;
  companies: Array<Company & { openJobs: number }>;
  verifications: Array<CompanyVerification & { company: Company | null }>;
  jobs: Array<Job & { company: Company | null; category: { name: string } | null }>;
  complaints: Array<Complaint & { reporter: CustomUser }>;
  auditLogs: AuditLog[];
  settings: PlatformSettings;
}

interface TaxonomyPayload {
  categories: JobCategory[];
  industries: IndustryItem[];
  masterSkills: MasterSkill[];
  announcements: Announcement[];
}

interface SubscriptionsPayload {
  subscriptions: Array<Subscription & { companyName: string }>;
  summary: {
    mrr: number;
    arr: number;
    activeCount: number;
    trialCount: number;
    pastDueCount: number;
    byPlan: { Starter: number; Growth: number; Enterprise: number };
  };
}

interface SuspiciousJobItem {
  jobId: string;
  title: string;
  companyName: string;
  status: JobStatus;
  riskScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  flags: string[];
  recommendation: string;
}

export function AdminConsoleView({
  user = null,
  initialTab = 'users',
  onToast,
}: {
  user?: CustomUser | null;
  initialTab?: AdminTab;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [data, setData] = useState<AdminPayload | null>(null);
  const [taxonomy, setTaxonomy] = useState<TaxonomyPayload | null>(null);
  const [subs, setSubs] = useState<SubscriptionsPayload | null>(null);
  const [riskReports, setRiskReports] = useState<SuspiciousJobItem[]>([]);
  const [settingsForm, setSettingsForm] = useState<PlatformSettings | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  // Taxonomy inputs
  const [catName, setCatName] = useState('');
  const [indName, setIndName] = useState('');
  const [skillName, setSkillName] = useState('');
  const [skillCat, setSkillCat] = useState('Backend');

  // Announcement inputs
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annAudience, setAnnAudience] = useState<'ALL' | 'JOB_SEEKER' | 'EMPLOYERS'>('ALL');

  const load = useCallback(async () => {
    try {
      const [res, taxRes, subRes, riskRes] = await Promise.all([
        apiRequest<AdminPayload>('/api/admin/overview'),
        apiRequest<TaxonomyPayload>('/api/admin/taxonomy'),
        apiRequest<SubscriptionsPayload>('/api/admin/subscriptions'),
        apiRequest<{ reports: SuspiciousJobItem[] }>('/api/admin/suspicious-jobs'),
      ]);
      setData(res);
      setTaxonomy(taxRes);
      setSubs(subRes);
      setRiskReports(riskRes.reports || []);
      setSettingsForm(res.settings);
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  }, [onToast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const toggleUserStatus = async (userId: string, isActive: boolean) => {
    try {
      await apiRequest(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      });
      onToast('success', isActive ? 'Account reactivated.' : 'Account suspended.');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const reviewVerification = async (id: string, status: VerificationStatus) => {
    try {
      await apiRequest(`/api/admin/verifications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          reviewNotes: status === VerificationStatus.VERIFIED ? 'Approved via Admin Console.' : 'Documents require clarification.',
        }),
      });
      onToast('success', `Company verification marked ${status}.`);
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const moderateJob = async (id: string, status: JobStatus) => {
    try {
      await apiRequest(`/api/admin/jobs/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onToast('success', `Job listing updated to ${status.replace('_', ' ')}.`);
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const updateComplaint = async (id: string, status: Complaint['status']) => {
    try {
      await apiRequest(`/api/admin/complaints/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, resolutionNotes: `Marked ${status} by Super Admin.` }),
      });
      onToast('success', `Report status updated to ${status}.`);
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const saveSettings = async () => {
    if (!settingsForm) return;
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      onToast('success', 'Platform settings updated.');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleResetDemo = async () => {
    try {
      await apiRequest('/api/admin/reset-demo-data', { method: 'POST' });
      onToast('success', 'Sample relational database reset to initial state.');
      setResetOpen(false);
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/categories', { method: 'POST', body: JSON.stringify({ name: catName }) });
      setCatName('');
      onToast('success', 'Category added.');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const addIndustry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/industries', { method: 'POST', body: JSON.stringify({ name: indName }) });
      setIndName('');
      onToast('success', 'Industry added.');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const addSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/master-skills', { method: 'POST', body: JSON.stringify({ name: skillName, category: skillCat }) });
      setSkillName('');
      onToast('success', 'Skill added.');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const deleteTaxonomy = async (endpoint: string) => {
    try {
      await apiRequest(endpoint, { method: 'DELETE' });
      onToast('success', 'Item removed.');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const publishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({ title: annTitle, body: annBody, audience: annAudience }),
      });
      setAnnTitle('');
      setAnnBody('');
      onToast('success', 'Platform announcement published.');
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const toggleAnnouncement = async (a: Announcement) => {
    try {
      await apiRequest(`/api/admin/announcements/${a.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !a.isActive }),
      });
      load();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  if (!data) return <div className="h-64 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl sh-skeleton" />;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Platform Administration"
        description="Manage accounts, company verifications, job moderation, taxonomy, announcements, revenue analytics, complaints, and audit logs."
      />
      <FeatureVideoBanner videoId={ADMIN_TAB_VIDEO_MAP[tab]} user={user} />

      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-[#162447] rounded-xl w-fit">
        {(
          [
            ['users', `Users (${data.users.length})`],
            ['verifications', `Verifications (${data.verifications.filter((v) => v.status === 'PENDING').length})`],
            ['jobs', `Moderation (${data.jobs.filter((j) => j.status === 'PENDING_REVIEW').length})`],
            ['taxonomy', 'Taxonomy'],
            ['announcements', 'Announcements'],
            ['revenue', 'Revenue'],
            ['complaints', `Reports (${data.complaints.filter((c) => c.status !== 'Resolved').length})`],
            ['audit', 'Audit Logs'],
            ['settings', 'Settings'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
              tab === id
                ? 'bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white shadow-sm'
                : 'text-[#64748B] dark:text-slate-300 hover:text-[#101B3D] dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
          <table className="w-full text-sm text-left min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-slate-900">{u.firstName} {u.lastName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-800">{ROLE_LABELS[u.role]}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{u.companyName}</td>
                  <td className="px-4 py-3">
                    <StatusIndicator tone={u.isActive ? 'success' : 'danger'} label={u.isActive ? 'Active' : 'Suspended'} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">{formatShortDate(u.createdAt)}</td>
                  <td className="px-5 py-3 text-right">
                    {u.role !== 'SUPER_ADMIN' && (
                      <button
                        onClick={() => toggleUserStatus(u.id, !u.isActive)}
                        className={`text-xs font-medium hover:underline ${u.isActive ? 'text-red-700' : 'text-emerald-700'}`}
                      >
                        {u.isActive ? 'Suspend' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'verifications' && (
        <div className="space-y-3">
          {data.verifications.map((v) => (
            <div key={v.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{v.company?.name}</h3>
                <p className="text-xs text-slate-600 font-mono mt-0.5">{v.registrationNumber} · {v.taxDocumentName}</p>
                <p className="text-xs text-slate-500 mt-1">{v.notes}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <StatusIndicator
                  tone={v.status === 'VERIFIED' ? 'success' : v.status === 'REJECTED' ? 'danger' : 'warning'}
                  label={v.status}
                />
                {v.status === 'PENDING' && (
                  <>
                    <button onClick={() => reviewVerification(v.id, VerificationStatus.VERIFIED)} className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800">
                      Approve
                    </button>
                    <button onClick={() => reviewVerification(v.id, VerificationStatus.REJECTED)} className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50">
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'jobs' && (
        <div className="space-y-6">
          {/* Fake Job & Risk Detection Scanner */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#4169E1]" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 font-display">Fake Job &amp; Risk Detection</h3>
                  <p className="text-[11px] text-slate-500">
                    Rule-based heuristic scan checking upfront-fee keywords, off-platform contacts, unverified employers, compensation anomalies, and user reports.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                {riskReports.filter((r) => r.riskLevel === 'High').length} High · {riskReports.filter((r) => r.riskLevel === 'Medium').length} Medium
              </span>
            </div>
            <div className="overflow-x-auto jc-scroll">
              <table className="w-full text-xs text-left min-w-[760px]">
                <thead className="bg-slate-50 border-b border-slate-200 font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Vacancy</th>
                    <th className="px-4 py-3">Risk Score</th>
                    <th className="px-4 py-3">Level</th>
                    <th className="px-4 py-3">Flags</th>
                    <th className="px-4 py-3">Recommendation</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {riskReports.slice(0, 8).map((r) => (
                    <tr key={r.jobId}>
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900">{r.title}</p>
                        <p className="text-slate-500">{r.companyName}</p>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold tabular-nums text-slate-900">
                        {r.riskScore}/100
                      </td>
                      <td className="px-4 py-3">
                        <StatusIndicator
                          tone={r.riskLevel === 'High' ? 'danger' : r.riskLevel === 'Medium' ? 'warning' : 'success'}
                          label={r.riskLevel}
                        />
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs">
                        {r.flags.join(' · ')}
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-[220px]">
                        {r.recommendation}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {r.riskLevel !== 'Low' && r.status !== JobStatus.REJECTED && (
                          <button
                            onClick={() => moderateJob(r.jobId, JobStatus.REJECTED)}
                            className="text-xs font-medium text-red-700 hover:underline whitespace-nowrap"
                          >
                            Reject Listing
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
            <table className="w-full text-sm text-left min-w-[720px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Vacancy</th>
                  <th className="px-4 py-3">Employer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{j.title}</p>
                      <p className="text-xs text-slate-500">{j.category?.name} · {j.location}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{j.company?.name}</td>
                    <td className="px-4 py-3">
                      <StatusIndicator
                        tone={j.status === 'PUBLISHED' ? 'success' : j.status === 'PENDING_REVIEW' ? 'warning' : j.status === 'REJECTED' ? 'danger' : 'neutral'}
                        label={j.status.replace('_', ' ')}
                      />
                    </td>
                    <td className="px-5 py-3 text-right space-x-2">
                      {j.status !== JobStatus.PUBLISHED && (
                        <button onClick={() => moderateJob(j.id, JobStatus.PUBLISHED)} className="text-xs font-medium text-emerald-700 hover:underline">
                          Approve
                        </button>
                      )}
                      {j.status !== JobStatus.REJECTED && (
                        <button onClick={() => moderateJob(j.id, JobStatus.REJECTED)} className="text-xs font-medium text-red-700 hover:underline">
                          Reject
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'taxonomy' && taxonomy && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Categories */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 font-display">Job Categories ({taxonomy.categories.length})</h3>
            <form onSubmit={addCategory} className="flex gap-2">
              <input required minLength={2} value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="New category" className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
            </form>
            <div className="divide-y divide-slate-100 text-xs max-h-72 overflow-y-auto jc-scroll">
              {taxonomy.categories.map((c) => (
                <div key={c.id} className="py-2 flex items-center justify-between">
                  <span className="text-slate-800">{c.name}</span>
                  <button onClick={() => deleteTaxonomy(`/api/admin/categories/${c.id}`)} className="text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Industries */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 font-display">Industries ({taxonomy.industries.length})</h3>
            <form onSubmit={addIndustry} className="flex gap-2">
              <input required minLength={2} value={indName} onChange={(e) => setIndName(e.target.value)} placeholder="New industry" className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
            </form>
            <div className="divide-y divide-slate-100 text-xs max-h-72 overflow-y-auto jc-scroll">
              {taxonomy.industries.map((i) => (
                <div key={i.id} className="py-2 flex items-center justify-between">
                  <span className="text-slate-800">{i.name}</span>
                  <button onClick={() => deleteTaxonomy(`/api/admin/industries/${i.id}`)} className="text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Skills */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 font-display">Master Skills ({taxonomy.masterSkills.length})</h3>
            <form onSubmit={addSkill} className="flex gap-2">
              <input required value={skillName} onChange={(e) => setSkillName(e.target.value)} placeholder="Skill" className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg" />
              <input required value={skillCat} onChange={(e) => setSkillCat(e.target.value)} placeholder="Group" className="w-24 px-2 py-1.5 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg"><Plus className="w-3.5 h-3.5" /></button>
            </form>
            <div className="divide-y divide-slate-100 text-xs max-h-72 overflow-y-auto jc-scroll">
              {taxonomy.masterSkills.map((s) => (
                <div key={s.id} className="py-2 flex items-center justify-between">
                  <span className="text-slate-800">{s.name} <span className="text-slate-400">· {s.category}</span></span>
                  <button onClick={() => deleteTaxonomy(`/api/admin/master-skills/${s.id}`)} className="text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'announcements' && taxonomy && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={publishAnnouncement} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 font-display">Publish Announcement</h3>
            <input required minLength={3} value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Announcement title" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <select value={annAudience} onChange={(e) => setAnnAudience(e.target.value as typeof annAudience)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="ALL">Audience: All Users</option>
              <option value="JOB_SEEKER">Audience: Job Seekers</option>
              <option value="EMPLOYERS">Audience: Employers &amp; HR</option>
            </select>
            <textarea required minLength={8} rows={4} value={annBody} onChange={(e) => setAnnBody(e.target.value)} placeholder="Message shown in platform notice bar..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            <button type="submit" className="w-full py-2.5 font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">
              Publish Broadcast
            </button>
          </form>
          <div className="lg:col-span-7 space-y-3">
            {taxonomy.announcements.map((a) => (
              <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">{a.audience} · {formatShortDate(a.createdAt)}</p>
                  <h4 className="text-sm font-semibold text-slate-900 mt-0.5">{a.title}</h4>
                  <p className="text-xs text-slate-600 mt-1">{a.body}</p>
                </div>
                <button
                  onClick={() => toggleAnnouncement(a)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border shrink-0 ${
                    a.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-500'
                  }`}
                >
                  {a.isActive ? 'Active' : 'Archived'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'revenue' && subs && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile label="Active MRR" value={`$${subs.summary.mrr.toLocaleString()}`} sublabel={`${subs.summary.activeCount} active plans`} />
            <StatTile label="Annualized Run Rate" value={`$${subs.summary.arr.toLocaleString()}`} sublabel="Active recurring revenue" />
            <StatTile label="Trial Accounts" value={subs.summary.trialCount} sublabel="Converting employers" />
            <StatTile label="Past Due" value={subs.summary.pastDueCount} sublabel="Requires billing follow-up" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 font-display mb-4">Monthly Revenue by Tier (USD)</h3>
              <div className="h-56">
                <Bar
                  data={{
                    labels: ['Starter', 'Growth', 'Enterprise'],
                    datasets: [
                      {
                        label: 'MRR ($)',
                        data: [subs.summary.byPlan.Starter, subs.summary.byPlan.Growth, subs.summary.byPlan.Enterprise],
                        backgroundColor: ['#64748B', '#1D4ED8', '#0F172A'],
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }}
                />
              </div>
            </div>
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
              <table className="w-full text-xs text-left min-w-[520px]">
                <thead className="bg-slate-50 border-b border-slate-200 font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Company</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3 text-right">Monthly</th>
                    <th className="px-4 py-3">Renewal</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subs.subscriptions.map((s) => (
                    <tr key={s.id}>
                      <td className="px-5 py-3 font-semibold text-slate-900">{s.companyName}</td>
                      <td className="px-4 py-3 text-slate-700">{s.plan}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">${s.monthlyAmountUsd.toLocaleString()}</td>
                      <td className="px-4 py-3 tabular-nums text-slate-500">{formatShortDate(s.renewalDate)}</td>
                      <td className="px-5 py-3">
                        <StatusIndicator
                          tone={s.status === 'Active' ? 'success' : s.status === 'Trial' ? 'info' : 'danger'}
                          label={s.status}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="space-y-3">
          {data.complaints.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">{c.targetType} · Severity: {c.severity} · Reported by {c.reporter.email}</p>
                <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{c.subject}</h3>
                <p className="text-xs text-slate-600 mt-1">{c.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusIndicator tone={c.status === 'Resolved' ? 'success' : c.status === 'Dismissed' ? 'neutral' : 'warning'} label={c.status} />
                {c.status !== 'Resolved' && (
                  <button onClick={() => updateComplaint(c.id, 'Resolved')} className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg">
                    Mark Resolved
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
          <table className="w-full text-xs text-left min-w-[740px]">
            <thead className="bg-slate-50 border-b border-slate-200 font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-5 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-2.5 text-slate-500 tabular-nums whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{log.actorEmail}</td>
                  <td className="px-4 py-2.5 font-mono text-blue-800">{log.action}</td>
                  <td className="px-4 py-2.5 text-slate-600">{log.entityType}</td>
                  <td className="px-5 py-2.5 text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'settings' && settingsForm && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Platform Name</label>
              <input value={settingsForm.platformName} onChange={(e) => setSettingsForm({ ...settingsForm, platformName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Support Email</label>
              <input value={settingsForm.supportEmail} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Site-Wide Banner Notice (optional)</label>
            <input value={settingsForm.maintenanceNotice} onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceNotice: e.target.value })} placeholder="Leave empty for none" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <label className="flex items-center justify-between text-xs text-slate-700">
            <span>Require admin moderation before new employer vacancies go live</span>
            <input type="checkbox" checked={settingsForm.requireJobModeration} onChange={(e) => setSettingsForm({ ...settingsForm, requireJobModeration: e.target.checked })} className="w-4 h-4 accent-blue-800" />
          </label>
          <label className="flex items-center justify-between text-xs text-slate-700">
            <span>Allow public user registration</span>
            <input type="checkbox" checked={settingsForm.allowPublicRegistration} onChange={(e) => setSettingsForm({ ...settingsForm, allowPublicRegistration: e.target.checked })} className="w-4 h-4 accent-blue-800" />
          </label>
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setResetOpen(true)}
              className="px-4 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset Sample Data
            </button>
            <button
              onClick={saveSettings}
              className="px-5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Configuration
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetOpen}
        title="Reset sample database?"
        message="This restores all demo users, companies, jobs, applications, and logs to their initial seeded state."
        confirmLabel="Reset Database"
        destructive
        onConfirm={handleResetDemo}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
