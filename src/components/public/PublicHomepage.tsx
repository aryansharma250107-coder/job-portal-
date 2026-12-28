import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  Code2,
  Cpu,
  FileSearch,
  Globe,
  Layers,
  LineChart,
  MapPin,
  Menu,
  MessageSquareText,
  Palette,
  Play,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import academyHeroImg from '../../assets/images/video_academy_hero_1798449246765.jpg';
import { formatDuration, getVideoById, TOTAL_VIDEO_COUNT } from '../../data/videoCatalog';
import { LanguageSwitcher, useI18n } from '../../lib/i18n';
import { ThemeToggle } from '../../lib/theme';
import { CareerArticle, Company, FAQItem, Job, VerificationStatus } from '../../types/models';
import { useAcademyState } from '../academy/academyProgress';
import { WalkthroughPlayer } from '../academy/WalkthroughPlayer';
import { BrandLogo, formatSalary, formatShortDate, ImageWithFallback, Modal } from '../ui/Primitives';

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
  companies: Array<Company & { openJobs: number; averageRating?: number | null; reviewCount?: number }>;
  articles: CareerArticle[];
  faqs: FAQItem[];
  announcements?: Array<{ id: string; title: string; body: string }>;
  maintenanceNotice?: string;
}

function categoryIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes('software') || n.includes('engineer') || n.includes('backend') || n.includes('frontend')) {
    return <Code2 className="w-4 h-4" />;
  }
  if (n.includes('data') || n.includes('analytics')) return <LineChart className="w-4 h-4" />;
  if (n.includes('ai') || n.includes('machine') || n.includes('artificial')) return <Cpu className="w-4 h-4" />;
  if (n.includes('design') || n.includes('ui') || n.includes('ux')) return <Palette className="w-4 h-4" />;
  if (n.includes('market') || n.includes('growth')) return <TrendingUp className="w-4 h-4" />;
  if (n.includes('cyber') || n.includes('security')) return <ShieldCheck className="w-4 h-4" />;
  if (n.includes('finance') || n.includes('account')) return <BarChart3 className="w-4 h-4" />;
  if (n.includes('product') || n.includes('manage') || n.includes('business')) return <Layers className="w-4 h-4" />;
  return <Briefcase className="w-4 h-4" />;
}

export function PublicHomepage({
  overview,
  latestJobs,
  onOpenAuth,
  onSearchJobs,
  onOpenArchitecture,
  onOpenAcademy,
  onSelectCategory,
  onSelectJob,
}: {
  overview: PublicOverviewData | null;
  latestJobs: EnrichedJob[];
  onOpenAuth: (tab?: 'login' | 'register') => void;
  onSearchJobs: (query: string, location: string, categoryId?: string) => void;
  onOpenArchitecture: () => void;
  onOpenAcademy: (videoId?: string) => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectJob: (job: EnrichedJob) => void;
}) {
  const { t, lang } = useI18n();
  const { progressMap, overrideMap, recordProgress } = useAcademyState(null);
  const introVideo = getVideoById('brand-intro');
  const [introModalOpen, setIntroModalOpen] = useState(false);
  const [heroQuery, setHeroQuery] = useState('');
  const [heroLocation, setHeroLocation] = useState('');
  const [heroCategory, setHeroCategory] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeArticle, setActiveArticle] = useState<CareerArticle | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | 'contact' | null>(null);
  const [contactSent, setContactSent] = useState(false);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchJobs(heroQuery, heroLocation, heroCategory);
  };

  const featuredLeadJob = latestJobs[0] || null;
  const featuredSecondJob = latestJobs[1] || null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1224] text-[#172033] dark:text-slate-100">
      {/* Announcement Strip */}
      {overview?.maintenanceNotice && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs text-center py-2 px-4">
          {overview.maintenanceNotice}
        </div>
      )}
      {!overview?.maintenanceNotice && overview?.announcements?.[0] && (
        <div className="bg-[#101B3D] text-slate-100 text-xs text-center py-2 px-4 border-b border-white/10">
          <span className="font-semibold text-[#22D3EE] mr-1.5">{overview.announcements[0].title}:</span>
          <span className="text-slate-200">{overview.announcements[0].body}</span>
        </div>
      )}

      {/* A. Premium Sticky Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0D162C]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-[#203159]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-6">
          <a href="#top" aria-label="HireSmart AI Home" className="shrink-0">
            <BrandLogo />
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#64748B] dark:text-slate-300">
            <a href="#top" className="text-[#101B3D] dark:text-white font-semibold hover:text-[#4169E1] transition-colors whitespace-nowrap">
              {t('nav.home')}
            </a>
            <button onClick={() => onSearchJobs('', '', '')} className="hover:text-[#101B3D] dark:hover:text-white transition-colors whitespace-nowrap">
              {t('nav.jobs')}
            </button>
            <a href="#companies" className="hover:text-[#101B3D] dark:hover:text-white transition-colors whitespace-nowrap">
              {t('nav.companies')}
            </a>
            <a href="#resources" className="hover:text-[#101B3D] dark:hover:text-white transition-colors whitespace-nowrap">
              {t('nav.resources')}
            </a>
            <button onClick={() => onOpenAcademy()} className="hover:text-[#101B3D] dark:hover:text-white transition-colors whitespace-nowrap">
              {t('nav.academy')}
            </button>
            <a href="#how-it-works" className="hover:text-[#101B3D] dark:hover:text-white transition-colors whitespace-nowrap">
              {t('nav.about')}
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher />
            <ThemeToggle />
            <button
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex px-3.5 py-2 text-sm font-medium text-[#101B3D] dark:text-slate-200 hover:text-[#4169E1] dark:hover:text-[#22D3EE] transition-colors whitespace-nowrap"
            >
              {t('nav.login')}
            </button>
            <button
              onClick={() => onOpenAuth('register')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white sh-btn-gradient rounded-lg whitespace-nowrap"
            >
              {t('nav.getStarted')} <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B2B52]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-[#203159] bg-white dark:bg-[#111C38] px-5 py-4 space-y-2 animate-fade-up">
            <a href="#top" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#101B3D] dark:text-white">Home</a>
            <button onClick={() => { setMobileMenuOpen(false); onSearchJobs('', '', ''); }} className="block w-full text-left py-2 text-sm font-medium text-[#64748B] dark:text-slate-300">Find Jobs</button>
            <a href="#companies" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#64748B] dark:text-slate-300">Companies</a>
            <a href="#resources" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#64748B] dark:text-slate-300">Career Resources</a>
            <button onClick={() => { setMobileMenuOpen(false); onOpenAcademy(); }} className="block w-full text-left py-2 text-sm font-medium text-[#64748B] dark:text-slate-300">{t('nav.academy')}</button>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#64748B] dark:text-slate-300">About</a>
            <button onClick={() => { setMobileMenuOpen(false); onOpenArchitecture(); }} className="block w-full text-left py-2 text-sm font-medium text-[#64748B] dark:text-slate-300">Architecture &amp; API</button>
            <div className="pt-3 border-t border-slate-200 dark:border-[#203159] flex items-center gap-2.5">
              <button onClick={() => { setMobileMenuOpen(false); onOpenAuth('login'); }} className="flex-1 py-2.5 text-sm font-medium border border-slate-200 dark:border-[#203159] rounded-lg">Login</button>
              <button onClick={() => { setMobileMenuOpen(false); onOpenAuth('register'); }} className="flex-1 py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-lg">Get Started</button>
            </div>
          </div>
        )}
      </header>

      {/* B. Hero Section with Advanced Job Search & Floating Career Dashboard */}
      <section id="top" className="sh-hero-mesh border-b border-slate-200/80 dark:border-[#203159] overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 animate-fade-up">
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                {t('hero.badge')}
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#101B3D] dark:text-white leading-[1.09] font-display text-balance">
                {t('hero.title1')}{' '}
                <span className="sh-gradient-text">{t('hero.titleHighlight')}</span>
              </h1>

              <p className="text-base sm:text-lg text-[#64748B] dark:text-slate-300 leading-relaxed mt-5 max-w-xl">
                {t('hero.subtitle')}
              </p>

              {/* Advanced Multi-Field Job Search Bar */}
              <form
                onSubmit={handleHeroSubmit}
                className="mt-8 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#263A66] rounded-2xl p-2 shadow-xl shadow-[#101B3D]/[0.06] dark:shadow-black/30 max-w-3xl"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 items-center">
                  <div className="md:col-span-4 flex items-center gap-2.5 px-3 py-2.5 md:border-r border-slate-200 dark:border-[#203159]">
                    <Search className="w-4 h-4 text-[#4169E1] shrink-0" />
                    <input
                      type="text"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder="Job title or skill"
                      className="w-full text-sm text-[#172033] dark:text-white placeholder:text-slate-400 focus:outline-none bg-transparent border-0"
                    />
                  </div>
                  <div className="md:col-span-3 flex items-center gap-2 px-3 py-2.5 md:border-r border-slate-200 dark:border-[#203159]">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={heroLocation}
                      onChange={(e) => setHeroLocation(e.target.value)}
                      placeholder="Location / Remote"
                      className="w-full text-sm text-[#172033] dark:text-white placeholder:text-slate-400 focus:outline-none bg-transparent border-0"
                    />
                  </div>
                  <div className="md:col-span-3 flex items-center px-2 py-1.5">
                    <select
                      value={heroCategory}
                      onChange={(e) => setHeroCategory(e.target.value)}
                      aria-label="Job category"
                      className="w-full text-sm text-[#172033] dark:text-slate-100 bg-transparent focus:outline-none cursor-pointer border-0 py-1"
                    >
                      <option value="">All Categories</option>
                      {(overview?.categories || []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white sh-btn-gradient rounded-xl whitespace-nowrap"
                    >
                      {t('hero.searchJobs')}
                    </button>
                  </div>
                </div>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                <button
                  onClick={() => onSearchJobs('', '', '')}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#101B3D] dark:text-white hover:text-[#4169E1] dark:hover:text-[#22D3EE] transition-colors"
                >
                  {t('hero.explore')} <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <button
                  onClick={onOpenArchitecture}
                  className="text-[#64748B] dark:text-slate-400 hover:text-[#101B3D] dark:hover:text-white transition-colors"
                >
                  Inspect Django &amp; MySQL Backend
                </button>
              </div>
            </div>

            {/* Right Column: Interactive Career Dashboard Visual */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Main Dashboard Card */}
                <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#263A66] rounded-2xl shadow-2xl shadow-[#101B3D]/12 dark:shadow-black/50 p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#203159] pb-3">
                    <div>
                      <p className="text-xs font-semibold text-[#101B3D] dark:text-white font-display">HireSmart AI Career Studio</p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400">Live platform snapshot</p>
                    </div>
                    <span className="text-[11px] font-medium text-[#10B981] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified Roles
                    </span>
                  </div>

                  {/* Mini Stat Row */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-[#F8FAFC] dark:bg-[#162447] rounded-xl p-3 border border-slate-100 dark:border-[#203159]">
                      <p className="text-[10px] text-[#64748B] dark:text-slate-400">Active Jobs</p>
                      <p className="text-lg font-bold text-[#101B3D] dark:text-white tabular-nums font-display mt-0.5">
                        {overview?.stats.activeJobs ?? '—'}
                      </p>
                    </div>
                    <div className="bg-[#F8FAFC] dark:bg-[#162447] rounded-xl p-3 border border-slate-100 dark:border-[#203159]">
                      <p className="text-[10px] text-[#64748B] dark:text-slate-400">Companies</p>
                      <p className="text-lg font-bold text-[#101B3D] dark:text-white tabular-nums font-display mt-0.5">
                        {overview?.stats.verifiedCompanies ?? '—'}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-[#4169E1] to-[#6366F1] rounded-xl p-3 text-white">
                      <p className="text-[10px] text-blue-100">AI Match</p>
                      <p className="text-lg font-bold tabular-nums font-display mt-0.5">94%</p>
                    </div>
                  </div>

                  {/* Lead Live Job Preview */}
                  {featuredLeadJob && (
                    <button
                      onClick={() => onSelectJob(featuredLeadJob)}
                      className="w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-[#203159] hover:border-[#4169E1] transition-colors bg-[#F8FAFC]/70 dark:bg-[#0E1830]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: featuredLeadJob.company?.brandColor || '#101B3D' }}
                          >
                            {featuredLeadJob.company?.logoInitials || 'SH'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#101B3D] dark:text-white truncate">
                              {featuredLeadJob.title}
                            </p>
                            <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                              {featuredLeadJob.company?.name} · {featuredLeadJob.location}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#4169E1] shrink-0 mt-1" />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#101B3D] dark:text-slate-200 tabular-nums">
                          {formatSalary(featuredLeadJob.salaryMin, featuredLeadJob.salaryMax, featuredLeadJob.currency)}
                        </span>
                        <span className="text-[#10B981] font-medium">High Skill Fit</span>
                      </div>
                    </button>
                  )}

                  {/* Pipeline Progress Bar */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#64748B] dark:text-slate-400 font-medium">7-Stage ATS Pipeline Coverage</span>
                      <span className="font-mono font-semibold text-[#4169E1] dark:text-[#22D3EE]">Active</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-[#1B2B52] overflow-hidden flex">
                      <div className="h-full bg-[#4169E1] w-[26%]" />
                      <div className="h-full bg-[#6366F1] w-[24%]" />
                      <div className="h-full bg-[#22D3EE] w-[20%]" />
                      <div className="h-full bg-[#10B981] w-[14%]" />
                    </div>
                  </div>
                </div>

                {/* Floating Secondary Job Card */}
                {featuredSecondJob && (
                  <div className="hidden sm:flex animate-float-slow absolute -bottom-5 -left-6 bg-white dark:bg-[#162447] border border-slate-200 dark:border-[#2C4170] rounded-xl shadow-lg p-3 items-center gap-3 max-w-[240px]">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-[11px] font-bold shrink-0"
                      style={{ backgroundColor: featuredSecondJob.company?.brandColor || '#4169E1' }}
                    >
                      {featuredSecondJob.company?.logoInitials || 'SH'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#101B3D] dark:text-white truncate">{featuredSecondJob.title}</p>
                      <p className="text-[10px] text-[#10B981] font-medium">New match · {featuredSecondJob.workMode}</p>
                    </div>
                  </div>
                )}

                {/* Floating Resume Readiness Card */}
                <div className="hidden sm:flex animate-float-delayed absolute -top-4 -right-4 bg-[#101B3D] text-white border border-white/10 rounded-xl shadow-xl px-3.5 py-2.5 items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#22D3EE] shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold">AI Resume Score</p>
                    <p className="text-[10px] text-slate-300 tabular-nums">ATS Readiness Ready</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. Trust & Live Platform Statistics Section */}
      <section className="bg-white dark:bg-[#0E1830] border-b border-slate-200/80 dark:border-[#203159]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div>
              <p className="text-3xl font-bold text-[#101B3D] dark:text-white tabular-nums font-display">
                {overview?.stats.activeJobs ?? 11}
              </p>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-1">Active job openings</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#101B3D] dark:text-white tabular-nums font-display">
                {overview?.stats.verifiedCompanies ?? 4}
              </p>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-1">Verified hiring companies</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#101B3D] dark:text-white tabular-nums font-display">
                {overview?.stats.totalCandidates ?? 5}
              </p>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-1">Registered professionals</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-[#101B3D] dark:text-white tabular-nums font-display">
                {overview?.stats.successfulHires ?? 1}
              </p>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mt-1">Successful placements</p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-[#203159] flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              Seeded demo organizations on this preview:
            </span>
            <div className="flex flex-wrap items-center gap-6">
              {(overview?.companies || []).slice(0, 5).map((cmp) => (
                <div key={cmp.id} className="inline-flex items-center gap-2 text-xs font-semibold text-[#101B3D]/75 dark:text-slate-300">
                  <span
                    className="w-5 h-5 rounded text-[9px] font-bold text-white flex items-center justify-center"
                    style={{ backgroundColor: cmp.brandColor }}
                  >
                    {cmp.logoInitials.slice(0, 2)}
                  </span>
                  {cmp.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* C2. Homepage Introduction Video & Video Academy Showcase */}
      {introVideo && (
        <section className="max-w-7xl mx-auto px-5 sm:px-6 pt-14 lg:pt-18">
          <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-3xl overflow-hidden shadow-lg grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 relative group cursor-pointer" onClick={() => setIntroModalOpen(true)}>
              <img
                src={academyHeroImg}
                alt="HireSmart AI Platform Introduction Walkthrough"
                className="w-full h-64 sm:h-80 object-cover"
              />
              <div className="absolute inset-0 bg-[#0B1224]/35 group-hover:bg-[#0B1224]/25 transition-colors flex items-center justify-center">
                <span className="w-16 h-16 rounded-full bg-gradient-to-br from-[#4169E1] to-[#22D3EE] text-white shadow-2xl flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Play className="w-7 h-7 ml-1 fill-current" />
                </span>
              </div>
              <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#0B1224]/80 text-[11px] font-semibold text-white">
                {overrideMap[introVideo.id] ? 'Hosted Video' : 'Interactive Walkthrough'} · {formatDuration(introVideo.durationSec)}
              </span>
            </div>
            <div className="lg:col-span-6 p-7 sm:p-10 space-y-4">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE]">
                <PlayCircle className="w-4 h-4" /> HireSmart AI Video Academy
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#101B3D] dark:text-white font-display tracking-tight">
                {introVideo.title[lang] || introVideo.title.en}
              </h2>
              <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {introVideo.summary[lang] || introVideo.summary.en} Explore {TOTAL_VIDEO_COUNT} interactive narrated walkthroughs covering candidates, AI tools, recruiters, admins, and career prep in English, Hindi, and Gujarati.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIntroModalOpen(true)}
                  className="px-5 py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl inline-flex items-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" /> Watch Platform Intro
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAcademy()}
                  className="px-4 py-2.5 text-sm font-semibold text-[#101B3D] dark:text-white border border-slate-200 dark:border-[#263A66] rounded-xl hover:border-[#4169E1] transition-colors"
                >
                  Browse All {TOTAL_VIDEO_COUNT} Videos →
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* D. Featured Jobs Section */}
      <section id="latest-jobs" className="max-w-7xl mx-auto px-5 sm:px-6 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] mb-1.5">Featured Opportunities</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#101B3D] dark:text-white font-display tracking-tight">
              Open roles from verified teams
            </h2>
          </div>
          <button
            onClick={() => onSearchJobs('', '', '')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#101B3D] dark:text-white border border-slate-200 dark:border-[#263A66] bg-white dark:bg-[#111C38] rounded-lg hover:border-[#4169E1] transition-colors whitespace-nowrap"
          >
            Browse All Jobs <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {latestJobs.slice(0, 6).map((job) => (
            <div
              key={job.id}
              onClick={() => onSelectJob(job)}
              className="sh-card-hover bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 flex flex-col cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-xs font-bold font-display shrink-0 shadow-sm"
                    style={{ backgroundColor: job.company?.brandColor || '#101B3D' }}
                  >
                    {job.company?.logoInitials || 'SH'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400 truncate">
                      {job.company?.name}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-500 truncate">{job.location}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenAuth('login');
                  }}
                  aria-label="Save job"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#4169E1] hover:bg-slate-100 dark:hover:bg-[#1B2B52] transition-colors"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>

              <h3 className="text-base font-bold text-[#101B3D] dark:text-white group-hover:text-[#4169E1] dark:group-hover:text-[#22D3EE] transition-colors mt-4 line-clamp-1 font-display">
                {job.title}
              </h3>

              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] dark:text-slate-400">
                <span>{job.employmentType.replace('_', ' ')}</span>
                <span aria-hidden="true">·</span>
                <span>{job.workMode === 'REMOTE' ? 'Remote' : job.workMode === 'HYBRID' ? 'Hybrid' : 'On-site'}</span>
                <span aria-hidden="true">·</span>
                <span>{job.experienceMin}+ yrs exp</span>
              </div>

              <p className="text-sm font-bold text-[#101B3D] dark:text-white tabular-nums mt-4">
                {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
              </p>

              <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-[#203159] flex items-center justify-between gap-2 mt-auto">
                <span className="text-[11px] text-[#64748B] dark:text-slate-400 tabular-nums">
                  Apply by {formatShortDate(job.deadline)}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectJob(job);
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#101B3D] dark:bg-[#4169E1] rounded-lg hover:bg-[#4169E1] dark:hover:bg-[#6366F1] transition-colors whitespace-nowrap"
                >
                  Apply Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* E. Popular Categories */}
      <section className="bg-white dark:bg-[#0E1830] border-y border-slate-200/80 dark:border-[#203159]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] mb-1.5">Explore Departments</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#101B3D] dark:text-white font-display tracking-tight">
                Popular career categories
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(overview?.categories || []).map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className="sh-card-hover text-left bg-[#F8FAFC] dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-5 hover:border-[#4169E1] group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#162447] border border-slate-200 dark:border-[#263A66] flex items-center justify-center text-[#4169E1] dark:text-[#22D3EE]">
                    {categoryIcon(cat.name)}
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#64748B] dark:text-slate-400 tabular-nums">
                    {cat.openJobs} open
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#101B3D] dark:text-white group-hover:text-[#4169E1] dark:group-hover:text-[#22D3EE] transition-colors mt-4 font-display">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* F. How It Works (Deep Navy Contrast Band) */}
      <section id="how-it-works" className="bg-[#101B3D] text-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-16 lg:py-22">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-[#22D3EE] mb-2">How HireSmart AI Works</p>
            <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight">
              From profile creation to final offer, streamlined in four steps.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-white/15 pt-10">
            {[
              {
                num: '01',
                title: 'Create your profile',
                desc: 'Register as a Job Seeker, Company, or HR professional with secure role-based access.',
              },
              {
                num: '02',
                title: 'Upload your resume',
                desc: 'Build a print-ready PDF resume or upload details for ATS scoring and skill analysis.',
              },
              {
                num: '03',
                title: 'Discover matching jobs',
                desc: 'Filter openings by salary, work mode, experience, and explainable AI skill overlap.',
              },
              {
                num: '04',
                title: 'Apply and get hired',
                desc: 'Track progress across Applied → Review → Shortlisted → Assessment → Interview → Selected.',
              },
            ].map((step) => (
              <div key={step.num} className="space-y-3">
                <span className="inline-block font-mono text-sm font-semibold text-[#22D3EE]">{step.num}.</span>
                <h3 className="text-lg font-bold font-display text-white">{step.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* G. AI Features Showcase */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 py-16 lg:py-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#6366F1] dark:text-[#22D3EE] mb-1.5">AI Recruitment Suite</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#101B3D] dark:text-white font-display tracking-tight">
            Built-in intelligence for candidates and hiring teams
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2">
            Powered by server-side Gemini AI when configured, with clearly labeled rule-based fallbacks when offline.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: <FileSearch className="w-5 h-5" />,
              title: 'AI Resume Analyzer',
              desc: 'Upload or paste your resume for instant readiness scoring, missing keywords, and formatting advice.',
            },
            {
              icon: <Target className="w-5 h-5" />,
              title: 'Smart Job Matching',
              desc: 'Visualize skill compatibility percentages, strengths, and actionable upskilling recommendations.',
            },
            {
              icon: <Bot className="w-5 h-5" />,
              title: 'AI Mock Interviews',
              desc: 'Generate tailored role-specific questions with evaluation rubrics and follow-up prompts.',
            },
            {
              icon: <MessageSquareText className="w-5 h-5" />,
              title: 'Career Assistant',
              desc: 'Ask interview prep, career pivot, and database/system design questions with structured action items.',
            },
          ].map((feat) => (
            <button
              key={feat.title}
              onClick={() => onOpenAuth('login')}
              className="sh-card-hover text-left bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6 flex flex-col hover:border-[#6366F1]"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#4169E1]/15 to-[#6366F1]/15 text-[#4169E1] dark:text-[#22D3EE] flex items-center justify-center mb-4">
                {feat.icon}
              </div>
              <h3 className="text-base font-bold text-[#101B3D] dark:text-white font-display">{feat.title}</h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed mt-2 flex-1">{feat.desc}</p>
              <span className="mt-4 text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] inline-flex items-center gap-1">
                Try inside workspace <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* H. Top Companies */}
      <section id="companies" className="bg-white dark:bg-[#0E1830] border-y border-slate-200/80 dark:border-[#203159]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-16">
          <div className="mb-10">
            <p className="text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] mb-1.5">Verified Employers</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#101B3D] dark:text-white font-display tracking-tight">
              Top companies hiring on HireSmart AI
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(overview?.companies || []).map((cmp) => (
              <div
                key={cmp.id}
                className="sh-card-hover bg-[#F8FAFC] dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl overflow-hidden flex flex-col"
              >
                {cmp.coverImageUrl && (
                  <div className="h-32 overflow-hidden border-b border-slate-200 dark:border-[#203159]">
                    <ImageWithFallback
                      src={cmp.coverImageUrl}
                      alt={`${cmp.name} office`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: cmp.brandColor }}
                      >
                        {cmp.logoInitials}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#101B3D] dark:text-white truncate">{cmp.name}</h3>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">{cmp.industry}</p>
                      </div>
                    </div>
                    {cmp.verificationStatus === VerificationStatus.VERIFIED && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#10B981] shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed mt-3 line-clamp-2 flex-1">
                    {cmp.description}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#203159] flex items-center justify-between text-xs">
                    <span className="text-[#64748B] dark:text-slate-400">{cmp.location}</span>
                    <div className="flex items-center gap-3">
                      {typeof cmp.averageRating === 'number' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#F59E0B] tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-current" /> {cmp.averageRating}
                        </span>
                      )}
                      <span className="font-semibold text-[#101B3D] dark:text-white tabular-nums">
                        {cmp.openJobs} {cmp.openJobs === 1 ? 'role' : 'roles'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Career Resources */}
      <section id="resources" className="max-w-7xl mx-auto px-5 sm:px-6 py-16">
        <div className="mb-10">
          <p className="text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] mb-1.5">Career Resources</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#101B3D] dark:text-white font-display tracking-tight">
            Interview guides &amp; career playbooks
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {(overview?.articles || []).slice(0, 4).map((art) => (
            <button
              key={art.id}
              onClick={() => setActiveArticle(art)}
              className="sh-card-hover text-left bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl overflow-hidden flex flex-col hover:border-[#4169E1]"
            >
              {art.imageUrl && (
                <div className="h-36 overflow-hidden border-b border-slate-200 dark:border-[#203159]">
                  <ImageWithFallback src={art.imageUrl} alt={art.title} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  {art.category} · {art.readMinutes} min read
                </p>
                <h3 className="text-sm font-bold text-[#101B3D] dark:text-white mt-2 leading-snug font-display">
                  {art.title}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed flex-1 line-clamp-3">
                  {art.summary}
                </p>
                <span className="text-xs font-semibold text-[#4169E1] dark:text-[#22D3EE] mt-4">Read guide →</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* I. Testimonials (Clearly Labeled Demo Content) & FAQ */}
      <section className="bg-white dark:bg-[#0E1830] border-y border-slate-200/80 dark:border-[#203159]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-1">Sample Preview Testimonials (Demo Content)</p>
              <h2 className="text-2xl font-bold text-[#101B3D] dark:text-white font-display tracking-tight">
                What hiring teams &amp; candidates value
              </h2>
            </div>

            <figure className="bg-[#F8FAFC] dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
              <blockquote className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
                “Moving from spreadsheet trackers to HireSmart AI’s 7-stage ATS pipeline cut our average engineering screening turnaround from nine business days to three.”
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3">
                <ImageWithFallback
                  src="/src/assets/images/avatar_recruiter_exec_1798216556364.jpg"
                  alt="Priya Nair"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-[#263A66]"
                />
                <div>
                  <p className="text-sm font-bold text-[#101B3D] dark:text-white">Priya Nair</p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">VP of People &amp; Talent, Northstar Cloud Systems</p>
                </div>
              </figcaption>
            </figure>

            <figure className="bg-[#F8FAFC] dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
              <blockquote className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
                “The integrated SQL assessment and PDF resume builder helped me quantify my backend latency work clearly before my Northstar technical panel.”
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3">
                <ImageWithFallback
                  src="/src/assets/images/avatar_software_eng_1798216557710.jpg"
                  alt="Daniel Park"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-[#263A66]"
                />
                <div>
                  <p className="text-sm font-bold text-[#101B3D] dark:text-white">Daniel Park</p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">Senior Full-Stack Engineer</p>
                </div>
              </figcaption>
            </figure>
          </div>

          <div className="lg:col-span-6">
            <h2 className="text-2xl font-bold text-[#101B3D] dark:text-white font-display tracking-tight mb-6">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-[#203159] border border-slate-200 dark:border-[#203159] rounded-2xl bg-[#F8FAFC] dark:bg-[#111C38] overflow-hidden">
              {(overview?.faqs || []).map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-white dark:hover:bg-[#162447] transition-colors"
                    >
                      <span className="text-sm font-semibold text-[#101B3D] dark:text-white">{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs text-[#64748B] dark:text-slate-300 leading-relaxed animate-fade-up">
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

      {/* J. Final CTA */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 py-16 lg:py-20">
        <div className="rounded-3xl bg-gradient-to-br from-[#101B3D] via-[#1B2F6E] to-[#4169E1] text-white p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-2xl shadow-[#101B3D]/20">
          <div className="max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-bold font-display tracking-tight">
              {t('hero.ctaTitle')}
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-3 leading-relaxed">
              Launch a personalized workspace for Job Seekers, Companies, HR Managers, or Super Admins with encrypted authentication and live backend data.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onOpenAuth('register')}
              className="px-6 py-3 text-sm font-bold text-[#101B3D] bg-white rounded-xl hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              Get Started Free
            </button>
            <button
              onClick={() => onOpenAuth('login')}
              className="px-6 py-3 text-sm font-semibold text-white border border-white/30 rounded-xl hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Sign In to Demo
            </button>
          </div>
        </div>
      </section>

      {/* K. Premium Footer */}
      <footer className="bg-white dark:bg-[#0D162C] border-t border-slate-200 dark:border-[#203159]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 text-sm">
          <div className="lg:col-span-2">
            <BrandLogo />
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-3 max-w-sm leading-relaxed">
              HireSmart AI is an AI-powered smart career and recruitment management ecosystem engineered for transparent, structured hiring.
            </p>
            <div className="mt-4 flex items-center gap-3 text-[#64748B] dark:text-slate-400">
              <button onClick={() => setLegalDoc('contact')} aria-label="Website" className="p-2 rounded-lg border border-slate-200 dark:border-[#203159] hover:text-[#4169E1] transition-colors">
                <Globe className="w-4 h-4" />
              </button>
              <button onClick={() => setLegalDoc('contact')} aria-label="Community" className="p-2 rounded-lg border border-slate-200 dark:border-[#203159] hover:text-[#4169E1] transition-colors">
                <Users className="w-4 h-4" />
              </button>
              <button onClick={() => setLegalDoc('contact')} aria-label="Enterprise" className="p-2 rounded-lg border border-slate-200 dark:border-[#203159] hover:text-[#4169E1] transition-colors">
                <Building2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-[#101B3D] dark:text-white mb-3">Job Categories</p>
            <ul className="space-y-2 text-xs text-[#64748B] dark:text-slate-400">
              {(overview?.categories || []).slice(0, 4).map((c) => (
                <li key={c.id}>
                  <button onClick={() => onSelectCategory(c.id)} className="hover:text-[#4169E1] dark:hover:text-[#22D3EE] transition-colors">
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold text-[#101B3D] dark:text-white mb-3">Platform</p>
            <ul className="space-y-2 text-xs text-[#64748B] dark:text-slate-400">
              <li><button onClick={() => onSearchJobs('', '', '')} className="hover:text-[#4169E1]">Find Jobs</button></li>
              <li><a href="#companies" className="hover:text-[#4169E1]">Companies</a></li>
              <li><a href="#resources" className="hover:text-[#4169E1]">Career Resources</a></li>
              <li><button onClick={onOpenArchitecture} className="hover:text-[#4169E1]">Django / MySQL Backend</button></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold text-[#101B3D] dark:text-white mb-3">Legal &amp; Support</p>
            <ul className="space-y-2 text-xs text-[#64748B] dark:text-slate-400">
              <li><button onClick={() => setLegalDoc('privacy')} className="hover:text-[#4169E1]">Privacy Policy</button></li>
              <li><button onClick={() => setLegalDoc('terms')} className="hover:text-[#4169E1]">Terms &amp; Conditions</button></li>
              <li><button onClick={() => { setContactSent(false); setLegalDoc('contact'); }} className="hover:text-[#4169E1]">Contact &amp; Support</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-100 dark:border-[#203159] py-5 px-5 text-center text-xs text-[#64748B] dark:text-slate-400">
          © 2026 HireSmart AI. Live preview runs on the Express REST API adapter; full Python / Django / MySQL source is bundled in /django_backend/.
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
                className="w-full h-52 object-cover rounded-xl border border-slate-200 dark:border-[#203159]"
              />
            )}
            <p className="text-sm font-semibold text-[#101B3D] dark:text-white leading-relaxed">{activeArticle.summary}</p>
            <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed whitespace-pre-line">{activeArticle.content}</p>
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
          <div className="space-y-3 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            <p>HireSmart AI protects candidate resumes, application notes, and interview feedback with strict role-based access control. Private candidate data is visible solely to the candidate and authorized hiring staff at the specific company applied to.</p>
            <p>AI recruitment requests process user-submitted text via server-side Gemini endpoints with <code className="font-mono text-xs bg-slate-100 dark:bg-[#1B2B52] px-1.5 py-0.5 rounded">store: false</code>. Passwords are stored using salted scrypt hashing.</p>
          </div>
        )}
        {legalDoc === 'terms' && (
          <div className="space-y-3 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            <p>Employers must represent legitimate organizations and maintain accurate salary, role, and location disclosures. Fraudulent job listings may be suspended or removed immediately by Super Administrators.</p>
            <p>Job seekers agree to provide truthful credentials and avoid automated duplicate applications. All platform moderation actions are logged in the administrative audit trail.</p>
          </div>
        )}
        {legalDoc === 'contact' && (
          contactSent ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#10B981] mx-auto" />
              <p className="text-sm font-semibold text-[#101B3D] dark:text-white">Support message recorded</p>
              <p className="text-xs text-[#64748B] dark:text-slate-400">Sign in to file a tracked ticket inside the platform for account-specific disputes.</p>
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
                <label className="block text-xs font-medium text-[#172033] dark:text-slate-200 mb-1">Your Email</label>
                <input required type="email" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" placeholder="you@company.com" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#172033] dark:text-slate-200 mb-1">Topic</label>
                <input required type="text" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" placeholder="Employer verification or technical question" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#172033] dark:text-slate-200 mb-1">Message</label>
                <textarea required rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" placeholder="How can our team help?" />
              </div>
              <button type="submit" className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-lg">
                Submit Inquiry
              </button>
            </form>
          )
        )}
      </Modal>

      {/* Homepage Brand Introduction Video Modal */}
      {introVideo && (
        <Modal
          open={introModalOpen}
          onClose={() => setIntroModalOpen(false)}
          title={introVideo.title[lang] || introVideo.title.en}
          subtitle={introVideo.summary[lang] || introVideo.summary.en}
          size="xl"
        >
          <WalkthroughPlayer
            video={introVideo}
            override={overrideMap[introVideo.id]}
            progress={progressMap[introVideo.id]}
            autoPlay
            onProgress={recordProgress}
            onOpenFeature={() => {
              setIntroModalOpen(false);
              onOpenAcademy();
            }}
          />
        </Modal>
      )}
    </div>
  );
}
