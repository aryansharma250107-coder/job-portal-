import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ClipboardCheck,
  Database,
  FileText,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AdminConsoleView } from './components/admin/AdminConsoleView';
import { AIStudioView } from './components/ai/AIStudioView';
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
import { ToastContainer, ToastItem } from './components/ui/Primitives';
import { apiRequest, setApiToken } from './lib/api';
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
  companies: Array<Company & { openJobs: number }>;
  articles: CareerArticle[];
  faqs: FAQItem[];
  demoAccounts: Array<{
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    companyName: string | null;
  }>;
  maintenanceNotice?: string;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: Object.values(UserRole) },
  { id: 'jobs', label: 'Job Search', icon: Search, roles: [UserRole.JOB_SEEKER, UserRole.SUPER_ADMIN, UserRole.CAREER_CONSULTANT, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN] },
  { id: 'applications', label: 'My Applications', icon: Briefcase, roles: [UserRole.JOB_SEEKER] },
  { id: 'pipeline', label: 'ATS Pipeline', icon: Kanban, roles: [UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN] },
  { id: 'manage-jobs', label: 'Manage Vacancies', icon: Briefcase, roles: [UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.SUPER_ADMIN] },
  { id: 'company', label: 'Company & Team', icon: Building2, roles: [UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER] },
  { id: 'interviews', label: 'Interviews', icon: Calendar, roles: [UserRole.JOB_SEEKER, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN] },
  { id: 'assessments', label: 'Assessments', icon: ClipboardCheck, roles: [UserRole.JOB_SEEKER, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.SUPER_ADMIN] },
  { id: 'resume-builder', label: 'Resume Builder', icon: FileText, roles: [UserRole.JOB_SEEKER] },
  { id: 'guidance', label: 'Career Guidance', icon: BookOpen, roles: [UserRole.JOB_SEEKER, UserRole.CAREER_CONSULTANT, UserRole.SUPER_ADMIN] },
  { id: 'ai-studio', label: 'AI Studio', icon: Sparkles, roles: Object.values(UserRole) },
  { id: 'messages', label: 'Messages', icon: MessageSquare, roles: Object.values(UserRole) },
  { id: 'reports', label: 'Analytics & Reports', icon: BarChart3, roles: [UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER] },
  { id: 'admin-console', label: 'Admin Console', icon: Shield, roles: [UserRole.SUPER_ADMIN] },
  { id: 'profile', label: 'Profile & Privacy', icon: User, roles: Object.values(UserRole) },
  { id: 'architecture', label: 'API Blueprint', icon: Database, roles: Object.values(UserRole) },
];

export default function App() {
  const [user, setUser] = useState<CustomUser | null>(null);
  const [publicOverview, setPublicOverview] = useState<PublicOverview | null>(null);
  const [latestJobs, setLatestJobs] = useState<SearchJob[]>([]);
  const [activeView, setActiveView] = useState<string>('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
    tab?: 'resume' | 'match' | 'jd' | 'questions' | 'coach';
    resumeText?: string;
    targetRole?: string;
    jobText?: string;
  }>({});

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

  // Render public-only views (Homepage, Public Job Board, Public Architecture Blueprint)
  if (!user && activeView === 'home') {
    return (
      <>
        <PublicHomepage
          overview={publicOverview}
          latestJobs={latestJobs}
          onOpenAuth={(tab = 'login') => { setAuthTab(tab); setAuthOpen(true); }}
          onSearchJobs={(q, loc) => {
            setSearchInit({ q, loc, cat: '', jobId: null });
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

  if (!user && (activeView === 'public-jobs' || activeView === 'public-architecture')) {
    return (
      <div className="min-h-screen bg-[#f6f8fb] text-slate-900">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <button onClick={() => setActiveView('home')} className="text-lg font-bold tracking-tight font-display whitespace-nowrap shrink-0">
              JobConnect
            </button>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <button onClick={() => setActiveView('home')} className="hover:text-slate-900 whitespace-nowrap">Home</button>
              <button onClick={() => setActiveView('public-jobs')} className={activeView === 'public-jobs' ? 'text-blue-800 font-semibold whitespace-nowrap' : 'hover:text-slate-900 whitespace-nowrap'}>Jobs</button>
              <button onClick={() => setActiveView('public-architecture')} className={activeView === 'public-architecture' ? 'text-blue-800 font-semibold whitespace-nowrap' : 'hover:text-slate-900 whitespace-nowrap'}>Architecture</button>
            </nav>
            <button
              onClick={() => { setAuthTab('login'); setAuthOpen(true); }}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-6 py-8">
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

  // Authenticated Workspace Shell (RBAC-filtered sidebar)
  const visibleNav = user ? NAV_ITEMS.filter((item) => item.roles.includes(user.role)) : [];
  const resolveView = () => {
    if (activeView === 'admin-verifications') return 'admin-console';
    if (activeView === 'admin-jobs') return 'admin-console';
    if (activeView === 'admin-complaints') return 'admin-console';
    if (activeView === 'appointments') return 'guidance';
    return activeView;
  };
  const currentNavId = resolveView();
  const currentNavLabel = visibleNav.find((n) => n.id === currentNavId)?.label || 'Workspace';

  const adminInitialTab =
    activeView === 'admin-verifications'
      ? 'verifications'
      : activeView === 'admin-jobs'
      ? 'jobs'
      : activeView === 'admin-complaints'
      ? 'complaints'
      : 'users';

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-200 flex flex-col transition-transform lg:translate-x-0 lg:static lg:z-auto ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800 shrink-0">
          <button
            onClick={() => setActiveView('dashboard')}
            className="text-lg font-bold tracking-tight text-white font-display"
          >
            JobConnect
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
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {user && (
          <div className="p-4 border-t border-slate-800 space-y-3 shrink-0">
            <div className="px-2">
              <p className="text-sm font-semibold text-white truncate">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-slate-400 truncate">{ROLE_LABELS[user.role]}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Workspace Header */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-xs text-slate-500 truncate">
              <span className="hidden sm:inline">{user ? ROLE_LABELS[user.role] : 'Workspace'} / </span>
              <span className="font-semibold text-slate-900">{currentNavLabel}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 text-[10px] font-mono font-semibold bg-blue-800 text-white rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">Notifications</span>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-blue-800 hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto jc-scroll divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-xs text-slate-500 text-center">You are all caught up.</p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setNotifOpen(false);
                          if (n.linkView) setActiveView(n.linkView);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                          !n.isRead ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5 leading-snug">{n.body}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            <button
              onClick={() => setActiveView('profile')}
              className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-700 hover:text-slate-900 px-2 py-1.5 rounded-lg hover:bg-slate-100 whitespace-nowrap"
            >
              <span>{user?.firstName} {user?.lastName}</span>
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-5 sm:p-8 max-w-[1440px] w-full mx-auto">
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
            <AssessmentsView onToast={pushToast} />
          )}
          {user && currentNavId === 'resume-builder' && (
            <ResumeBuilderView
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
          {user && currentNavId === 'messages' && (
            <MessagesView user={user} onToast={pushToast} />
          )}
          {user && currentNavId === 'reports' && (
            <ReportsView onToast={pushToast} />
          )}
          {user && currentNavId === 'admin-console' && user.role === UserRole.SUPER_ADMIN && (
            <AdminConsoleView initialTab={adminInitialTab} onToast={pushToast} />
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
