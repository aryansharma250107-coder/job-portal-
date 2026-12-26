import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  MapPin,
  Search,
} from 'lucide-react';
import { CareerArticle, Company, FAQItem, Job, VerificationStatus } from '../../types/models';
import { formatSalary, formatShortDate, ImageWithFallback, Modal } from '../ui/Primitives';

interface EnrichedJob extends Job {
  company: Company | null;
  category: { id: string; name: string } | null;
  applicationCount?: number;
}

interface PublicOverviewData {
  stats: {
    activeJobs: number;
    verifiedCompanies: number;
    totalCandidates: number;
    totalApplications: number;
    successfulHires: number;
    careerArticles: number;
  };
  categories: Array<{ id: string; name: string; slug: string; description: string; openJobs: number }>;
  companies: Array<Company & { openJobs: number }>;
  articles: CareerArticle[];
  faqs: FAQItem[];
  maintenanceNotice?: string;
}

export function PublicHomepage({
  overview,
  latestJobs,
  onOpenAuth,
  onSearchJobs,
  onOpenArchitecture,
  onSelectCategory,
  onSelectJob,
}: {
  overview: PublicOverviewData | null;
  latestJobs: EnrichedJob[];
  onOpenAuth: (tab?: 'login' | 'register') => void;
  onSearchJobs: (query: string, location: string) => void;
  onOpenArchitecture: () => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectJob: (job: EnrichedJob) => void;
}) {
  const [heroQuery, setHeroQuery] = useState('');
  const [heroLocation, setHeroLocation] = useState('');
  const [activeArticle, setActiveArticle] = useState<CareerArticle | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | 'contact' | null>(null);
  const [contactSent, setContactSent] = useState(false);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchJobs(heroQuery, heroLocation);
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-900">
      {/* Section 1: Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            JobConnect
          </a>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#latest-jobs" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Jobs
            </a>
            <a href="#companies" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Companies
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#resources" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Resources
            </a>
            <button
              onClick={onOpenArchitecture}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      {overview?.maintenanceNotice && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs text-center py-2 px-4">
          {overview.maintenanceNotice}
        </div>
      )}

      {/* Section 2: Hero Section with Job Search */}
      <section id="top" className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-medium text-blue-800 tracking-normal mb-3">
                Enterprise Talent &amp; Recruitment Management
              </p>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] font-display text-balance">
                Structured hiring for employers and clearer careers for candidates.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mt-5 max-w-xl">
                JobConnect unites job discovery, applicant tracking pipelines, structured interviews, timed technical assessments, and AI-assisted resume reviews across six role-based workspaces.
              </p>

              {/* Inline Job Search Bar */}
              <form
                onSubmit={handleHeroSubmit}
                className="mt-8 bg-white border border-slate-300 rounded-xl p-2 flex flex-col sm:flex-row gap-2 shadow-sm max-w-2xl"
              >
                <div className="flex items-center gap-2.5 flex-1 px-3 py-2 border-b sm:border-b-0 sm:border-r border-slate-200">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Role, skill, or company"
                    className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>
                <div className="flex items-center gap-2.5 flex-1 px-3 py-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={heroLocation}
                    onChange={(e) => setHeroLocation(e.target.value)}
                    placeholder="City or Remote"
                    className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Search Jobs
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                <span>Role-based access for 6 teams</span>
                <span aria-hidden="true">·</span>
                <span>Verified employers only</span>
                <span aria-hidden="true">·</span>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="text-blue-800 font-medium hover:underline"
                >
                  Create candidate or employer account
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-72 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <ImageWithFallback
                  src="/src/assets/images/hero_modern_office_1798216555174.jpg"
                  alt="Professionals collaborating inside a sunlit modern corporate atrium"
                  className="w-full h-full object-cover"
                  fallbackLabel="JobConnect Enterprise Workspace"
                />
              </div>
            </div>
          </div>

          {/* Section 7 (paired right adjacent to hero claim): Platform Statistics */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl lg:text-3xl font-semibold text-slate-900 tabular-nums font-display">
                {overview?.stats.activeJobs ?? 11}
              </p>
              <p className="text-xs text-slate-500 mt-1">Published open vacancies</p>
            </div>
            <div>
              <p className="text-2xl lg:text-3xl font-semibold text-slate-900 tabular-nums font-display">
                {overview?.stats.verifiedCompanies ?? 4}
              </p>
              <p className="text-xs text-slate-500 mt-1">Verified enterprise employers</p>
            </div>
            <div>
              <p className="text-2xl lg:text-3xl font-semibold text-slate-900 tabular-nums font-display">
                {overview?.stats.totalApplications ?? 9}
              </p>
              <p className="text-xs text-slate-500 mt-1">Active pipeline applications</p>
            </div>
            <div>
              <p className="text-2xl lg:text-3xl font-semibold text-slate-900 tabular-nums font-display">
                6 Roles
              </p>
              <p className="text-xs text-slate-500 mt-1">Dedicated RBAC workspaces</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Popular Job Categories */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 font-display tracking-tight">
              Browse by department
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Explore active openings structured by specialization and team function.
            </p>
          </div>
          <button
            onClick={() => onSearchJobs('', '')}
            className="text-sm font-medium text-blue-800 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            View all jobs <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(overview?.categories || []).map((cat) => (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-700/60 hover:bg-slate-50/40 transition-colors group"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 group-hover:text-blue-800 transition-colors">
                  {cat.name}
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {cat.openJobs}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">{cat.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Section 5: Latest Job Listings */}
      <section id="latest-jobs" className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900 font-display tracking-tight">
                Latest verified openings
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Sign in to apply with your saved resume, track pipeline progress, or run AI fit checks.
              </p>
            </div>
            <button
              onClick={() => onSearchJobs('', '')}
              className="px-4 py-2 text-sm font-medium text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Open Full Job Board
            </button>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
            {latestJobs.slice(0, 6).map((job) => (
              <div
                key={job.id}
                onClick={() => onSelectJob(job)}
                className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-4">
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center text-white text-xs font-semibold font-display shrink-0"
                    style={{ backgroundColor: job.company?.brandColor || '#0F172A' }}
                  >
                    {job.company?.logoInitials || 'JC'}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 hover:text-blue-800 transition-colors">
                      {job.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-1">
                      <span className="font-medium text-slate-700">{job.company?.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.workMode === 'REMOTE' ? 'Remote' : job.workMode === 'HYBRID' ? 'Hybrid' : 'On-site'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.category?.name}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between lg:justify-end gap-6 sm:pl-15 lg:pl-0">
                  <div className="lg:text-right">
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Deadline {formatShortDate(job.deadline)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectJob(job);
                    }}
                    className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    View Role
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Featured Companies */}
      <section id="companies" className="max-w-7xl mx-auto px-6 py-16">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-slate-900 font-display tracking-tight">
            Featured employers
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Companies undergo administrative document verification before publishing roles.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(overview?.companies || []).map((cmp) => (
            <div
              key={cmp.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              {cmp.coverImageUrl ? (
                <div className="h-32 overflow-hidden border-b border-slate-200">
                  <ImageWithFallback
                    src={cmp.coverImageUrl}
                    alt={`${cmp.name} engineering studio`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xs font-semibold shrink-0"
                      style={{ backgroundColor: cmp.brandColor }}
                    >
                      {cmp.logoInitials}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{cmp.name}</h3>
                      <p className="text-xs text-slate-500">{cmp.industry}</p>
                    </div>
                  </div>
                  {cmp.verificationStatus === VerificationStatus.VERIFIED && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed mt-3 line-clamp-2 flex-1">
                  {cmp.description}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{cmp.location}</span>
                  <span className="font-medium text-slate-800 tabular-nums">
                    {cmp.openJobs} open {cmp.openJobs === 1 ? 'role' : 'roles'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 6: How JobConnect Works */}
      <section id="how-it-works" className="bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl lg:text-3xl font-semibold font-display tracking-tight">
              How JobConnect runs the full hiring lifecycle
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Every role sees the exact tools it needs, with strict access boundaries between organizations and candidate records.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-slate-700 pt-10">
            {[
              {
                num: '01.',
                title: 'Build & Verify Profiles',
                desc: 'Candidates complete structured profiles, education, skills, and print-ready resumes. Companies submit registration documents for approval.',
              },
              {
                num: '02.',
                title: 'Publish & Discover Roles',
                desc: 'HR teams craft openings manually or with Gemini AI drafting. Seekers filter by salary, experience, work mode, and skill overlap.',
              },
              {
                num: '03.',
                title: 'Screen, Assess & Track',
                desc: 'Recruiters run candidates through Applied → Under Review → Shortlisted → Interview → Selected with timed MCQ tests and notes.',
              },
              {
                num: '04.',
                title: 'Evaluate & Measure',
                desc: 'Panels submit structured interview rubrics while Chart.js dashboards report hiring conversion rates, velocity, and category volume.',
              },
            ].map((step) => (
              <div key={step.num}>
                <h3 className="text-base font-semibold font-display text-white">
                  <span className="text-blue-400 mr-1.5 font-mono text-sm">{step.num}</span>
                  {step.title}
                </h3>
                <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8: Career Resources */}
      <section id="resources" className="max-w-7xl mx-auto px-6 py-16">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 font-display tracking-tight">
              Career guidance &amp; interview guides
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Practical articles authored by executive career consultants and hiring managers.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {(overview?.articles || []).slice(0, 4).map((art) => (
            <button
              key={art.id}
              onClick={() => setActiveArticle(art)}
              className="text-left bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-400 transition-colors"
            >
              {art.imageUrl && (
                <div className="h-36 overflow-hidden border-b border-slate-200">
                  <ImageWithFallback
                    src={art.imageUrl}
                    alt={art.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-slate-500">
                  {art.category} · {art.readMinutes} min read
                </p>
                <h3 className="text-sm font-semibold text-slate-900 mt-2 leading-snug">
                  {art.title}
                </h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed flex-1">
                  {art.summary}
                </p>
                <p className="text-xs font-medium text-blue-800 mt-4">Read guide</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 9: Attributable Testimonials & FAQ */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-2xl font-semibold text-slate-900 font-display tracking-tight">
              Measured results from hiring teams
            </h2>

            <figure className="bg-[#f6f8fb] border border-slate-200 rounded-xl p-6">
              <blockquote className="text-sm text-slate-700 leading-relaxed">
                “Moving from spreadsheet trackers to JobConnect’s structured pipeline cut our average engineering screening turnaround from nine business days to three.”
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3">
                <ImageWithFallback
                  src="/src/assets/images/avatar_recruiter_exec_1798216556364.jpg"
                  alt="Priya Nair"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Priya Nair</p>
                  <p className="text-xs text-slate-500">VP of People &amp; Talent, Northstar Cloud Systems</p>
                </div>
              </figcaption>
            </figure>

            <figure className="bg-[#f6f8fb] border border-slate-200 rounded-xl p-6">
              <blockquote className="text-sm text-slate-700 leading-relaxed">
                “The integrated SQL assessment and resume builder helped me quantify my backend latency work clearly before my Northstar technical panel.”
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3">
                <ImageWithFallback
                  src="/src/assets/images/avatar_software_eng_1798216557710.jpg"
                  alt="Daniel Park"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Daniel Park</p>
                  <p className="text-xs text-slate-500">Senior Full-Stack Engineer</p>
                </div>
              </figcaption>
            </figure>
          </div>

          <div className="lg:col-span-6">
            <h2 className="text-2xl font-semibold text-slate-900 font-display tracking-tight mb-6">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
              {(overview?.faqs || []).map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      <span className="text-sm font-medium text-slate-900">{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 10: Call-to-Action */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="bg-slate-900 text-white rounded-2xl p-8 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="text-2xl lg:text-3xl font-semibold font-display tracking-tight">
              Explore all six role-based workspaces right now.
            </h2>
            <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
              Sign in as a Super Admin, Company Admin, HR Manager, Recruiter, Job Seeker, or Career Consultant, or register your own account with encrypted password storage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onOpenAuth('login')}
              className="px-5 py-2.5 text-sm font-medium text-slate-900 bg-white rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              Launch Workspace
            </button>
            <button
              onClick={() => onOpenAuth('register')}
              className="px-5 py-2.5 text-sm font-medium text-white border border-slate-600 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Create Account
            </button>
          </div>
        </div>
      </section>

      {/* Section 11: Professional Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div>
            <p className="text-base font-bold text-slate-900 font-display">JobConnect</p>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Enterprise Job Portal &amp; Recruitment Management System engineered for transparent hiring workflows.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900 mb-3">Platform</p>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <button onClick={() => onSearchJobs('', '')} className="hover:text-slate-900">
                  Browse Jobs
                </button>
              </li>
              <li>
                <a href="#companies" className="hover:text-slate-900">
                  Verified Companies
                </a>
              </li>
              <li>
                <a href="#resources" className="hover:text-slate-900">
                  Career Resources
                </a>
              </li>
              <li>
                <button onClick={onOpenArchitecture} className="hover:text-slate-900">
                  Django / MySQL API Contract
                </button>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900 mb-3">Workspaces</p>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><button onClick={() => onOpenAuth('login')} className="hover:text-slate-900">Job Seeker Portal</button></li>
              <li><button onClick={() => onOpenAuth('login')} className="hover:text-slate-900">Company &amp; HR Suite</button></li>
              <li><button onClick={() => onOpenAuth('login')} className="hover:text-slate-900">Recruiter ATS</button></li>
              <li><button onClick={() => onOpenAuth('login')} className="hover:text-slate-900">Career Consultant Desk</button></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900 mb-3">Legal &amp; Support</p>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><button onClick={() => setLegalDoc('privacy')} className="hover:text-slate-900">Privacy Policy</button></li>
              <li><button onClick={() => setLegalDoc('terms')} className="hover:text-slate-900">Terms &amp; Conditions</button></li>
              <li><button onClick={() => { setContactSent(false); setLegalDoc('contact'); }} className="hover:text-slate-900">Contact &amp; Support</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-100 py-5 px-6 text-center text-xs text-slate-500">
          © 2026 JobConnect. Live Express REST API running with Django DRF &amp; MySQL contract specification.
        </div>
      </footer>

      {/* Article Reader Modal */}
      <Modal
        open={Boolean(activeArticle)}
        onClose={() => setActiveArticle(null)}
        title={activeArticle?.title || ''}
        subtitle={
          activeArticle
            ? `${activeArticle.category} · ${activeArticle.authorName} (${activeArticle.authorRole}) · ${activeArticle.readMinutes} min read`
            : ''
        }
        size="lg"
      >
        {activeArticle && (
          <div className="space-y-4">
            {activeArticle.imageUrl && (
              <ImageWithFallback
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                className="w-full h-52 object-cover rounded-lg border border-slate-200"
              />
            )}
            <p className="text-sm font-medium text-slate-800 leading-relaxed">{activeArticle.summary}</p>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{activeArticle.content}</p>
          </div>
        )}
      </Modal>

      {/* Legal / Support Modals */}
      <Modal
        open={Boolean(legalDoc)}
        onClose={() => setLegalDoc(null)}
        title={
          legalDoc === 'privacy'
            ? 'Privacy Policy'
            : legalDoc === 'terms'
            ? 'Terms & Conditions'
            : 'Contact & Support'
        }
      >
        {legalDoc === 'privacy' && (
          <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
            <p>JobConnect protects candidate resumes, application notes, and interview feedback with strict role-based access control. Private candidate data is visible solely to the candidate and authorized hiring staff at the specific company applied to.</p>
            <p>AI recruitment requests process user-submitted text via server-side Gemini endpoints with <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">store: false</code> so inputs are not retained on the AI provider side. Passwords are stored using salted scrypt hashing.</p>
          </div>
        )}
        {legalDoc === 'terms' && (
          <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
            <p>Employers must represent legitimate organizations and maintain accurate salary, role, and location disclosures. Fraudulent job listings may be suspended or removed immediately by Super Administrators.</p>
            <p>Job seekers agree to provide truthful credentials and avoid automated duplicate applications. All platform moderation actions are logged in the administrative audit trail.</p>
          </div>
        )}
        {legalDoc === 'contact' && (
          contactSent ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">Support message recorded</p>
              <p className="text-xs text-slate-500">Thank you. For account-specific disputes, sign in to file a tracked support ticket inside the platform.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setContactSent(true);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Your Email</label>
                <input required type="email" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" placeholder="you@company.com" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Topic</label>
                <input required type="text" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" placeholder="Employer verification, job report, or technical question" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
                <textarea required rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" placeholder="Describe how our team can help..." />
              </div>
              <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 transition-colors">
                Submit Inquiry
              </button>
            </form>
          )
        )}
      </Modal>
    </div>
  );
}
