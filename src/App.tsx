import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Database,
  FileText,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlayCircle,
  Search,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { VideoAcademyView } from './components/academy/VideoAcademyView';
import { AdminConsoleView } from './components/admin/AdminConsoleView';
import { AIStudioView, type AiToolTab } from './components/ai/AIStudioView';
import { ArchitectureBlueprintView } from './components/architecture/ArchitectureBlueprintView';
import { AssessmentsView } from './components/assessments/AssessmentsView';
import { PipelineView } from './components/ats/PipelineView';
import { AuthModal } from './components/auth/AuthModal';
import { CompanyView } from './components/company/CompanyView';
import { RoleDashboardOverview } from './components/dashboards/RoleDashboardOverview';
import { CareerGuidanceView } from './components/guidance/CareerGuidanceView';
import { InterviewsView } from './components/interviews/InterviewsView';
import { JobBoardView, SearchJob } from './components/jobs/JobBoardView';
import { ManageJobsView } from './components/jobs/ManageJobsView';
import { MessagesView } from './components/messaging/MessagesView';
import { ProfileView } from './components/profile/ProfileView';
import { PublicHomepage } from './components/public/PublicHomepage';
import { ReportsView } from './components/reports/ReportsView';
import { ResumeBuilderView } from './components/resume/ResumeBuilderView';
import { BrandLogo, ToastContainer, ToastItem } from './components/ui/Primitives';
import { apiRequest, setApiToken } from './lib/api';
import { LanguageSwitcher, useI18n } from './lib/i18n';
import { ThemeToggle } from './lib/theme';
import {
  CareerArticle,
  Company,
  CustomUser,
  FAQItem,
  Notification,
  ROLE_LABELS,
  UserRole,
} from './types/models';

interface PublicOverview {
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
  demoAccounts: Array<{
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    companyName: string | null;
  }>;
  announcements?: Array<{ id: string; title: string; body: string }>;
  maintenanceNotice?: string;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, roles: Object.values(UserRole) },
  { id: 'jobs', label: 'Find Jobs', icon: Search, roles: [UserRole.JOB_SEEKER, UserRole.SUPER_ADMIN, UserRole.CAREER_CONSULTANT, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN] },
  { id: 'applications', label: 'My Applications', icon: Briefcase, roles: [UserRole.JOB_SEEKER] },
  { id: 'pipeline', label: 'ATS Pipeline', icon: Kanban, roles: [UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN] },
  { id: 'manage-jobs', label: 'Manage Jobs', icon: Briefcase, roles: [UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.SUPER_ADMIN] },
  { id: 'company', label: 'Company & Team', icon: Building2, roles: [UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER] },
  { id: 'interviews', label: 'Interviews', icon: Calendar, roles: [UserRole.JOB_SEEKER, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN] },
  { id: 'assessments', label: 'Assessments', icon: ClipboardCheck, roles: [UserRole.JOB_SEEKER, UserRole.HR_MANAGER, UserRole.COMPANY_ADMIN, UserRole.RECRUITER, UserRole.SUPER_ADMIN] },
  { id: 'resume-builder', label: 'My Resume', icon: FileText, roles: [UserRole.JOB_SEEKER] },
  { id: 'guidance', label: 'Career Guidance', icon: BookOpen, roles: [UserRole.JOB_SEEKER, UserRole.CAREER_CONSULTANT, UserRole.SUPER_ADMIN] },
  { id: 'ai-studio', label: 'AI Studio', icon: Sparkles, roles: Object.values(UserRole) },
  { id: 'academy', label: 'Video Academy', icon: PlayCircle, roles: Object.values(UserRole) },
  { id: 'messages', label: 'Messages', icon: MessageSquare, roles: Object.values(UserRole) },
  { id: 'reports', label: 'Analytics & Reports', icon: BarChart3, roles: [UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER] },
  { id: 'admin-console', label: 'Admin Console', icon: Shield, roles: [UserRole.SUPER_ADMIN] },
  { id: 'profile', label: 'Profile & Settings', icon: User, roles: Object.values(UserRole) },
  { id: 'architecture', label: 'API Blueprint', icon: Database, roles: Object.values(UserRole) },
];

export default function App() {
  const { t } = useI18n();
  const [user, setUser] = useState<CustomUser | null>(null);
  const [publicOverview, setPublicOverview] = useState<PublicOverview | null>(null);
  const [latestJobs, setLatestJobs] = useState<SearchJob[]>([]);
  const [activeView, setActiveView] = useState<string>('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Auth modal
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  // Notifications
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  // Cross-view handoff params
  const [searchInit, setSearchInit] = useState<{ q: string; loc: string; cat: string; jobId: string | null }>({
    q: '',
    loc: '',
    cat: '',
    jobId: null,
  });
  const [aiPrefill, setAiPrefill] = useState<{
    tab?: AiToolTab;
    resumeText?: string;
    targetRole?: string;
    jobText?: string;
  }>({});
  const [academyVideoId, setAcademyVideoId] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const pushToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const loadPublic = useCallback(async () => {
    try {
      const [ov, jobsRes] = await Promise.all([
        apiRequest<PublicOverview>('/api/public/overview'),
        apiRequest<{ jobs: SearchJob[] }>('/api/jobs?pageSize=6'),
      ]);
      setPublicOverview(ov);
      setLatestJobs(jobsRes.jobs);
    } catch {
      // Initial retry handled cleanly
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiRequest<{ notifications: Notification[] }>('/api/notifications');
      setNotifications(data.notifications);
    } catch {
      // Ignore transient poll errors
    }
  }, [user]);

  useEffect(() => {
    loadPublic();
  }, [loadPublic]);

  useEffect(() => {
    if (user) {
      loadNotifications();
      const poll = window.setInterval(loadNotifications, 25000);
      return () => window.clearInterval(poll);
    }
  }, [user, loadNotifications]);

  const handleAuthenticated = (token: string, authedUser: CustomUser) => {
    setApiToken(token);
    setUser(authedUser);
    setActiveView('dashboard');
  };

  const handleLogout = () => {
    setApiToken(null);
    setUser(null);
    setNotifications([]);
    setNotifOpen(false);
    setActiveView('home');
    pushToast('info', 'Signed out securely.');
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/mark-read', { method: 'POST', body: JSON.stringify({}) });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // silent
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Render public Homepage
  if (!user && activeView === 'home') {
    return (
      <>
        <PublicHomepage
          overview={publicOverview}
          latestJobs={latestJobs}
          onOpenAuth={(tab = 'login') => { setAuthTab(tab); setAuthOpen(true); }}
          onSearchJobs={(q, loc, cat = '') => {
            setSearchInit({ q, loc, cat, jobId: null });
            setActiveView('public-jobs');
          }}
          onSelectCategory={(cat) => {
            setSearchInit({ q: '', loc: '', cat, jobId: null });
            setActiveView('public-jobs');
          }}
          onSelectJob={(job) => {
            setSearchInit({ q: '', loc: '', cat: '', jobId: job.id });
            setActiveView('public-jobs');
          }}
          onOpenArchitecture={() => setActiveView('public-architecture')}
          onOpenAcademy={(vid) => {
            setAcademyVideoId(vid || null);
            setActiveView('public-academy');
          }}
        />
        <AuthModal
          open={authOpen}
          initialTab={authTab}
          demoAccounts={publicOverview?.demoAccounts || []}
          onClose={() => setAuthOpen(false)}
          onAuthenticated={handleAuthenticated}
          onToast={pushToast}
        />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  // Public Job Board / Video Academy / Architecture
  if (!user && (activeView === 'public-jobs' || activeView === 'public-academy' || activeView === 'public-architecture')) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1224] text-[#172033] dark:text-slate-100">
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0D162C]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#203159]">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-6">
            <button onClick={() => setActiveView('home')} aria-label="Back to Home" className="shrink-0">
              <BrandLogo />
            </button>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#64748B] dark:text-slate-300">
              <button onClick={() => setActiveView('home')} className="hover:text-[#101B3D] dark:hover:text-white whitespace-nowrap">Home</button>
              <button
                onClick={() => setActiveView('public-jobs')}
                className={activeView === 'public-jobs' ? 'text-[#4169E1] dark:text-[#22D3EE] font-semibold whitespace-nowrap' : 'hover:text-[#101B3D] dark:hover:text-white whitespace-nowrap'}
              >
                Find Jobs
              </button>
              <button
                onClick={() => setActiveView('public-academy')}
                className={activeView === 'public-academy' ? 'text-[#4169E1] dark:text-[#22D3EE] font-semibold whitespace-nowrap' : 'hover:text-[#101B3D] dark:hover:text-white whitespace-nowrap'}
              >
                {t('nav.academy')}
              </button>
              <button
                onClick={() => setActiveView('public-architecture')}
                className={activeView === 'public-architecture' ? 'text-[#4169E1] dark:text-[#22D3EE] font-semibold whitespace-nowrap' : 'hover:text-[#101B3D] dark:hover:text-white whitespace-nowrap'}
              >
                Architecture
              </button>
            </nav>
            <div className="flex items-center gap-2.5 shrink-0">
              <LanguageSwitcher />
              <ThemeToggle />
              <button
                onClick={() => { setAuthTab('login'); setAuthOpen(true); }}
                className="px-4 py-2 text-sm font-semibold text-white sh-btn-gradient rounded-lg whitespace-nowrap"
              >
                Sign In
              </button>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-5 sm:px-6 py-8 animate-fade-up">
          {activeView === 'public-jobs' ? (
            <JobBoardView
              user={null}
              initialQuery={searchInit.q}
              initialLocation={searchInit.loc}
              initialCategory={searchInit.cat}
              initialSelectedJobId={searchInit.jobId}
              onToast={pushToast}
              onRequireAuth={() => { setAuthTab('login'); setAuthOpen(true); }}
            />
          ) : activeView === 'public-academy' ? (
            <VideoAcademyView
              user={null}
              initialVideoId={academyVideoId}
              onNavigate={() => { setAuthTab('login'); setAuthOpen(true); }}
              onToast={pushToast}
            />
          ) : (
            <ArchitectureBlueprintView />
          )}
        </main>
        <AuthModal
          open={authOpen}
          initialTab={authTab}
          demoAccounts={publicOverview?.demoAccounts || []}
          onClose={() => setAuthOpen(false)}
          onAuthenticated={handleAuthenticated}
          onToast={pushToast}
        />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </div>
    );
  }

  // Authenticated Workspace Shell (Collapsible Sidebar + ThemeToggle + RBAC nav)
  const visibleNav = user ? NAV_ITEMS.filter((item) => item.roles.includes(user.role)) : [];
  const resolveView = () => {
    if (activeView === 'admin-verifications') return 'admin-console';
    if (activeView === 'admin-jobs') return 'admin-console';
    if (activeView === 'admin-complaints') return 'admin-console';
    if (activeView === 'appointments') return 'guidance';
    return activeView;
  };
  const NAV_LABEL_KEYS: Record<string, string> = {
    dashboard: 'nav.dashboard',
    jobs: 'nav.jobs',
    applications: 'nav.applications',
    pipeline: 'nav.pipeline',
    'manage-jobs': 'nav.manageJobs',
    company: 'nav.company',
    interviews: 'nav.interviews',
    assessments: 'nav.assessments',
    'resume-builder': 'nav.resume',
    guidance: 'nav.guidance',
    'ai-studio': 'nav.aiStudio',
    academy: 'nav.academy',
    messages: 'nav.messages',
    reports: 'nav.reports',
    'admin-console': 'nav.admin',
    profile: 'nav.profile',
    architecture: 'nav.architecture',
  };
  const navLabel = (item: NavItem) => t(NAV_LABEL_KEYS[item.id] || '', item.label);
  const currentNavId = resolveView();
  const currentNavItem = visibleNav.find((n) => n.id === currentNavId);
  const currentNavLabel = currentNavItem ? navLabel(currentNavItem) : 'Workspace';

  const adminInitialTab =
    activeView === 'admin-verifications'
      ? 'verifications'
      : activeView === 'admin-jobs'
      ? 'jobs'
      : activeView === 'admin-complaints'
      ? 'complaints'
      : 'users';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1224] text-[#172033] dark:text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#0B1224]/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Collapsible Deep Navy Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 bg-[#101B3D] text-slate-200 flex flex-col border-r border-white/10 transition-all duration-200 lg:translate-x-0 lg:static lg:z-auto ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-64'
        } w-64 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <button
            onClick={() => setActiveView('dashboard')}
            className="focus:outline-none overflow-hidden"
            title="HireSmart AI Dashboard"
          >
            <BrandLogo dark compact={sidebarCollapsed} />
          </button>
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto jc-scroll py-4 px-3 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = currentNavId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveView(item.id); setSidebarOpen(false); }}
                title={sidebarCollapsed ? navLabel(item) : undefined}
                className={`w-full flex items-center ${sidebarCollapsed ? 'lg:justify-center lg:px-0 px-3' : 'px-3'} gap-3 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#4169E1] to-[#6366F1] text-white shadow-md shadow-[#4169E1]/25'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className={sidebarCollapsed ? 'lg:hidden truncate' : 'truncate'}>{navLabel(item)}</span>
              </button>
            );
          })}
        </nav>

        {user && (
          <div className="p-3 border-t border-white/10 space-y-2.5 shrink-0">
            <button
              onClick={() => { setActiveView('profile'); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/8 transition-colors ${sidebarCollapsed ? 'lg:justify-center' : ''}`}
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#4169E1] to-[#22D3EE] flex items-center justify-center text-white text-xs font-bold shrink-0">
                {user.firstName?.[0]}{user.lastName?.[0]}
              </div>
              <div className={`text-left min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-semibold text-white truncate">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-[11px] text-[#22D3EE] truncate">{ROLE_LABELS[user.role]}</p>
              </div>
            </button>
            <button
              onClick={handleLogout}
              title={sidebarCollapsed ? t('nav.signOut') : undefined}
              className={`w-full flex items-center ${sidebarCollapsed ? 'lg:justify-center' : 'px-3'} gap-2.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/8 rounded-lg transition-colors`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{t('nav.signOut')}</span>
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Workspace Header */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#0D162C]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#203159] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-[#101B3D] dark:hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
              <span className="hidden sm:inline">{user ? ROLE_LABELS[user.role] : 'Workspace'} / </span>
              <span className="font-semibold text-[#101B3D] dark:text-white">{currentNavLabel}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 relative">
            <LanguageSwitcher />
            <ThemeToggle />

            <button
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-lg border border-slate-200 dark:border-[#1E2E52] bg-white dark:bg-[#131F3D] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-[#4169E1] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 text-[10px] font-mono font-bold bg-[#EF4444] text-white rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="animate-modal-in absolute right-0 top-12 w-80 sm:w-96 bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl shadow-2xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-[#203159] flex items-center justify-between">
                  <span className="text-xs font-bold text-[#101B3D] dark:text-white">Notifications</span>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs font-medium text-[#4169E1] dark:text-[#22D3EE] hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto jc-scroll divide-y divide-slate-100 dark:divide-[#203159]">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-xs text-[#64748B] dark:text-slate-400 text-center">You are all caught up.</p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setNotifOpen(false);
                          if (n.linkView) setActiveView(n.linkView);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-[#162447] transition-colors ${
                          !n.isRead ? 'bg-blue-50/50 dark:bg-[#4169E1]/10' : ''
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#101B3D] dark:text-white">{n.title}</p>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 leading-snug">{n.body}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Active Module Viewport */}
        <main key={currentNavId} className="animate-fade-up flex-1 p-5 sm:p-8 max-w-[1440px] w-full mx-auto">
          {user && currentNavId === 'dashboard' && (
            <RoleDashboardOverview user={user} onNavigate={setActiveView} />
          )}
          {user && currentNavId === 'jobs' && (
            <JobBoardView
              user={user}
              initialQuery={searchInit.q}
              initialLocation={searchInit.loc}
              initialCategory={searchInit.cat}
              onToast={pushToast}
              onRequireAuth={() => setAuthOpen(true)}
              onOpenAiMatch={(job) => {
                setAiPrefill({
                  tab: 'match',
                  jobText: `${job.title} at ${job.company?.name}\nRequired skills: ${job.skills.join(', ')}\n\n${job.description}`,
                });
                setActiveView('ai-studio');
              }}
            />
          )}
          {user && (currentNavId === 'applications' || currentNavId === 'pipeline') && (
            <PipelineView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'manage-jobs' && (
            <ManageJobsView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'company' && (
            <CompanyView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'interviews' && (
            <InterviewsView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'assessments' && (
            <AssessmentsView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'resume-builder' && (
            <ResumeBuilderView
              user={user}
              onToast={pushToast}
              onAnalyzeWithAi={(text, role) => {
                setAiPrefill({ tab: 'resume', resumeText: text, targetRole: role });
                setActiveView('ai-studio');
              }}
            />
          )}
          {user && currentNavId === 'guidance' && (
            <CareerGuidanceView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'ai-studio' && (
            <AIStudioView
              user={user}
              initialTab={aiPrefill.tab}
              prefillResumeText={aiPrefill.resumeText}
              prefillTargetRole={aiPrefill.targetRole}
              prefillJobText={aiPrefill.jobText}
              onToast={pushToast}
            />
          )}
          {currentNavId === 'academy' && (
            <VideoAcademyView
              user={user}
              initialVideoId={academyVideoId}
              onNavigate={(view) => setActiveView(view)}
              onToast={pushToast}
            />
          )}
          {user && currentNavId === 'messages' && (
            <MessagesView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'reports' && (
            <ReportsView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'admin-console' && user.role === UserRole.SUPER_ADMIN && (
            <AdminConsoleView user={user} initialTab={adminInitialTab} onToast={pushToast} />
          )}
          {user && currentNavId === 'profile' && (
            <ProfileView onToast={pushToast} onUserUpdated={(u) => setUser(u)} />
          )}
          {currentNavId === 'architecture' && <ArchitectureBlueprintView />}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  );
}
