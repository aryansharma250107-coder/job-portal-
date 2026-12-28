import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  Company,
  CustomUser,
  EmploymentType,
  Job,
  JobCategory,
  JobStatus,
  WorkMode,
} from '../../types/models';
import {
  ConfirmDialog,
  EmptyState,
  formatSalary,
  formatShortDate,
  Modal,
  SectionHeader,
  StatusIndicator,
} from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

interface ManagedJob extends Job {
  company: Company | null;
  category: JobCategory | null;
  applicationCount?: number;
}

export function ManageJobsView({
  user,
  onToast,
}: {
  user: CustomUser;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [jobs, setJobs] = useState<ManagedJob[]>([]);
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<ManagedJob | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedJob | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Form fields
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('cat_eng');
  const [location, setLocation] = useState('San Francisco, CA');
  const [workMode, setWorkMode] = useState<WorkMode>(WorkMode.HYBRID);
  const [employmentType, setEmploymentType] = useState<EmploymentType>(EmploymentType.FULL_TIME);
  const [salaryMin, setSalaryMin] = useState('120000');
  const [salaryMax, setSalaryMax] = useState('155000');
  const [experienceMin, setExperienceMin] = useState('3');
  const [experienceMax, setExperienceMax] = useState('6');
  const [openings, setOpenings] = useState('1');
  const [deadline, setDeadline] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('Python, Django, React, MySQL');
  const [responsibilitiesText, setResponsibilitiesText] = useState('');
  const [qualificationsText, setQualificationsText] = useState('');
  const [status, setStatus] = useState<JobStatus>(JobStatus.PUBLISHED);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ jobs: ManagedJob[]; categories: JobCategory[] }>(
        '/api/jobs?scope=manage&pageSize=50'
      );
      setJobs(data.jobs);
      setCategories(data.categories);
      if (data.categories.length && !categoryId) setCategoryId(data.categories[0].id);
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [categoryId, onToast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const openCreate = () => {
    setEditingJob(null);
    setTitle('');
    setLocation('San Francisco, CA');
    setWorkMode(WorkMode.HYBRID);
    setEmploymentType(EmploymentType.FULL_TIME);
    setSalaryMin('120000');
    setSalaryMax('155000');
    setExperienceMin('3');
    setExperienceMax('6');
    setOpenings('1');
    setDescription('');
    setSkillsText('Python, Django, React, MySQL');
    setResponsibilitiesText('');
    setQualificationsText('');
    setStatus(JobStatus.PUBLISHED);
    setModalOpen(true);
  };

  const openEdit = (job: ManagedJob) => {
    setEditingJob(job);
    setTitle(job.title);
    setCategoryId(job.categoryId);
    setLocation(job.location);
    setWorkMode(job.workMode);
    setEmploymentType(job.employmentType);
    setSalaryMin(String(job.salaryMin));
    setSalaryMax(String(job.salaryMax));
    setExperienceMin(String(job.experienceMin));
    setExperienceMax(String(job.experienceMax));
    setOpenings(String(job.openings));
    setDeadline(job.deadline.slice(0, 10));
    setDescription(job.description);
    setSkillsText(job.skills.join(', '));
    setResponsibilitiesText((job.responsibilities || []).join('\n'));
    setQualificationsText((job.qualifications || []).join('\n'));
    setStatus(job.status);
    setModalOpen(true);
  };

  const handleAiDraft = async () => {
    if (!title.trim() || !skillsText.trim()) {
      onToast('error', 'Enter a job title and core skills first.');
      return;
    }
    setAiLoading(true);
    try {
      const data = await apiRequest<{
        source: 'gemini_ai' | 'rule_based_fallback';
        isAiGenerated: boolean;
        notice?: string;
        result: {
          summary: string;
          responsibilities: string[];
          qualifications: string[];
          preferredSkills: string[];
        };
      }>('/api/ai/generate-jd', {
        method: 'POST',
        body: JSON.stringify({
          title,
          companyName: user.companyId ? 'Northstar Cloud Systems' : 'HireSmart AI Partner',
          experienceLevel: `${experienceMin}–${experienceMax} years`,
          workMode,
          skills: skillsText,
        }),
      });
      setDescription(data.result.summary);
      setResponsibilitiesText(data.result.responsibilities.join('\n'));
      setQualificationsText(data.result.qualifications.join('\n'));
      onToast(
        data.isAiGenerated ? 'success' : 'info',
        data.isAiGenerated
          ? 'Job description drafted with Gemini AI. Review before publishing.'
          : 'Rule-based fallback draft inserted (not AI-generated). Review before publishing.'
      );
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      categoryId,
      location,
      workMode,
      employmentType,
      salaryMin: Number(salaryMin),
      salaryMax: Number(salaryMax),
      experienceMin: Number(experienceMin),
      experienceMax: Number(experienceMax),
      openings: Number(openings),
      deadline: new Date(deadline).toISOString(),
      description,
      skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      responsibilities: responsibilitiesText.split('\n').map((s) => s.trim()).filter(Boolean),
      qualifications: qualificationsText.split('\n').map((s) => s.trim()).filter(Boolean),
      status,
    };
    try {
      if (editingJob) {
        await apiRequest(`/api/jobs/${editingJob.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('success', 'Vacancy updated successfully.');
      } else {
        const res = await apiRequest<{ moderationPending?: boolean }>('/api/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast(
          'success',
          res.moderationPending
            ? 'Vacancy submitted and queued for Super Admin moderation.'
            : 'Vacancy published live on HireSmart AI.'
        );
      }
      setModalOpen(false);
      loadJobs();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/jobs/${deleteTarget.id}`, { method: 'DELETE' });
      onToast('success', 'Vacancy deleted.');
      setDeleteTarget(null);
      loadJobs();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Manage Vacancies"
        description="Create, edit, pause, or publish job openings for your organization."
        action={
          <button
            onClick={openCreate}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Post Vacancy
          </button>
        }
      />
      <FeatureVideoBanner videoId="rec-post-job" user={user} />

      {loading ? (
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No vacancies created yet"
          description="Publish your first opening to start collecting candidate applications."
          actionLabel="Post Vacancy"
          onAction={openCreate}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
          <table className="w-full text-sm text-left min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Role Title</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Compensation</th>
                <th className="px-4 py-3 text-right">Applicants</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{job.title}</p>
                    <p className="text-xs text-slate-500">
                      {job.company?.name} · {job.location} · {job.workMode}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">{job.category?.name}</td>
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-800 tabular-nums">
                    {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-xs font-mono tabular-nums text-slate-800">
                    {job.applicationCount ?? 0}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums">
                    {formatShortDate(job.deadline)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusIndicator
                      tone={
                        job.status === JobStatus.PUBLISHED
                          ? 'success'
                          : job.status === JobStatus.PENDING_REVIEW
                          ? 'warning'
                          : job.status === JobStatus.REJECTED
                          ? 'danger'
                          : 'neutral'
                      }
                      label={job.status.replace('_', ' ')}
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEdit(job)}
                        aria-label="Edit job"
                        className="p-1.5 text-slate-500 hover:text-blue-800 rounded-md hover:bg-slate-100"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(job)}
                        aria-label="Delete job"
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-slate-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingJob ? 'Edit Job Vacancy' : 'Create Job Vacancy'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-slate-900">Need a structured description?</p>
              <p className="text-xs text-slate-500">Enter a role title and skills, then draft with Gemini AI.</p>
            </div>
            <button
              type="button"
              onClick={handleAiDraft}
              disabled={aiLoading}
              className="px-3 py-1.5 text-xs font-medium text-blue-800 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'Drafting...' : 'Draft with AI'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Job Title</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <input required value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Work Mode</label>
              <select value={workMode} onChange={(e) => setWorkMode(e.target.value as WorkMode)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value={WorkMode.REMOTE}>Remote</option>
                <option value={WorkMode.HYBRID}>Hybrid</option>
                <option value={WorkMode.ONSITE}>On-site</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Employment Type</label>
              <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value as EmploymentType)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
                <option value={EmploymentType.FULL_TIME}>Full-Time</option>
                <option value={EmploymentType.PART_TIME}>Part-Time</option>
                <option value={EmploymentType.CONTRACT}>Contract</option>
                <option value={EmploymentType.INTERNSHIP}>Internship</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Salary Min ($)</label>
              <input type="number" required value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Salary Max ($)</label>
              <input type="number" required value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Exp Min (yrs)</label>
              <input type="number" required value={experienceMin} onChange={(e) => setExperienceMin(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Exp Max (yrs)</label>
              <input type="number" required value={experienceMax} onChange={(e) => setExperienceMax(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Deadline</label>
              <input type="date" required value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Required Skills (comma-separated)</label>
            <input required value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea required minLength={20} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Responsibilities (one per line)</label>
              <textarea rows={3} value={responsibilitiesText} onChange={(e) => setResponsibilitiesText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Qualifications (one per line)</label>
              <textarea rows={3} value={qualificationsText} onChange={(e) => setQualificationsText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <select value={status} onChange={(e) => setStatus(e.target.value as JobStatus)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              <option value={JobStatus.PUBLISHED}>Status: Publish</option>
              <option value={JobStatus.DRAFT}>Status: Save as Draft</option>
              <option value={JobStatus.PAUSED}>Status: Paused</option>
              <option value={JobStatus.CLOSED}>Status: Closed</option>
            </select>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">
                {editingJob ? 'Save Changes' : 'Create Vacancy'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete job vacancy?"
        message={`This will permanently remove "${deleteTarget?.title}".`}
        confirmLabel="Delete Vacancy"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
