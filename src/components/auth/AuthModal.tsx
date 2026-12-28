import React, { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { CustomUser, ROLE_LABELS, UserRole } from '../../types/models';
import { Modal } from '../ui/Primitives';

interface DemoAccount {
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  companyName: string | null;
}

export function AuthModal({
  open,
  initialTab = 'login',
  demoAccounts,
  onClose,
  onAuthenticated,
  onToast,
}: {
  open: boolean;
  initialTab?: 'login' | 'register' | 'forgot';
  demoAccounts: DemoAccount[];
  onClose: () => void;
  onAuthenticated: (token: string, user: CustomUser) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.JOB_SEEKER);
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Software & Cloud');
  const [location, setLocation] = useState('San Francisco, CA');

  React.useEffect(() => {
    setTab(initialTab);
    setError('');
    setInfoMsg('');
  }, [initialTab, open]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: CustomUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onAuthenticated(data.token, data.user);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: CustomUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail }),
      });
      onAuthenticated(data.token, data.user);
      onToast('success', `Signed in as ${data.user.firstName} ${data.user.lastName} (${ROLE_LABELS[data.user.role]}).`);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: CustomUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          firstName,
          lastName,
          role,
          companyName: role === UserRole.COMPANY_ADMIN ? companyName : undefined,
          industry: role === UserRole.COMPANY_ADMIN ? industry : undefined,
          location,
        }),
      });
      onAuthenticated(data.token, data.user);
      onToast('success', 'Account created! You can verify your email from the Profile page.');
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const data = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setInfoMsg(data.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        tab === 'login'
          ? 'Sign in to HireSmart AI'
          : tab === 'register'
          ? 'Create your HireSmart AI account'
          : 'Reset your password'
      }
      subtitle="JWT-authenticated workspace with strict role-based access control"
      size="lg"
    >
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#162447] rounded-xl mb-6 w-fit">
        <button
          onClick={() => { setTab('login'); setError(''); }}
          className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            tab === 'login' ? 'bg-white dark:bg-[#101B3D] text-[#101B3D] dark:text-white shadow-sm' : 'text-[#64748B] dark:text-slate-400 hover:text-[#101B3D] dark:hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          onClick={() => { setTab('register'); setError(''); }}
          className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            tab === 'register' ? 'bg-white dark:bg-[#101B3D] text-[#101B3D] dark:text-white shadow-sm' : 'text-[#64748B] dark:text-slate-400 hover:text-[#101B3D] dark:hover:text-white'
          }`}
        >
          Register
        </button>
        <button
          onClick={() => { setTab('forgot'); setError(''); }}
          className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            tab === 'forgot' ? 'bg-white dark:bg-[#101B3D] text-[#101B3D] dark:text-white shadow-sm' : 'text-[#64748B] dark:text-slate-400 hover:text-[#101B3D] dark:hover:text-white'
          }`}
        >
          Forgot Password
        </button>
      </div>

      {error && (
        <div className="mb-4 px-4 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}
      {infoMsg && (
        <div className="mb-4 px-4 py-2.5 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded-xl">
          {infoMsg}
        </div>
      )}

      {tab === 'login' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <form onSubmit={handleLogin} className="md:col-span-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#172033] dark:text-slate-200 mb-1">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4169E1]/25 focus:border-[#4169E1]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172033] dark:text-slate-200 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4169E1]/25 focus:border-[#4169E1]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-semibold text-white sh-btn-gradient rounded-xl disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Your session JWT is held strictly in memory and verified on every protected API endpoint.
            </p>
          </form>

          <div className="md:col-span-6 md:border-l md:border-slate-200 dark:md:border-[#203159] md:pl-6">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#101B3D] dark:text-white mb-3">
              <ShieldCheck className="w-4 h-4 text-[#4169E1] dark:text-[#22D3EE]" />
              Explore a seeded role workspace
            </div>
            <div className="space-y-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  disabled={loading}
                  onClick={() => handleDemoLogin(acc.email)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#203159] hover:border-[#4169E1] hover:bg-blue-50/40 dark:hover:bg-[#162447] transition-all flex items-center justify-between gap-2 group"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#101B3D] dark:text-white truncate">
                      {ROLE_LABELS[acc.role]}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                      {acc.firstName} {acc.lastName}
                      {acc.companyName ? ` · ${acc.companyName}` : ''}
                    </p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#4169E1] dark:group-hover:text-[#22D3EE] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'register' && (
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">First name</label>
              <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Last name</label>
              <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email address</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password (8+ characters)</label>
              <input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Account role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={UserRole.JOB_SEEKER}>Job Seeker</option>
                <option value={UserRole.COMPANY_ADMIN}>Company (Employer)</option>
                <option value={UserRole.CAREER_CONSULTANT}>Career Consultant</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
          </div>
          {role === UserRole.COMPANY_ADMIN && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Company name</label>
                <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Industry</label>
                <input value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
      )}

      {tab === 'forgot' && (
        <form onSubmit={handleForgot} className="space-y-4 max-w-md">
          <p className="text-xs text-slate-600 leading-relaxed">
            Enter the email associated with your account to queue a password reset token.
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email address</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <button type="submit" disabled={loading} className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-800 transition-colors">
            Request Reset Link
          </button>
        </form>
      )}
    </Modal>
  );
}
