import React, { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Columns3, List } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  APPLICATION_STATUS_LABELS,
  ApplicationStatus,
  ApplicationStatusHistory,
  Company,
  CustomUser,
  Job,
  PIPELINE_STAGES,
  Resume,
  Skill,
  UserProfile,
  UserRole,
} from '../../types/models';
import {
  applicationStatusTone,
  ConfirmDialog,
  EmptyState,
  formatDateTime,
  formatShortDate,
  Modal,
  SectionHeader,
  StatusIndicator,
} from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

export interface EnrichedApplication {
  id: string;
  jobId: string;
  applicantId: string;
  coverLetter: string;
  status: ApplicationStatus;
  score: number;
  recruiterNotes: string;
  appliedAt: string;
  updatedAt: string;
  job: Job | null;
  company: Company | null;
  applicant: CustomUser | null;
  applicantProfile: UserProfile | null;
  applicantSkills: Skill[];
  resume: Resume | null;
  history: ApplicationStatusHistory[];
}

export function PipelineView({
  user,
  onToast,
}: {
  user: CustomUser;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const isSeeker = user.role === UserRole.JOB_SEEKER;
  const [apps, setApps] = useState<EnrichedApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>(isSeeker ? 'table' : 'kanban');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStage, setBulkStage] = useState<ApplicationStatus>(ApplicationStatus.SHORTLISTED);
  const [activeApp, setActiveApp] = useState<EnrichedApplication | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<EnrichedApplication | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  // Recruiter editing state
  const [editStatus, setEditStatus] = useState<ApplicationStatus>(ApplicationStatus.APPLIED);
  const [editScore, setEditScore] = useState(0);
  const [editNotes, setEditNotes] = useState('');
  const [stageNote, setStageNote] = useState('');

  // Schedule Interview modal
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [intRound, setIntRound] = useState<'Screening' | 'Technical' | 'System Design' | 'HR Round' | 'Final Executive'>('Technical');
  const [intDate, setIntDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 86400000);
    return d.toISOString().slice(0, 16);
  });
  const [intDuration, setIntDuration] = useState('60');
  const [intLink, setIntLink] = useState('https://meet.jobconnect.io/interview-panel');
  const [intNotes, setIntNotes] = useState('');

  const loadApps = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ applications: EnrichedApplication[] }>('/api/applications');
      setApps(data.applications);
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  const openInspector = (app: EnrichedApplication) => {
    setActiveApp(app);
    setEditStatus(app.status);
    setEditScore(app.score);
    setEditNotes(app.recruiterNotes || '');
    setStageNote('');
  };

  const handleSaveRecruiterUpdate = async () => {
    if (!activeApp) return;
    try {
      const res = await apiRequest<{ application: EnrichedApplication }>(
        `/api/applications/${activeApp.id}/stage`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: editStatus,
            score: editScore,
            recruiterNotes: editNotes,
            note: stageNote,
          }),
        }
      );
      setActiveApp(res.application);
      setStageNote('');
      onToast('success', 'Candidate record updated.');
      loadApps();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleBulkMove = async () => {
    if (!selectedIds.length) return;
    try {
      const res = await apiRequest<{ updated: number }>('/api/applications/bulk-stage', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, status: bulkStage }),
      });
      onToast('success', `Updated ${res.updated} candidates to ${APPLICATION_STATUS_LABELS[bulkStage]}.`);
      setSelectedIds([]);
      loadApps();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    try {
      await apiRequest(`/api/applications/${withdrawTarget.id}/withdraw`, { method: 'POST' });
      onToast('success', 'Application withdrawn.');
      setWithdrawTarget(null);
      setActiveApp(null);
      loadApps();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApp) return;
    try {
      await apiRequest('/api/interviews', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: activeApp.id,
          round: intRound,
          scheduledAt: new Date(intDate).toISOString(),
          durationMinutes: Number(intDuration),
          meetingLink: intLink,
          locationType: 'Online',
          notes: intNotes,
        }),
      });
      onToast('success', `${intRound} interview scheduled and candidate notified.`);
      setScheduleOpen(false);
      setActiveApp(null);
      loadApps();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isSeeker ? 'My Applications' : 'Applicant Tracking Pipeline'}
        description={
          isSeeker
            ? 'Monitor every submitted role across the hiring lifecycle and withdraw if needed.'
            : 'Move candidates across stages, record rubric scores and notes, or schedule interviews.'
        }
        action={
          !isSeeker && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#162447] rounded-xl">
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-all ${
                  viewMode === 'kanban'
                    ? 'bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white shadow-sm'
                    : 'text-[#64748B] dark:text-slate-300'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" /> Board
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-all ${
                  viewMode === 'table'
                    ? 'bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white shadow-sm'
                    : 'text-[#64748B] dark:text-slate-300'
                }`}
              >
                <List className="w-3.5 h-3.5" /> Table
              </button>
            </div>
          )
        }
      />
      <FeatureVideoBanner videoId={isSeeker ? 'cand-track' : 'rec-manage-apps'} user={user} />

      {!isSeeker && selectedIds.length > 0 && viewMode === 'table' && (
        <div className="bg-slate-900 text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium tabular-nums">
            {selectedIds.length} candidate{selectedIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length >= 2 && selectedIds.length <= 3 && (
              <button
                onClick={() => setCompareOpen(true)}
                className="px-3.5 py-1.5 text-xs font-medium bg-white text-slate-900 hover:bg-slate-100 rounded-lg"
              >
                Compare Side-by-Side ({selectedIds.length})
              </button>
            )}
            <select
              value={bulkStage}
              onChange={(e) => setBulkStage(e.target.value as ApplicationStatus)}
              className="px-3 py-1.5 text-xs rounded-lg bg-slate-800 border border-slate-700 text-white"
            >
              {PIPELINE_STAGES.map((st) => (
                <option key={st} value={st}>
                  Move to {APPLICATION_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
            <button
              onClick={handleBulkMove}
              className="px-3.5 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Apply Bulk Update
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : apps.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description={
            isSeeker
              ? 'Visit the Job Board to apply for matching roles using your saved resume.'
              : 'Applications for your company’s active vacancies will appear here automatically.'
          }
        />
      ) : viewMode === 'kanban' && !isSeeker ? (
        <div className="overflow-x-auto jc-scroll pb-3">
          <div className="grid grid-cols-7 gap-3.5 min-w-[1380px]">
            {PIPELINE_STAGES.map((stage) => {
              const items = apps.filter((a) => a.status === stage);
              return (
                <div key={stage} className="bg-slate-100/70 border border-slate-200 rounded-xl p-3 flex flex-col gap-3 min-h-[380px]">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-semibold text-slate-800">
                      {APPLICATION_STATUS_LABELS[stage]}
                    </h3>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">{items.length}</span>
                  </div>
                  <div className="space-y-2.5 flex-1">
                    {items.map((app) => (
                      <button
                        key={app.id}
                        onClick={() => openInspector(app)}
                        className="w-full text-left bg-white border border-slate-200 rounded-lg p-3 hover:border-blue-700 transition-colors"
                      >
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {app.applicant ? `${app.applicant.firstName} ${app.applicant.lastName}` : 'Candidate'}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{app.job?.title}</p>
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="tabular-nums">{formatShortDate(app.appliedAt)}</span>
                          <span className="font-mono font-medium text-slate-800 tabular-nums">
                            {app.score > 0 ? `${app.score}/100` : 'Unscored'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
          <table className="w-full text-sm text-left min-w-[720px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              <tr>
                {!isSeeker && <th className="px-4 py-3 w-10"></th>}
                <th className="px-5 py-3">{isSeeker ? 'Role & Employer' : 'Candidate'}</th>
                {!isSeeker && <th className="px-4 py-3">Applied Role</th>}
                <th className="px-4 py-3">Applied Date</th>
                {!isSeeker && <th className="px-4 py-3 text-right">Rubric Score</th>}
                <th className="px-4 py-3">Stage</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apps.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/70">
                  {!isSeeker && (
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(app.id)}
                        onChange={() => toggleSelect(app.id)}
                        className="rounded border-slate-300"
                      />
                    </td>
                  )}
                  <td className="px-5 py-3.5">
                    {isSeeker ? (
                      <>
                        <p className="font-semibold text-slate-900">{app.job?.title}</p>
                        <p className="text-xs text-slate-500">
                          {app.company?.name} · {app.job?.location}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-slate-900">
                          {app.applicant ? `${app.applicant.firstName} ${app.applicant.lastName}` : 'Candidate'}
                        </p>
                        <p className="text-xs text-slate-500">{app.applicant?.email}</p>
                      </>
                    )}
                  </td>
                  {!isSeeker && (
                    <td className="px-4 py-3.5 text-xs text-slate-700">{app.job?.title}</td>
                  )}
                  <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                    {formatShortDate(app.appliedAt)}
                  </td>
                  {!isSeeker && (
                    <td className="px-4 py-3.5 text-right text-xs font-mono tabular-nums text-slate-800">
                      {app.score > 0 ? `${app.score} / 100` : '—'}
                    </td>
                  )}
                  <td className="px-4 py-3.5">
                    <StatusIndicator
                      tone={applicationStatusTone(app.status)}
                      label={APPLICATION_STATUS_LABELS[app.status]}
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => openInspector(app)}
                      className="text-xs font-medium text-blue-800 hover:underline whitespace-nowrap"
                    >
                      {isSeeker ? 'View Timeline' : 'Review'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Candidate / Application Inspector Modal */}
      <Modal
        open={Boolean(activeApp)}
        onClose={() => setActiveApp(null)}
        title={
          isSeeker
            ? activeApp?.job?.title || 'Application Details'
            : `${activeApp?.applicant?.firstName || ''} ${activeApp?.applicant?.lastName || ''}`
        }
        subtitle={
          activeApp
            ? `${activeApp.company?.name || ''} · Applied ${formatShortDate(activeApp.appliedAt)}`
            : ''
        }
        size="xl"
      >
        {activeApp && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-1.5">Cover Letter</h4>
                <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5 leading-relaxed">
                  {activeApp.coverLetter}
                </p>
              </div>

              {activeApp.applicantSkills?.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 mb-1.5">Candidate Skills</h4>
                  <p className="text-xs text-slate-700">
                    {activeApp.applicantSkills.map((s) => `${s.name} (${s.proficiency})`).join(' · ')}
                  </p>
                </div>
              )}

              {activeApp.resume && (
                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="text-xs font-semibold text-slate-900">
                    Attached Resume: {activeApp.resume.title}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {activeApp.resume.summary}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    Core stack: {activeApp.resume.skills.join(', ')}
                  </p>
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-2">Pipeline History</h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {activeApp.history.map((h) => (
                    <div key={h.id} className="px-3.5 py-2.5 flex items-start justify-between gap-4 text-xs">
                      <div>
                        <span className="font-semibold text-slate-900">
                          {APPLICATION_STATUS_LABELS[h.toStatus]}
                        </span>
                        <p className="text-slate-500 mt-0.5">{h.note}</p>
                      </div>
                      <span className="text-slate-400 tabular-nums shrink-0">
                        {formatDateTime(h.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-5 space-y-4">
              {!isSeeker ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Pipeline Stage
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as ApplicationStatus)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {PIPELINE_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {APPLICATION_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                      <span>Manual Rubric Score</span>
                      <span className="font-mono tabular-nums">{editScore} / 100</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={editScore}
                      onChange={(e) => setEditScore(Number(e.target.value))}
                      className="w-full accent-blue-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Stage Change Note (visible in history)
                    </label>
                    <input
                      value={stageNote}
                      onChange={(e) => setStageNote(e.target.value)}
                      placeholder="e.g. Passed initial technical screen"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Internal Recruiter Notes (private)
                    </label>
                    <textarea
                      rows={4}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <button
                    onClick={handleSaveRecruiterUpdate}
                    className="w-full py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 transition-colors"
                  >
                    Save Decision
                  </button>
                  <button
                    onClick={() => setScheduleOpen(true)}
                    className="w-full py-2 text-xs font-medium text-blue-800 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center justify-center gap-1.5"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" /> Schedule Interview Round
                  </button>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-medium text-slate-500">Current Stage</p>
                  <StatusIndicator
                    tone={applicationStatusTone(activeApp.status)}
                    label={APPLICATION_STATUS_LABELS[activeApp.status]}
                  />
                  {activeApp.status !== ApplicationStatus.WITHDRAWN &&
                    activeApp.status !== ApplicationStatus.SELECTED && (
                      <button
                        onClick={() => setWithdrawTarget(activeApp)}
                        className="mt-4 w-full py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        Withdraw Application
                      </button>
                    )}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Schedule Interview Modal */}
      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule Interview Round"
        subtitle={activeApp?.applicant ? `Candidate: ${activeApp.applicant.firstName} ${activeApp.applicant.lastName}` : ''}
      >
        <form onSubmit={handleScheduleInterview} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Round</label>
              <select
                value={intRound}
                onChange={(e) => setIntRound(e.target.value as typeof intRound)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Screening">Screening</option>
                <option value="Technical">Technical</option>
                <option value="System Design">System Design</option>
                <option value="HR Round">HR Round</option>
                <option value="Final Executive">Final Executive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Duration (minutes)</label>
              <input type="number" min={15} max={240} required value={intDuration} onChange={(e) => setIntDuration(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Date &amp; Time</label>
            <input type="datetime-local" required value={intDate} onChange={(e) => setIntDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Meeting Link</label>
            <input type="url" required value={intLink} onChange={(e) => setIntLink(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Agenda / Notes</label>
            <textarea rows={3} value={intNotes} onChange={(e) => setIntNotes(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setScheduleOpen(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900">
              Confirm &amp; Notify Candidate
            </button>
          </div>
        </form>
      </Modal>

      {/* Side-by-Side Candidate Comparison Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Candidate Comparison"
        subtitle="Compare selected candidates side-by-side before making an HR stage decision."
        size="xl"
      >
        <div className={`grid grid-cols-1 gap-4 ${selectedIds.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {apps
            .filter((a) => selectedIds.includes(a.id))
            .slice(0, 3)
            .map((c) => (
              <div key={c.id} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/60">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {c.applicant ? `${c.applicant.firstName} ${c.applicant.lastName}` : 'Candidate'}
                  </p>
                  <p className="text-xs text-slate-500">{c.job?.title}</p>
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Rubric Score</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{c.score}/100</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Current Stage</span>
                  <StatusIndicator tone={applicationStatusTone(c.status)} label={APPLICATION_STATUS_LABELS[c.status]} />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Experience</span>
                  <span className="font-medium text-slate-800 tabular-nums">{c.applicantProfile?.experienceYears ?? 0} yrs</span>
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-slate-700 mb-1">Skills</p>
                  <p className="text-slate-600 leading-relaxed">
                    {c.applicantSkills?.length ? c.applicantSkills.map((s) => s.name).join(' · ') : 'No skills listed'}
                  </p>
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-slate-700 mb-1">Recruiter Notes</p>
                  <p className="text-slate-600 leading-relaxed">{c.recruiterNotes || 'No notes recorded yet.'}</p>
                </div>
              </div>
            ))}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw application?"
        message={`Are you sure you want to withdraw your application for ${withdrawTarget?.job?.title}?`}
        confirmLabel="Withdraw"
        destructive
        onConfirm={handleWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />
    </div>
  );
}
