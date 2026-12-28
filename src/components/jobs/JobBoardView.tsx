import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  MapPin,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  APPLICATION_STATUS_LABELS,
  ApplicationStatus,
  Company,
  CompanyReview,
  CustomUser,
  EmploymentType,
  Job,
  JobAlert,
  JobCategory,
  Resume,
  UserRole,
  VerificationStatus,
  WorkMode,
} from '../../types/models';
import {
  EmptyState,
  formatSalary,
  formatShortDate,
  Modal,
  SectionHeader,
  SkeletonCard,
  StatusIndicator,
} from '../ui/Primitives';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

export interface SearchJob extends Job {
  company: Company | null;
  category: JobCategory | null;
  applicationCount?: number;
  isSaved?: boolean;
  myApplicationStatus?: ApplicationStatus | null;
  overlapPct?: number;
  matchedSkills?: string[];
}

export function JobBoardView({
  user,
  initialQuery = '',
  initialLocation = '',
  initialCategory = '',
  initialSelectedJobId,
  onToast,
  onRequireAuth,
  onOpenAiMatch,
}: {
  user: CustomUser | null;
  initialQuery?: string;
  initialLocation?: string;
  initialCategory?: string;
  initialSelectedJobId?: string | null;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
  onRequireAuth: () => void;
  onOpenAiMatch?: (job: SearchJob) => void;
}) {
  const [subTab, setSubTab] = useState<'all' | 'recommended' | 'saved' | 'alerts'>('all');
  const [jobs, setJobs] = useState<SearchJob[]>([]);
  const [alerts, setAlerts] = useState<JobAlert[]>([]);
  const [alertKeyword, setAlertKeyword] = useState('');
  const [alertLocation, setAlertLocation] = useState('');
  const [alertWorkMode, setAlertWorkMode] = useState('ANY');
  const [companyReviews, setCompanyReviews] = useState<CompanyReview[]>([]);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revPros, setRevPros] = useState('');
  const [revCons, setRevCons] = useState('');
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [recommended, setRecommended] = useState<SearchJob[]>([]);
  const [savedList, setSavedList] = useState<SearchJob[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<SearchJob[]>([]);

  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [q, setQ] = useState(initialQuery);
  const [location, setLocation] = useState(initialLocation);
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [workMode, setWorkMode] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [maxExperience, setMaxExperience] = useState('');
  const [skill, setSkill] = useState('');
  const [sort, setSort] = useState('newest');

  // Detail & Apply state
  const [selectedJob, setSelectedJob] = useState<SearchJob | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fraud Report state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSubject, setReportSubject] = useState('');
  const [reportDesc, setReportDesc] = useState('');

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q,
        location,
        categoryId,
        workMode,
        employmentType,
        minSalary,
        maxExperience,
        skill,
        sort,
        page: String(page),
        pageSize: '8',
      });
      const data = await apiRequest<{
        jobs: SearchJob[];
        total: number;
        totalPages: number;
        categories: JobCategory[];
      }>(`/api/jobs?${params.toString()}`);
      setJobs(data.jobs);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setCategories(data.categories);

      if (initialSelectedJobId) {
        const match = data.jobs.find((j) => j.id === initialSelectedJobId);
        if (match) setSelectedJob(match);
      }
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [q, location, categoryId, workMode, employmentType, minSalary, maxExperience, skill, sort, page, initialSelectedJobId, onToast]);

  const fetchPersonalLists = useCallback(async () => {
    if (!user) return;
    try {
      const [recData, savData, resData, alertData] = await Promise.all([
        apiRequest<{ jobs: SearchJob[] }>('/api/jobs/recommended'),
        apiRequest<{ savedJobs: Array<{ job: SearchJob }> }>('/api/saved-jobs'),
        apiRequest<{ resumes: Resume[] }>('/api/resumes'),
        apiRequest<{ alerts: JobAlert[] }>('/api/job-alerts'),
      ]);
      setRecommended(recData.jobs);
      setSavedList(savData.savedJobs.map((s) => s.job));
      setResumes(resData.resumes);
      setAlerts(alertData.alerts);
      const primary = resData.resumes.find((r) => r.isPrimary) || resData.resumes[0];
      if (primary) setSelectedResumeId(primary.id);
    } catch {
      // Non-blocking for non-seeker roles
    }
  }, [user]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    fetchPersonalLists();
  }, [fetchPersonalLists]);

  useEffect(() => {
    const cid = selectedJob?.companyId;
    if (!cid) {
      setCompanyReviews([]);
      setAvgRating(null);
      return;
    }
    apiRequest<{ reviews: CompanyReview[]; averageRating: number | null }>(`/api/companies/${cid}/reviews`)
      .then((res) => {
        setCompanyReviews(res.reviews);
        setAvgRating(res.averageRating);
      })
      .catch(() => {});
  }, [selectedJob?.companyId]);

  const handleOpenJob = (job: SearchJob) => {
    setSelectedJob(job);
    setRecentlyViewed((prev) => [job, ...prev.filter((j) => j.id !== job.id)].slice(0, 4));
    apiRequest(`/api/jobs/${job.id}/view`, { method: 'POST' }).catch(() => {});
  };

  const handleToggleSave = async (job: SearchJob, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      const res = await apiRequest<{ saved: boolean }>('/api/saved-jobs/toggle', {
        method: 'POST',
        body: JSON.stringify({ jobId: job.id }),
      });
      onToast('success', res.saved ? 'Saved job to your list.' : 'Removed from saved jobs.');
      fetchJobs();
      fetchPersonalLists();
      if (selectedJob?.id === job.id) {
        setSelectedJob({ ...selectedJob, isSaved: res.saved });
      }
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: selectedJob.id,
          resumeId: selectedResumeId || undefined,
          coverLetter,
        }),
      });
      onToast('success', `Application submitted for ${selectedJob.title}.`);
      setApplyOpen(false);
      setCoverLetter('');
      setSelectedJob({ ...selectedJob, myApplicationStatus: ApplicationStatus.APPLIED });
      fetchJobs();
      fetchPersonalLists();
    } catch (err) {
      onToast('error', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportFraud = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    try {
      await apiRequest('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'JOB',
          targetId: selectedJob.id,
          subject: reportSubject || `Report listing: ${selectedJob.title}`,
          description: reportDesc,
          severity: 'High',
        }),
      });
      onToast('success', 'Report submitted to Super Admin moderation team.');
      setReportOpen(false);
      setReportSubject('');
      setReportDesc('');
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/job-alerts', {
        method: 'POST',
        body: JSON.stringify({ keyword: alertKeyword, location: alertLocation, workMode: alertWorkMode }),
      });
      setAlertKeyword('');
      setAlertLocation('');
      onToast('success', 'Job alert created.');
      fetchPersonalLists();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleToggleAlert = async (a: JobAlert) => {
    try {
      await apiRequest(`/api/job-alerts/${a.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !a.isActive }),
      });
      fetchPersonalLists();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleDeleteAlert = async (id: string) => {
    try {
      await apiRequest(`/api/job-alerts/${id}`, { method: 'DELETE' });
      onToast('success', 'Job alert removed.');
      fetchPersonalLists();
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob?.companyId) return;
    try {
      await apiRequest(`/api/companies/${selectedJob.companyId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: revRating, title: revTitle, pros: revPros, cons: revCons }),
      });
      onToast('success', 'Company review saved.');
      setReviewOpen(false);
      setRevTitle('');
      setRevPros('');
      setRevCons('');
      const refreshed = await apiRequest<{ reviews: CompanyReview[]; averageRating: number | null }>(`/api/companies/${selectedJob.companyId}/reviews`);
      setCompanyReviews(refreshed.reviews);
      setAvgRating(refreshed.averageRating);
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  const clearFilters = () => {
    setQ('');
    setLocation('');
    setCategoryId('');
    setWorkMode('');
    setEmploymentType('');
    setMinSalary('');
    setMaxExperience('');
    setSkill('');
    setSort('newest');
    setPage(1);
  };

  const activeList = subTab === 'recommended' ? recommended : subTab === 'saved' ? savedList : jobs;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Job Search & Discovery"
        description="Filter published openings across verified employers, salary bands, work modes, and skills."
        action={
          user && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                onClick={() => setSubTab('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  subTab === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Jobs ({total})
              </button>
              <button
                onClick={() => setSubTab('recommended')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  subTab === 'recommended' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Recommended
              </button>
              <button
                onClick={() => setSubTab('saved')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  subTab === 'saved' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Saved ({savedList.length})
              </button>
              <button
                onClick={() => setSubTab('alerts')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  subTab === 'alerts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Job Alerts ({alerts.length})
              </button>
            </div>
          )
        }
      />
      <FeatureVideoBanner videoId="cand-search" user={user} />

      {subTab === 'alerts' && user && (
        <div className="space-y-5 max-w-3xl">
          <form onSubmit={handleCreateAlert} className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Keyword / Skill</label>
              <input required minLength={2} value={alertKeyword} onChange={(e) => setAlertKeyword(e.target.value)} placeholder="e.g. Django, React, Data" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <input value={alertLocation} onChange={(e) => setAlertLocation(e.target.value)} placeholder="Any / Remote" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 whitespace-nowrap">
              Create Alert
            </button>
            <div className="sm:col-span-4 flex items-center gap-3 text-xs">
              <span className="text-slate-500">Work Mode:</span>
              {['ANY', 'REMOTE', 'HYBRID', 'ONSITE'].map((m) => (
                <button type="button" key={m} onClick={() => setAlertWorkMode(m)} className={`px-2.5 py-1 rounded border ${alertWorkMode === m ? 'border-blue-700 bg-blue-50 text-blue-900 font-medium' : 'border-slate-200 text-slate-600'}`}>
                  {m === 'ANY' ? 'Any' : m.charAt(0) + m.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {alerts.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">No personalized job alerts yet. Create one above to track matching roles.</p>
            ) : (
              alerts.map((a) => (
                <div key={a.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{a.keyword}</p>
                    <p className="text-slate-500">{a.location} · {a.workMode}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => handleToggleAlert(a)} className={`px-2.5 py-1 rounded border font-medium ${a.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-500'}`}>
                      {a.isActive ? 'Active' : 'Paused'}
                    </button>
                    <button onClick={() => handleDeleteAlert(a.id)} aria-label="Delete alert" className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'all' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Search title, skill, or company"
                className="w-full text-sm focus:outline-none bg-transparent"
              />
            </div>
            <div className="md:col-span-3 flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={location}
                onChange={(e) => { setLocation(e.target.value); setPage(1); }}
                placeholder="Location or Remote"
                className="w-full text-sm focus:outline-none bg-transparent"
              />
            </div>
            <select
              value={categoryId}
              onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
              className="md:col-span-3 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={workMode}
              onChange={(e) => { setWorkMode(e.target.value); setPage(1); }}
              className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Any Mode</option>
              <option value={WorkMode.REMOTE}>Remote</option>
              <option value={WorkMode.HYBRID}>Hybrid</option>
              <option value={WorkMode.ONSITE}>On-site</option>
            </select>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <select
              value={employmentType}
              onChange={(e) => { setEmploymentType(e.target.value); setPage(1); }}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="">All Types</option>
              <option value={EmploymentType.FULL_TIME}>Full-Time</option>
              <option value={EmploymentType.PART_TIME}>Part-Time</option>
              <option value={EmploymentType.CONTRACT}>Contract</option>
              <option value={EmploymentType.INTERNSHIP}>Internship</option>
            </select>
            <select
              value={minSalary}
              onChange={(e) => { setMinSalary(e.target.value); setPage(1); }}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="">Any Salary</option>
              <option value="80000">$80k+</option>
              <option value="120000">$120k+</option>
              <option value="150000">$150k+</option>
              <option value="180000">$180k+</option>
            </select>
            <select
              value={maxExperience}
              onChange={(e) => { setMaxExperience(e.target.value); setPage(1); }}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="">Any Experience</option>
              <option value="1">0–1 years (Entry)</option>
              <option value="3">Up to 3 years</option>
              <option value="5">Up to 5 years</option>
              <option value="8">Senior (8+ yrs)</option>
            </select>
            <input
              value={skill}
              onChange={(e) => { setSkill(e.target.value); setPage(1); }}
              placeholder="Filter by skill (e.g. Python)"
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="newest">Sort: Newest</option>
              <option value="salary_desc">Sort: Highest Salary</option>
              <option value="popular">Sort: Most Viewed</option>
            </select>
            <button
              onClick={clearFilters}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Reset Filters
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#64748B] font-medium">Quick filters:</span>
              <button
                type="button"
                onClick={() => {
                  setEmploymentType(employmentType === EmploymentType.INTERNSHIP ? '' : EmploymentType.INTERNSHIP);
                  setPage(1);
                }}
                className={`px-2.5 py-0.5 rounded-md border transition-colors ${
                  employmentType === EmploymentType.INTERNSHIP
                    ? 'border-[#4169E1] bg-blue-50 text-[#4169E1] font-semibold'
                    : 'border-slate-200 text-[#64748B] hover:border-[#4169E1] hover:text-[#4169E1]'
                }`}
              >
                Internships
              </button>
              <button
                type="button"
                onClick={() => {
                  setMaxExperience(maxExperience === '1' ? '' : '1');
                  setPage(1);
                }}
                className={`px-2.5 py-0.5 rounded-md border transition-colors ${
                  maxExperience === '1'
                    ? 'border-[#4169E1] bg-blue-50 text-[#4169E1] font-semibold'
                    : 'border-slate-200 text-[#64748B] hover:border-[#4169E1] hover:text-[#4169E1]'
                }`}
              >
                Fresher (0–1 yrs)
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkMode(workMode === WorkMode.REMOTE ? '' : WorkMode.REMOTE);
                  setPage(1);
                }}
                className={`px-2.5 py-0.5 rounded-md border transition-colors ${
                  workMode === WorkMode.REMOTE
                    ? 'border-[#4169E1] bg-blue-50 text-[#4169E1] font-semibold'
                    : 'border-slate-200 text-[#64748B] hover:border-[#4169E1] hover:text-[#4169E1]'
                }`}
              >
                Remote / WFH
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#64748B] font-medium">Popular skills:</span>
              {['Python', 'Django', 'React', 'TypeScript', 'MySQL', 'AWS'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => { setSkill(s); setPage(1); }}
                  className={`px-2.5 py-0.5 rounded-md border transition-colors ${
                    skill.toLowerCase() === s.toLowerCase()
                      ? 'border-[#4169E1] bg-blue-50 text-[#4169E1] font-semibold'
                      : 'border-slate-200 text-[#64748B] hover:border-[#4169E1] hover:text-[#4169E1]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results Layout */}
      {subTab !== 'alerts' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} rows={3} />
            ))
          ) : activeList.length === 0 ? (
            <EmptyState
              title={subTab === 'saved' ? 'No saved jobs yet' : 'No matching vacancies'}
              description={
                subTab === 'saved'
                  ? 'Bookmark roles from the job board to compare salaries and apply later.'
                  : 'Try broadening your search keyword, salary band, or location filter.'
              }
              actionLabel={subTab === 'all' ? 'Clear Filters' : 'Browse All Jobs'}
              onAction={subTab === 'all' ? clearFilters : () => setSubTab('all')}
            />
          ) : (
            activeList.map((job) => {
              const isActive = selectedJob?.id === job.id;
              return (
                <div
                  key={job.id}
                  onClick={() => handleOpenJob(job)}
                  className={`sh-card-hover bg-white dark:bg-[#111C38] border rounded-2xl p-5 cursor-pointer transition-all ${
                    isActive
                      ? 'border-[#4169E1] ring-2 ring-[#4169E1]/15'
                      : 'border-slate-200 dark:border-[#203159] hover:border-[#4169E1]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xs font-semibold shrink-0"
                        style={{ backgroundColor: job.company?.brandColor || '#0F172A' }}
                      >
                        {job.company?.logoInitials || 'JC'}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 truncate">{job.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {job.company?.name} · {job.location} ·{' '}
                          {job.workMode === 'REMOTE' ? 'Remote' : job.workMode === 'HYBRID' ? 'Hybrid' : 'On-site'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleToggleSave(job, e)}
                      aria-label={job.isSaved ? 'Remove saved job' : 'Save job'}
                      className="p-1.5 text-slate-400 hover:text-blue-800 shrink-0"
                    >
                      {job.isSaved ? (
                        <BookmarkCheck className="w-4 h-4 text-blue-800" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                    {job.description}
                  </p>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                    </span>
                    <div className="flex items-center gap-3 text-slate-500">
                      {typeof job.overlapPct === 'number' && (
                        <span className="font-medium text-blue-800 tabular-nums">
                          {job.overlapPct}% skill overlap
                        </span>
                      )}
                      {job.myApplicationStatus && (
                        <StatusIndicator
                          tone="info"
                          label={APPLICATION_STATUS_LABELS[job.myApplicationStatus]}
                        />
                      )}
                      <span>{job.skills.slice(0, 3).join(' · ')}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {subTab === 'all' && totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500 tabular-nums">
                Page {page} of {totalPages} · {total} results
              </p>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white disabled:opacity-40 inline-flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {recentlyViewed.length > 0 && (
            <div className="pt-4">
              <p className="text-xs font-semibold text-slate-700 mb-2">Recently viewed</p>
              <div className="flex flex-wrap gap-2">
                {recentlyViewed.map((j) => (
                  <button
                    key={j.id}
                    onClick={() => setSelectedJob(j)}
                    className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1.5 hover:border-slate-400"
                  >
                    {j.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Detail Pane */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          {selectedJob ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 font-display leading-snug">
                      {selectedJob.title}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                      <span>{selectedJob.company?.name}</span>
                      {selectedJob.company?.verificationStatus === VerificationStatus.VERIFIED && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <span>· {selectedJob.location}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs border-y border-slate-100 py-3">
                  <div>
                    <p className="text-slate-500">Salary Range</p>
                    <p className="font-semibold text-slate-900 tabular-nums mt-0.5">
                      {formatSalary(selectedJob.salaryMin, selectedJob.salaryMax, selectedJob.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Experience</p>
                    <p className="font-semibold text-slate-900 tabular-nums mt-0.5">
                      {selectedJob.experienceMin}–{selectedJob.experienceMax} years
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Employment &amp; Mode</p>
                    <p className="font-medium text-slate-800 mt-0.5">
                      {selectedJob.employmentType.replace('_', ' ')} · {selectedJob.workMode}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Application Deadline</p>
                    <p className="font-medium text-slate-800 tabular-nums mt-0.5">
                      {formatShortDate(selectedJob.deadline)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {!user ? (
                  <button
                    onClick={onRequireAuth}
                    className="flex-1 py-2.5 px-4 text-sm font-semibold text-white sh-btn-gradient rounded-xl"
                  >
                    Sign in to Apply
                  </button>
                ) : user.role === UserRole.JOB_SEEKER ? (
                  selectedJob.myApplicationStatus && selectedJob.myApplicationStatus !== ApplicationStatus.WITHDRAWN ? (
                    <div className="flex-1 py-2.5 px-4 text-sm font-semibold text-[#4169E1] bg-blue-50 border border-blue-200 rounded-xl text-center">
                      Applied · {APPLICATION_STATUS_LABELS[selectedJob.myApplicationStatus]}
                    </div>
                  ) : (
                    <button
                      onClick={() => setApplyOpen(true)}
                      className="flex-1 py-2.5 px-4 text-sm font-semibold text-white sh-btn-gradient rounded-xl"
                    >
                      Apply Now
                    </button>
                  )
                ) : (
                  <div className="flex-1 py-2 px-3 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg text-center">
                    Viewing as {user.role.replace('_', ' ')}
                  </div>
                )}
                {user && onOpenAiMatch && (
                  <button
                    onClick={() => onOpenAiMatch(selectedJob)}
                    className="py-2.5 px-3 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-800" /> AI Match
                  </button>
                )}
                {user && (
                  <button
                    onClick={() => setReportOpen(true)}
                    title="Report suspicious listing"
                    className="p-2.5 text-slate-400 hover:text-red-600 border border-slate-200 rounded-lg"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-4 text-xs text-slate-600 leading-relaxed">
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">Role Summary</h4>
                  <p>{selectedJob.description}</p>
                </div>
                {selectedJob.responsibilities?.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-1">Responsibilities</h4>
                    <ul className="list-disc pl-4 space-y-1">
                      {selectedJob.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedJob.qualifications?.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-1">Qualifications</h4>
                    <ul className="list-disc pl-4 space-y-1">
                      {selectedJob.qualifications.map((qItem, i) => (
                        <li key={i}>{qItem}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">Required Skills</h4>
                  <p className="text-slate-700">{selectedJob.skills.join(' · ')}</p>
                </div>

                {/* Company Reviews & Ratings */}
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                      Company Reviews
                      {avgRating !== null && (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-mono tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          {avgRating} ({companyReviews.length})
                        </span>
                      )}
                    </h4>
                    {user && (
                      <button onClick={() => setReviewOpen(true)} className="text-blue-800 font-medium hover:underline">
                        Write Review
                      </button>
                    )}
                  </div>
                  {companyReviews.length === 0 ? (
                    <p className="text-slate-500">No reviews posted yet for this employer.</p>
                  ) : (
                    companyReviews.slice(0, 3).map((r) => (
                      <div key={r.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-slate-900">{r.title}</p>
                          <span className="font-mono text-amber-700 tabular-nums">{r.rating}/5</span>
                        </div>
                        <p className="text-slate-500">By {r.authorName} · {formatShortDate(r.createdAt)}</p>
                        {r.pros && <p className="text-slate-700">Pros: {r.pros}</p>}
                        {r.cons && <p className="text-slate-600">Cons: {r.cons}</p>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              title="Select a vacancy"
              description="Click any role on the left to inspect requirements, compensation, skill overlap, and application options."
            />
          )}
        </div>
      </div>
      )}

      {/* Apply Modal */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply for ${selectedJob?.title || ''}`}
        subtitle={selectedJob?.company?.name}
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Select Resume</label>
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Attach Profile Summary (no saved resume selected)</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.template})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Cover Letter (minimum 20 characters)
            </label>
            <textarea
              required
              minLength={20}
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Explain why your experience aligns with this team and role..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setApplyOpen(false)}
              className="px-4 py-2 text-sm border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Report Fraud Modal */}
      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report Job Posting">
        <form onSubmit={handleReportFraud} className="space-y-4">
          <p className="text-xs text-slate-600">
            Flag inaccurate compensation, impersonation, or suspicious requests for review by platform administrators.
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
            <input
              required
              value={reportSubject}
              onChange={(e) => setReportSubject(e.target.value)}
              placeholder="e.g. Misleading salary or off-platform payment request"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Details</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReportOpen(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700">
              Submit Report
            </button>
          </div>
        </form>
      </Modal>

      {/* Company Review Modal */}
      <Modal open={reviewOpen} onClose={() => setReviewOpen(false)} title={`Review ${selectedJob?.company?.name || 'Company'}`}>
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Rating</label>
            <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value={5}>5 — Excellent</option>
              <option value={4}>4 — Good</option>
              <option value={3}>3 — Fair</option>
              <option value={2}>2 — Below Average</option>
              <option value={1}>1 — Poor</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Headline</label>
            <input required minLength={3} value={revTitle} onChange={(e) => setRevTitle(e.target.value)} placeholder="e.g. Clear technical interview process" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Pros</label>
            <textarea rows={2} value={revPros} onChange={(e) => setRevPros(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Cons</label>
            <textarea rows={2} value={revCons} onChange={(e) => setRevCons(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewOpen(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800">Save Review</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
