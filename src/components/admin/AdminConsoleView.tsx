import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  AuditLog,
  Company,
  CompanyVerification,
  Complaint,
  CustomUser,
  Job,
  JobStatus,
  PlatformSettings,
  ROLE_LABELS,
  VerificationStatus,
} from '../../types/models';
import { ConfirmDialog, formatDateTime, formatShortDate, SectionHeader, StatusIndicator } from '../ui/Primitives';

type AdminTab = 'users' | 'verifications' | 'jobs' | 'complaints' | 'audit' | 'settings';

interface AdminPayload {
  users: Array<CustomUser & { companyName: string }>;
  companies: Array<Company & { openJobs: number }>;
  verifications: Array<CompanyVerification & { company: Company | null }>;
  jobs: Array<Job & { company: Company | null; category: { name: string } | null }>;
  complaints: Array<Complaint & { reporter: CustomUser }>;
  auditLogs: AuditLog[];
  settings: PlatformSettings;
}

export function AdminConsoleView({
  initialTab = 'users',
  onToast,
}: {
  initialTab?: AdminTab;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [data, setData] = useState<AdminPayload | null>(null);
  const [settingsForm, setSettingsForm] = useState<PlatformSettings | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<AdminPayload>('/api/admin/overview');
      setData(res);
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

  if (!data) return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Platform Administration"
        description="Manage accounts, company verification approvals, job moderation, complaints, audit logs, and governance settings."
      />

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            ['users', `Users (${data.users.length})`],
            ['verifications', `Verifications (${data.verifications.filter((v) => v.status === 'PENDING').length})`],
            ['jobs', `Job Moderation (${data.jobs.filter((j) => j.status === 'PENDING_REVIEW').length})`],
            ['complaints', `Complaints (${data.complaints.filter((c) => c.status !== 'Resolved').length})`],
            ['audit', 'Audit Logs'],
            ['settings', 'Settings'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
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
