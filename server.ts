import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  aiCareerCoachReply,
  analyzeResume,
  analyzeSkillGapWithCourses,
  computeExplainableRanking,
  detectSuspiciousJob,
  evaluateMockInterviewAnswer,
  generateCareerRoadmap,
  generateCoverLetter,
  generateInterviewQuestions,
  generateJobDescription,
  improveResumeSummary,
  matchCandidateToJob,
  predictSalaryRange,
} from './server/ai.ts';
import { genId, getDb, pushNotification, recordAudit, resetDbToSeed, saveDb } from './server/db.ts';
import {
  createRateLimiter,
  escapeCsvCell,
  extractBearerToken,
  hashPassword,
  isSafeHttpUrl,
  sanitizePublicUser,
  signJwt,
  verifyJwt,
  verifyPassword,
} from './server/security.ts';
import type { AuthedRequest } from './server/security.ts';
import {
  ApplicationStatus,
  EmploymentType,
  JobStatus,
  UserRole,
  VerificationStatus,
  WorkMode,
} from './src/types/models.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Security headers (skip X-Frame-Options so AI Studio preview iframe works seamlessly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const authLimiter = createRateLimiter(30, 60_000);
const aiLimiter = createRateLimiter(20, 60_000);

// ─────────────────────────────────────────────────────────────────────────────
// Auth Middleware & Helpers
// ─────────────────────────────────────────────────────────────────────────────

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const payload = verifyJwt(token);
  if (!payload) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.id === payload.sub);
  if (!user || !user.isActive) {
    res.status(403).json({ error: 'This account is inactive or suspended.' });
    return;
  }
  req.auth = {
    userId: user.id,
    role: user.role,
    email: user.email,
    companyId: user.companyId ?? null,
  };
  next();
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyJwt(token);
    if (payload) {
      const db = getDb();
      const user = db.users.find((u) => u.id === payload.sub && u.isActive);
      if (user) {
        req.auth = {
          userId: user.id,
          role: user.role,
          email: user.email,
          companyId: user.companyId ?? null,
        };
      }
    }
  }
  next();
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.auth.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

function getActor(req: AuthedRequest) {
  return {
    id: req.auth!.userId,
    email: req.auth!.email,
    role: req.auth!.role,
  };
}

const isCompanyStaff = (role: UserRole) =>
  role === UserRole.COMPANY_ADMIN || role === UserRole.HR_MANAGER || role === UserRole.RECRUITER;

// ─────────────────────────────────────────────────────────────────────────────
// Public Reference & Health Endpoints
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    backend: 'HireSmart AI Express REST API (Django DRF Contract Adapter)',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
  });
});

app.get('/api/public/overview', (_req, res) => {
  const db = getDb();
  const publishedJobs = db.jobs.filter((j) => j.status === JobStatus.PUBLISHED);
  const verifiedCompanies = db.companies.filter((c) => c.verificationStatus === VerificationStatus.VERIFIED);
  const hiredCount = db.applications.filter((a) => a.status === ApplicationStatus.SELECTED).length;

  const categories = db.categories.map((cat) => ({
    ...cat,
    openJobs: publishedJobs.filter((j) => j.categoryId === cat.id).length,
  }));

  const companies = db.companies.map((c) => {
    const revs = db.companyReviews.filter((r) => r.companyId === c.id);
    const avgRating = revs.length
      ? Number((revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1))
      : null;
    return {
      ...c,
      openJobs: publishedJobs.filter((j) => j.companyId === c.id).length,
      averageRating: avgRating,
      reviewCount: revs.length,
    };
  });

  res.json({
    stats: {
      activeJobs: publishedJobs.length,
      verifiedCompanies: verifiedCompanies.length,
      totalCandidates: db.users.filter((u) => u.role === UserRole.JOB_SEEKER).length,
      totalApplications: db.applications.length,
      successfulHires: hiredCount,
      careerArticles: db.articles.length,
    },
    categories,
    companies,
    articles: db.articles,
    faqs: db.faqs,
    announcements: db.announcements.filter((a) => a.isActive && a.audience === 'ALL'),
    demoAccounts: db.users
      .filter((u) => u.isDemoAccount)
      .map((u) => ({
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        companyName: db.companies.find((c) => c.id === u.companyId)?.name || null,
      })),
    maintenanceNotice: db.settings.maintenanceNotice,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// A. Authentication & Account Management
// ─────────────────────────────────────────────────────────────────────────────

const registerSchema = z.object({
  email: z.string().email().max(180),
  password: z.string().min(8).max(128),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  role: z.enum([UserRole.JOB_SEEKER, UserRole.COMPANY_ADMIN, UserRole.CAREER_CONSULTANT]),
  companyName: z.string().max(120).optional(),
  industry: z.string().max(100).optional(),
  location: z.string().max(120).optional(),
});

app.post('/api/auth/register', authLimiter, (req, res) => {
  const db = getDb();
  if (!db.settings.allowPublicRegistration) {
    res.status(403).json({ error: 'Public registration is currently disabled by an administrator.' });
    return;
  }
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required fields with a valid email and 8+ character password.' });
    return;
  }
  const { email, password, firstName, lastName, role, companyName, industry, location } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  let companyId: string | null = null;
  const now = new Date().toISOString();
  const userId = genId('usr');

  if (role === UserRole.COMPANY_ADMIN) {
    const cmpName = (companyName || `${firstName}'s Company`).trim();
    companyId = genId('cmp');
    db.companies.push({
      id: companyId,
      name: cmpName,
      slug: cmpName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      industry: industry || 'Technology & SaaS',
      size: '50–200 employees',
      location: location || 'Remote',
      headquarters: location || 'Remote',
      website: '',
      description: `${cmpName} is hiring on HireSmart AI.`,
      culture: 'Collaborative and growth-oriented.',
      foundedYear: new Date().getFullYear(),
      logoInitials: cmpName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      brandColor: '#1E3A8A',
      verificationStatus: VerificationStatus.PENDING,
      createdAt: now,
      updatedAt: now,
    });
    db.companyEmployees.push({
      id: genId('emp'),
      companyId,
      userId,
      jobTitle: 'Company Administrator',
      department: 'Executive',
      role: UserRole.COMPANY_ADMIN,
      joinedAt: now,
    });
  }

  const verificationToken = genId('vrf');
  const newUser = {
    id: userId,
    email: normalizedEmail,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    role,
    companyId,
    isActive: true,
    isEmailVerified: false,
    verificationToken,
    passwordHash: hashPassword(password),
    createdAt: now,
    updatedAt: now,
  };
  db.users.push(newUser);
  db.profiles.push({
    id: genId('prf'),
    userId,
    headline: role === UserRole.JOB_SEEKER ? 'Open to new opportunities' : '',
    bio: '',
    phone: '',
    location: location || '',
    experienceYears: 0,
    availability: 'Open to offers',
    preferredWorkMode: WorkMode.HYBRID,
    notificationPreferences: {
      jobAlerts: true,
      applicationUpdates: true,
      interviewReminders: true,
      adminAnnouncements: true,
      emailDigest: true,
    },
    privacySettings: {
      profileVisibleToRecruiters: true,
      showSalaryExpectation: false,
      allowDirectMessages: true,
    },
    updatedAt: now,
  });

  pushNotification(
    db,
    userId,
    'Welcome to HireSmart AI',
    'Complete your profile and verify your email address to unlock full platform capabilities.',
    'system',
    'profile'
  );
  recordAudit(db, { id: userId, email: normalizedEmail, role }, 'USER_REGISTERED', 'CustomUser', userId, `Registered new ${role} account.`);
  saveDb(db);

  const token = signJwt(newUser);
  res.status(201).json({
    token,
    user: sanitizePublicUser(newUser),
    verificationRequired: true,
    verificationTokenPreview: verificationToken,
  });
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  const parsed = z
    .object({ email: z.string().email(), password: z.string().min(1) })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email address and password.' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.trim().toLowerCase());
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (!user.isActive) {
    res.status(403).json({ error: 'Your account has been suspended. Contact support for assistance.' });
    return;
  }
  const token = signJwt(user);
  res.json({ token, user: sanitizePublicUser(user) });
});

// Explicit demo-account role sign-in for interactive evaluation (restricted solely to flagged preview accounts)
app.post('/api/auth/demo-login', authLimiter, (req, res) => {
  const parsed = z.object({ email: z.string().email() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid demo account selection.' });
    return;
  }
  const db = getDb();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === parsed.data.email.trim().toLowerCase() && u.isDemoAccount
  );
  if (!user) {
    res.status(404).json({ error: 'Demo account not found.' });
    return;
  }
  if (!user.isActive) {
    res.status(403).json({ error: 'This demo account is currently suspended.' });
    return;
  }
  const token = signJwt(user);
  res.json({ token, user: sanitizePublicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.auth!.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const company = user.companyId ? db.companies.find((c) => c.id === user.companyId) || null : null;
  res.json({ user: sanitizePublicUser(user), company });
});

app.post('/api/auth/verify-email', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.auth!.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  user.isEmailVerified = true;
  user.verificationToken = null;
  user.updatedAt = new Date().toISOString();
  recordAudit(db, getActor(req), 'EMAIL_VERIFIED', 'CustomUser', user.id, 'Verified account email address.');
  saveDb(db);
  res.json({ user: sanitizePublicUser(user), message: 'Email verified successfully.' });
});

app.post('/api/auth/forgot-password', authLimiter, (req, res) => {
  const parsed = z.object({ email: z.string().email() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid email address.' });
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.trim().toLowerCase());
  // Respond uniformly to avoid account enumeration
  if (user && !user.isDemoAccount) {
    user.passwordResetToken = genId('rst');
    saveDb(db);
  }
  res.json({
    message:
      'If an account matches that email, a password reset link has been queued. In this local preview, no outbound SMTP email is sent.',
  });
});

app.post('/api/auth/reset-password', authLimiter, (req, res) => {
  const parsed = z
    .object({ email: z.string().email(), token: z.string().min(4), newPassword: z.string().min(8) })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email, reset token, and 8+ character new password are required.' });
    return;
  }
  const db = getDb();
  const user = db.users.find(
    (u) =>
      u.email.toLowerCase() === parsed.data.email.trim().toLowerCase() &&
      u.passwordResetToken &&
      u.passwordResetToken === parsed.data.token
  );
  if (!user) {
    res.status(400).json({ error: 'Invalid or expired password reset token.' });
    return;
  }
  user.passwordHash = hashPassword(parsed.data.newPassword);
  user.passwordResetToken = null;
  user.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ message: 'Password updated successfully. You may now sign in.' });
});

// ─────────────────────────────────────────────────────────────────────────────
// B. Profile, Education, Experience, Skills, Certifications, Projects
// ─────────────────────────────────────────────────────────────────────────────

function computeProfileCompletion(db: ReturnType<typeof getDb>, userId: string): number {
  const user = db.users.find((u) => u.id === userId);
  const profile = db.profiles.find((p) => p.userId === userId);
  if (!user || !profile) return 0;
  let score = 0;
  if (user.firstName && user.lastName) score += 10;
  if (user.isEmailVerified) score += 10;
  if (profile.headline.trim()) score += 10;
  if (profile.bio.trim()) score += 10;
  if (profile.phone.trim() && profile.location.trim()) score += 10;
  if (profile.linkedinUrl || profile.portfolioUrl || profile.githubUrl) score += 10;
  if (db.educations.some((e) => e.userId === userId)) score += 10;
  if (db.experiences.some((e) => e.userId === userId)) score += 10;
  if (db.skills.filter((s) => s.userId === userId).length >= 3) score += 10;
  if (db.resumes.some((r) => r.userId === userId)) score += 10;
  return Math.min(100, score);
}

app.get('/api/profile/me', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.auth!.userId;
  const user = db.users.find((u) => u.id === userId);
  let profile = db.profiles.find((p) => p.userId === userId);
  if (!profile) {
    profile = {
      id: genId('prf'),
      userId,
      headline: '',
      bio: '',
      phone: '',
      location: '',
      experienceYears: 0,
      availability: 'Open to offers',
      preferredWorkMode: WorkMode.HYBRID,
      notificationPreferences: {
        jobAlerts: true,
        applicationUpdates: true,
        interviewReminders: true,
        adminAnnouncements: true,
        emailDigest: true,
      },
      privacySettings: {
        profileVisibleToRecruiters: true,
        showSalaryExpectation: false,
        allowDirectMessages: true,
      },
      updatedAt: new Date().toISOString(),
    };
    db.profiles.push(profile);
    saveDb(db);
  }
  res.json({
    user: user ? sanitizePublicUser(user) : null,
    profile,
    educations: db.educations.filter((e) => e.userId === userId),
    experiences: db.experiences.filter((e) => e.userId === userId),
    skills: db.skills.filter((s) => s.userId === userId),
    certifications: db.certifications.filter((c) => c.userId === userId),
    projects: db.projects.filter((p) => p.userId === userId),
    completionPercent: computeProfileCompletion(db, userId),
  });
});

app.put('/api/profile/me', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.auth!.userId;
  const user = db.users.find((u) => u.id === userId);
  const profile = db.profiles.find((p) => p.userId === userId);
  if (!user || !profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const { firstName, lastName, linkedinUrl, portfolioUrl, githubUrl } = req.body;
  if (!isSafeHttpUrl(linkedinUrl) || !isSafeHttpUrl(portfolioUrl) || !isSafeHttpUrl(githubUrl)) {
    res.status(400).json({ error: 'External links must start with http:// or https://.' });
    return;
  }

  if (typeof firstName === 'string' && firstName.trim()) user.firstName = firstName.trim().slice(0, 80);
  if (typeof lastName === 'string' && lastName.trim()) user.lastName = lastName.trim().slice(0, 80);
  user.updatedAt = new Date().toISOString();

  Object.assign(profile, {
    headline: typeof req.body.headline === 'string' ? req.body.headline.slice(0, 200) : profile.headline,
    bio: typeof req.body.bio === 'string' ? req.body.bio.slice(0, 2000) : profile.bio,
    phone: typeof req.body.phone === 'string' ? req.body.phone.slice(0, 40) : profile.phone,
    location: typeof req.body.location === 'string' ? req.body.location.slice(0, 120) : profile.location,
    experienceYears: Number.isFinite(Number(req.body.experienceYears)) ? Math.max(0, Number(req.body.experienceYears)) : profile.experienceYears,
    expectedSalary: typeof req.body.expectedSalary === 'string' ? req.body.expectedSalary.slice(0, 80) : profile.expectedSalary,
    linkedinUrl: typeof linkedinUrl === 'string' ? linkedinUrl.slice(0, 300) : profile.linkedinUrl,
    portfolioUrl: typeof portfolioUrl === 'string' ? portfolioUrl.slice(0, 300) : profile.portfolioUrl,
    githubUrl: typeof githubUrl === 'string' ? githubUrl.slice(0, 300) : profile.githubUrl,
    availability: typeof req.body.availability === 'string' ? req.body.availability.slice(0, 80) : profile.availability,
    preferredWorkMode: Object.values(WorkMode).includes(req.body.preferredWorkMode)
      ? req.body.preferredWorkMode
      : profile.preferredWorkMode,
    notificationPreferences: req.body.notificationPreferences
      ? { ...profile.notificationPreferences, ...req.body.notificationPreferences }
      : profile.notificationPreferences,
    privacySettings: req.body.privacySettings
      ? { ...profile.privacySettings, ...req.body.privacySettings }
      : profile.privacySettings,
    updatedAt: new Date().toISOString(),
  });
  saveDb(db);
  res.json({
    user: sanitizePublicUser(user),
    profile,
    completionPercent: computeProfileCompletion(db, userId),
  });
});

// Generic profile sub-collection CRUD (educations, experiences, skills, certifications, projects)
type ProfileCollectionKey = 'educations' | 'experiences' | 'skills' | 'certifications' | 'projects';
const allowedCollections: Record<string, { key: ProfileCollectionKey; prefix: string }> = {
  educations: { key: 'educations', prefix: 'edu' },
  experiences: { key: 'experiences', prefix: 'exp' },
  skills: { key: 'skills', prefix: 'skl' },
  certifications: { key: 'certifications', prefix: 'crt' },
  projects: { key: 'projects', prefix: 'prj' },
};

app.post('/api/profile/:collection', requireAuth, (req: AuthedRequest, res) => {
  const cfg = allowedCollections[req.params.collection];
  if (!cfg) {
    res.status(404).json({ error: 'Unknown profile section.' });
    return;
  }
  const db = getDb();
  const rawBody =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? (req.body as Record<string, unknown>)
      : {};
  const item: Record<string, unknown> = {
    ...rawBody,
    id: genId(cfg.prefix),
    userId: req.auth!.userId,
  };
  (db[cfg.key] as unknown as Array<Record<string, unknown>>).push(item);
  saveDb(db);
  res.status(201).json({ item, completionPercent: computeProfileCompletion(db, req.auth!.userId) });
});

app.delete('/api/profile/:collection/:id', requireAuth, (req: AuthedRequest, res) => {
  const cfg = allowedCollections[req.params.collection];
  if (!cfg) {
    res.status(404).json({ error: 'Unknown profile section.' });
    return;
  }
  const db = getDb();
  const list = db[cfg.key] as Array<{ id: string; userId: string }>;
  const idx = list.findIndex((i) => i.id === req.params.id && i.userId === req.auth!.userId);
  if (idx === -1) {
    res.status(404).json({ error: 'Record not found.' });
    return;
  }
  list.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: true, completionPercent: computeProfileCompletion(db, req.auth!.userId) });
});

// ─────────────────────────────────────────────────────────────────────────────
// C. Companies & Employees
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/companies', (_req, res) => {
  const db = getDb();
  const companies = db.companies.map((c) => ({
    ...c,
    openJobs: db.jobs.filter((j) => j.companyId === c.id && j.status === JobStatus.PUBLISHED).length,
    employeeCount: db.companyEmployees.filter((e) => e.companyId === c.id).length,
  }));
  res.json({ companies });
});

app.get('/api/companies/mine', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const companyId = req.auth!.companyId || (req.query.companyId as string) || db.companies[0]?.id;
  const company = db.companies.find((c) => c.id === companyId);
  if (!company) {
    res.status(404).json({ error: 'Company not found.' });
    return;
  }
  const employees = db.companyEmployees
    .filter((e) => e.companyId === company.id)
    .map((e) => ({
      ...e,
      user: sanitizePublicUser(db.users.find((u) => u.id === e.userId)!),
    }))
    .filter((e) => Boolean(e.user));
  const verifications = db.verifications.filter((v) => v.companyId === company.id);
  const companyJobs = db.jobs.filter((j) => j.companyId === company.id);
  const jobIds = new Set(companyJobs.map((j) => j.id));
  const apps = db.applications.filter((a) => jobIds.has(a.jobId));

  res.json({
    company,
    employees,
    verifications,
    metrics: {
      activeJobs: companyJobs.filter((j) => j.status === JobStatus.PUBLISHED).length,
      totalApplications: apps.length,
      shortlisted: apps.filter((a) => a.status === ApplicationStatus.SHORTLISTED).length,
      interviews: db.interviews.filter((i) => i.companyId === company.id && i.status === 'Scheduled').length,
      hires: apps.filter((a) => a.status === ApplicationStatus.SELECTED).length,
    },
  });
});

app.put('/api/companies/:id', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  if (req.auth!.role !== UserRole.SUPER_ADMIN && req.auth!.companyId !== req.params.id) {
    res.status(403).json({ error: 'You may only update your own company profile.' });
    return;
  }
  const company = db.companies.find((c) => c.id === req.params.id);
  if (!company) {
    res.status(404).json({ error: 'Company not found.' });
    return;
  }
  if (!isSafeHttpUrl(req.body.website)) {
    res.status(400).json({ error: 'Website must start with http:// or https://.' });
    return;
  }
  Object.assign(company, {
    name: typeof req.body.name === 'string' && req.body.name.trim() ? req.body.name.trim() : company.name,
    industry: typeof req.body.industry === 'string' ? req.body.industry : company.industry,
    size: typeof req.body.size === 'string' ? req.body.size : company.size,
    location: typeof req.body.location === 'string' ? req.body.location : company.location,
    headquarters: typeof req.body.headquarters === 'string' ? req.body.headquarters : company.headquarters,
    website: typeof req.body.website === 'string' ? req.body.website : company.website,
    description: typeof req.body.description === 'string' ? req.body.description : company.description,
    culture: typeof req.body.culture === 'string' ? req.body.culture : company.culture,
    updatedAt: new Date().toISOString(),
  });
  recordAudit(db, getActor(req), 'COMPANY_UPDATED', 'Company', company.id, `Updated company profile for ${company.name}.`);
  saveDb(db);
  res.json({ company });
});

app.post('/api/companies/:id/employees', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  if (req.auth!.role !== UserRole.SUPER_ADMIN && req.auth!.companyId !== req.params.id) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  const parsed = z
    .object({
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      email: z.string().email(),
      jobTitle: z.string().min(1),
      department: z.string().min(1),
      role: z.enum([UserRole.HR_MANAGER, UserRole.RECRUITER]),
      password: z.string().min(8),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'All employee fields and an 8+ character temporary password are required.' });
    return;
  }
  const normEmail = parsed.data.email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const now = new Date().toISOString();
  const userId = genId('usr');
  const newUser = {
    id: userId,
    email: normEmail,
    firstName: parsed.data.firstName.trim(),
    lastName: parsed.data.lastName.trim(),
    role: parsed.data.role,
    companyId: req.params.id,
    isActive: true,
    isEmailVerified: true,
    passwordHash: hashPassword(parsed.data.password),
    createdAt: now,
    updatedAt: now,
  };
  db.users.push(newUser);
  const employee = {
    id: genId('emp'),
    companyId: req.params.id,
    userId,
    jobTitle: parsed.data.jobTitle.trim(),
    department: parsed.data.department.trim(),
    role: parsed.data.role,
    joinedAt: now,
  };
  db.companyEmployees.push(employee);
  recordAudit(db, getActor(req), 'EMPLOYEE_ADDED', 'CompanyEmployee', employee.id, `Added ${normEmail} as ${parsed.data.role}.`);
  saveDb(db);
  res.status(201).json({ employee: { ...employee, user: sanitizePublicUser(newUser) } });
});

app.post('/api/companies/:id/verifications', requireAuth, requireRoles(UserRole.COMPANY_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  if (req.auth!.companyId !== req.params.id) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  const parsed = z.object({
    registrationNumber: z.string().min(3).max(80),
    taxDocumentName: z.string().min(3).max(160),
    notes: z.string().max(600).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Registration number and document filename are required.' });
    return;
  }
  const now = new Date().toISOString();
  const ver = {
    id: genId('ver'),
    companyId: req.params.id,
    submittedByUserId: req.auth!.userId,
    registrationNumber: parsed.data.registrationNumber.trim(),
    taxDocumentName: parsed.data.taxDocumentName.trim(),
    notes: parsed.data.notes?.trim() || '',
    status: VerificationStatus.PENDING,
    createdAt: now,
    updatedAt: now,
  };
  db.verifications.unshift(ver);
  const admins = db.users.filter((u) => u.role === UserRole.SUPER_ADMIN);
  for (const a of admins) {
    pushNotification(db, a.id, 'Company Verification Submitted', `New verification documents submitted for review.`, 'system', 'admin-verifications');
  }
  saveDb(db);
  res.status(201).json({ verification: ver });
});

// ─────────────────────────────────────────────────────────────────────────────
// D & E. Jobs Search, CRUD & Saved Jobs
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/jobs', optionalAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const {
    q = '',
    location = '',
    categoryId = '',
    workMode = '',
    employmentType = '',
    minSalary = '',
    maxExperience = '',
    skill = '',
    sort = 'newest',
    page = '1',
    pageSize = '10',
    scope = 'public',
  } = req.query as Record<string, string>;

  let list = [...db.jobs];

  // Enforce scope visibility
  if (scope === 'manage' && req.auth) {
    if (req.auth.role === UserRole.SUPER_ADMIN) {
      // see all
    } else if (isCompanyStaff(req.auth.role) && req.auth.companyId) {
      list = list.filter((j) => j.companyId === req.auth!.companyId);
    } else {
      list = list.filter((j) => j.status === JobStatus.PUBLISHED);
    }
  } else {
    list = list.filter((j) => j.status === JobStatus.PUBLISHED);
  }

  const kw = q.trim().toLowerCase();
  if (kw) {
    list = list.filter((j) => {
      const cmp = db.companies.find((c) => c.id === j.companyId);
      return (
        j.title.toLowerCase().includes(kw) ||
        j.description.toLowerCase().includes(kw) ||
        j.skills.some((s) => s.toLowerCase().includes(kw)) ||
        (cmp?.name.toLowerCase().includes(kw) ?? false)
      );
    });
  }
  if (location.trim()) {
    const loc = location.trim().toLowerCase();
    list = list.filter((j) => j.location.toLowerCase().includes(loc));
  }
  if (categoryId) list = list.filter((j) => j.categoryId === categoryId);
  if (workMode) list = list.filter((j) => j.workMode === workMode);
  if (employmentType) list = list.filter((j) => j.employmentType === employmentType);
  if (minSalary) list = list.filter((j) => j.salaryMax >= Number(minSalary));
  if (maxExperience) list = list.filter((j) => j.experienceMin <= Number(maxExperience));
  if (skill.trim()) {
    const sk = skill.trim().toLowerCase();
    list = list.filter((j) => j.skills.some((s) => s.toLowerCase().includes(sk)));
  }

  if (sort === 'salary_desc') list.sort((a, b) => b.salaryMax - a.salaryMax);
  else if (sort === 'popular') list.sort((a, b) => b.viewsCount - a.viewsCount);
  else list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const total = list.length;
  const p = Math.max(1, Number(page) || 1);
  const ps = Math.min(50, Math.max(1, Number(pageSize) || 10));
  const paged = list.slice((p - 1) * ps, p * ps);

  const savedIds = req.auth
    ? new Set(db.savedJobs.filter((s) => s.userId === req.auth!.userId).map((s) => s.jobId))
    : new Set<string>();
  const myAppsMap = new Map<string, ApplicationStatus>();
  if (req.auth) {
    db.applications
      .filter((a) => a.applicantId === req.auth!.userId)
      .forEach((a) => myAppsMap.set(a.jobId, a.status));
  }

  const enriched = paged.map((j) => ({
    ...j,
    company: db.companies.find((c) => c.id === j.companyId) || null,
    category: db.categories.find((c) => c.id === j.categoryId) || null,
    applicationCount: db.applications.filter((a) => a.jobId === j.id).length,
    isSaved: savedIds.has(j.id),
    myApplicationStatus: myAppsMap.get(j.id) || null,
  }));

  res.json({
    jobs: enriched,
    total,
    page: p,
    pageSize: ps,
    totalPages: Math.max(1, Math.ceil(total / ps)),
    categories: db.categories,
  });
});

app.get('/api/jobs/recommended', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const userSkills = db.skills
    .filter((s) => s.userId === req.auth!.userId)
    .map((s) => s.name.toLowerCase());
  const appliedIds = new Set(
    db.applications.filter((a) => a.applicantId === req.auth!.userId).map((a) => a.jobId)
  );
  const savedIds = new Set(
    db.savedJobs.filter((s) => s.userId === req.auth!.userId).map((s) => s.jobId)
  );

  const ranked = db.jobs
    .filter((j) => j.status === JobStatus.PUBLISHED)
    .map((j) => {
      const matched = j.skills.filter((sk) =>
        userSkills.some((us) => us.includes(sk.toLowerCase()) || sk.toLowerCase().includes(us))
      );
      const overlapPct = j.skills.length ? Math.round((matched.length / j.skills.length) * 100) : 0;
      return {
        ...j,
        company: db.companies.find((c) => c.id === j.companyId) || null,
        category: db.categories.find((c) => c.id === j.categoryId) || null,
        matchedSkills: matched,
        overlapPct,
        isSaved: savedIds.has(j.id),
        myApplicationStatus: appliedIds.has(j.id)
          ? db.applications.find((a) => a.jobId === j.id && a.applicantId === req.auth!.userId)?.status
          : null,
      };
    })
    .sort((a, b) => b.overlapPct - a.overlapPct)
    .slice(0, 6);

  res.json({ jobs: ranked });
});

app.post('/api/jobs/:id/view', (req, res) => {
  const db = getDb();
  const job = db.jobs.find((j) => j.id === req.params.id);
  if (job) {
    job.viewsCount += 1;
    saveDb(db);
  }
  res.json({ ok: true });
});

const createJobSchema = z.object({
  title: z.string().min(3).max(160),
  categoryId: z.string().min(1),
  location: z.string().min(2).max(120),
  workMode: z.nativeEnum(WorkMode),
  employmentType: z.nativeEnum(EmploymentType),
  salaryMin: z.number().min(0),
  salaryMax: z.number().min(0),
  experienceMin: z.number().min(0).max(30),
  experienceMax: z.number().min(0).max(35),
  openings: z.number().min(1).max(100).optional(),
  deadline: z.string().min(4),
  description: z.string().min(20),
  responsibilities: z.array(z.string()).optional(),
  qualifications: z.array(z.string()).optional(),
  skills: z.array(z.string()).min(1),
  benefits: z.array(z.string()).optional(),
  status: z.nativeEnum(JobStatus).optional(),
});

app.post('/api/jobs', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide complete job details including title, description, salary, deadline, and at least one skill.' });
    return;
  }
  const db = getDb();
  const companyId = req.auth!.role === UserRole.SUPER_ADMIN
    ? (req.body.companyId || db.companies[0].id)
    : req.auth!.companyId;
  if (!companyId) {
    res.status(400).json({ error: 'Your account must be linked to a company to post jobs.' });
    return;
  }
  const now = new Date().toISOString();
  const requestedStatus = parsed.data.status || JobStatus.PUBLISHED;
  const finalStatus =
    req.auth!.role !== UserRole.SUPER_ADMIN && db.settings.requireJobModeration && requestedStatus === JobStatus.PUBLISHED
      ? JobStatus.PENDING_REVIEW
      : requestedStatus;

  const job = {
    id: genId('job'),
    companyId,
    categoryId: parsed.data.categoryId,
    createdByUserId: req.auth!.userId,
    title: parsed.data.title.trim(),
    location: parsed.data.location.trim(),
    workMode: parsed.data.workMode,
    employmentType: parsed.data.employmentType,
    salaryMin: parsed.data.salaryMin,
    salaryMax: Math.max(parsed.data.salaryMin, parsed.data.salaryMax),
    currency: db.settings.defaultCurrency || 'USD',
    experienceMin: parsed.data.experienceMin,
    experienceMax: Math.max(parsed.data.experienceMin, parsed.data.experienceMax),
    description: parsed.data.description.trim(),
    responsibilities: parsed.data.responsibilities?.filter(Boolean) || [],
    qualifications: parsed.data.qualifications?.filter(Boolean) || [],
    skills: parsed.data.skills.map((s) => s.trim()).filter(Boolean),
    benefits: parsed.data.benefits?.filter(Boolean) || [],
    deadline: parsed.data.deadline,
    status: finalStatus,
    viewsCount: 0,
    openings: parsed.data.openings || 1,
    isFeatured: false,
    createdAt: now,
    updatedAt: now,
  };
  db.jobs.unshift(job);
  recordAudit(db, getActor(req), 'JOB_CREATED', 'Job', job.id, `Created "${job.title}" (${finalStatus}).`);
  if (finalStatus === JobStatus.PENDING_REVIEW) {
    db.users
      .filter((u) => u.role === UserRole.SUPER_ADMIN)
      .forEach((a) =>
        pushNotification(db, a.id, 'Job Awaiting Moderation', `"${job.title}" requires moderation approval.`, 'system', 'admin-jobs')
      );
  }
  saveDb(db);
  res.status(201).json({ job, moderationPending: finalStatus === JobStatus.PENDING_REVIEW });
});

app.put('/api/jobs/:id', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const job = db.jobs.find((j) => j.id === req.params.id);
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  if (req.auth!.role !== UserRole.SUPER_ADMIN && job.companyId !== req.auth!.companyId) {
    res.status(403).json({ error: 'You may only edit vacancies belonging to your company.' });
    return;
  }
  Object.assign(job, {
    title: typeof req.body.title === 'string' && req.body.title.trim() ? req.body.title.trim() : job.title,
    location: typeof req.body.location === 'string' ? req.body.location.trim() : job.location,
    workMode: Object.values(WorkMode).includes(req.body.workMode) ? req.body.workMode : job.workMode,
    employmentType: Object.values(EmploymentType).includes(req.body.employmentType) ? req.body.employmentType : job.employmentType,
    salaryMin: Number.isFinite(Number(req.body.salaryMin)) ? Number(req.body.salaryMin) : job.salaryMin,
    salaryMax: Number.isFinite(Number(req.body.salaryMax)) ? Number(req.body.salaryMax) : job.salaryMax,
    description: typeof req.body.description === 'string' ? req.body.description.trim() : job.description,
    skills: Array.isArray(req.body.skills) ? req.body.skills.filter(Boolean) : job.skills,
    deadline: typeof req.body.deadline === 'string' ? req.body.deadline : job.deadline,
    status: Object.values(JobStatus).includes(req.body.status) ? req.body.status : job.status,
    updatedAt: new Date().toISOString(),
  });
  recordAudit(db, getActor(req), 'JOB_UPDATED', 'Job', job.id, `Updated "${job.title}" (${job.status}).`);
  saveDb(db);
  res.json({ job });
});

app.delete('/api/jobs/:id', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const idx = db.jobs.findIndex((j) => j.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  const job = db.jobs[idx];
  if (req.auth!.role !== UserRole.SUPER_ADMIN && job.companyId !== req.auth!.companyId) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  db.jobs.splice(idx, 1);
  recordAudit(db, getActor(req), 'JOB_DELETED', 'Job', job.id, `Deleted vacancy "${job.title}".`);
  saveDb(db);
  res.json({ deleted: true });
});

app.get('/api/saved-jobs', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const items = db.savedJobs
    .filter((s) => s.userId === req.auth!.userId)
    .map((s) => {
      const job = db.jobs.find((j) => j.id === s.jobId);
      if (!job) return null;
      return {
        ...s,
        job: {
          ...job,
          company: db.companies.find((c) => c.id === job.companyId) || null,
          category: db.categories.find((c) => c.id === job.categoryId) || null,
          isSaved: true,
        },
      };
    })
    .filter(Boolean);
  res.json({ savedJobs: items });
});

app.post('/api/saved-jobs/toggle', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const { jobId } = req.body;
  if (!db.jobs.some((j) => j.id === jobId)) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  const idx = db.savedJobs.findIndex((s) => s.userId === req.auth!.userId && s.jobId === jobId);
  if (idx >= 0) {
    db.savedJobs.splice(idx, 1);
    saveDb(db);
    res.json({ saved: false });
    return;
  }
  db.savedJobs.push({ id: genId('sav'), userId: req.auth!.userId, jobId, createdAt: new Date().toISOString() });
  saveDb(db);
  res.json({ saved: true });
});

// ─────────────────────────────────────────────────────────────────────────────
// F & G. Applications & Applicant Tracking System (ATS Pipeline)
// ─────────────────────────────────────────────────────────────────────────────

function enrichApplication(db: ReturnType<typeof getDb>, appRec: (typeof db.applications)[number]) {
  const job = db.jobs.find((j) => j.id === appRec.jobId) || null;
  const company = job ? db.companies.find((c) => c.id === job.companyId) || null : null;
  const applicantUser = db.users.find((u) => u.id === appRec.applicantId);
  const applicantProfile = db.profiles.find((p) => p.userId === appRec.applicantId) || null;
  const applicantSkills = db.skills.filter((s) => s.userId === appRec.applicantId);
  const resume = appRec.resumeId
    ? db.resumes.find((r) => r.id === appRec.resumeId) || null
    : db.resumes.find((r) => r.userId === appRec.applicantId && r.isPrimary) || null;
  const history = db.statusHistory
    .filter((h) => h.applicationId === appRec.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    ...appRec,
    job,
    company,
    applicant: applicantUser ? sanitizePublicUser(applicantUser) : null,
    applicantProfile,
    applicantSkills,
    resume,
    history,
  };
}

app.get('/api/applications', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  let list = [...db.applications];
  if (req.auth!.role === UserRole.JOB_SEEKER) {
    list = list.filter((a) => a.applicantId === req.auth!.userId);
  } else if (isCompanyStaff(req.auth!.role)) {
    const companyJobIds = new Set(db.jobs.filter((j) => j.companyId === req.auth!.companyId).map((j) => j.id));
    list = list.filter((a) => companyJobIds.has(a.jobId));
  } else if (req.auth!.role === UserRole.CAREER_CONSULTANT) {
    res.status(403).json({ error: 'Career consultants cannot access private employer ATS pipelines.' });
    return;
  }
  const enriched = list
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map((a) => enrichApplication(db, a));
  res.json({ applications: enriched });
});

app.post('/api/applications', requireAuth, requireRoles(UserRole.JOB_SEEKER), (req: AuthedRequest, res) => {
  const db = getDb();
  const parsed = z.object({
    jobId: z.string().min(1),
    resumeId: z.string().optional(),
    coverLetter: z.string().min(20).max(4000),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Select a valid job and provide a cover letter (at least 20 characters).' });
    return;
  }
  const job = db.jobs.find((j) => j.id === parsed.data.jobId && j.status === JobStatus.PUBLISHED);
  if (!job) {
    res.status(404).json({ error: 'This job posting is no longer accepting applications.' });
    return;
  }
  const duplicate = db.applications.find(
    (a) => a.jobId === job.id && a.applicantId === req.auth!.userId && a.status !== ApplicationStatus.WITHDRAWN
  );
  if (duplicate) {
    res.status(409).json({ error: 'You have already applied for this position.' });
    return;
  }
  const now = new Date().toISOString();
  const recruiter = db.users.find((u) => u.companyId === job.companyId && u.role === UserRole.RECRUITER);
  const newApp = {
    id: genId('app'),
    jobId: job.id,
    applicantId: req.auth!.userId,
    resumeId: parsed.data.resumeId,
    assignedRecruiterId: recruiter?.id,
    coverLetter: parsed.data.coverLetter.trim(),
    status: ApplicationStatus.APPLIED,
    score: 0,
    recruiterNotes: '',
    appliedAt: now,
    updatedAt: now,
  };
  db.applications.unshift(newApp);
  db.statusHistory.unshift({
    id: genId('hst'),
    applicationId: newApp.id,
    fromStatus: null,
    toStatus: ApplicationStatus.APPLIED,
    changedByUserId: req.auth!.userId,
    note: 'Application submitted online.',
    createdAt: now,
  });
  pushNotification(
    db,
    req.auth!.userId,
    'Application Submitted',
    `Your application for ${job.title} has been received.`,
    'application',
    'applications'
  );
  db.users
    .filter((u) => u.companyId === job.companyId && (u.role === UserRole.HR_MANAGER || u.role === UserRole.RECRUITER))
    .forEach((staff) =>
      pushNotification(
        db,
        staff.id,
        'New Candidate Application',
        `${req.auth!.email} applied for ${job.title}.`,
        'application',
        'pipeline'
      )
    );
  recordAudit(db, getActor(req), 'APPLICATION_SUBMITTED', 'JobApplication', newApp.id, `Applied to ${job.title}.`);
  saveDb(db);
  res.status(201).json({ application: enrichApplication(db, newApp) });
});

app.patch('/api/applications/:id/stage', requireAuth, requireRoles(UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const appRec = db.applications.find((a) => a.id === req.params.id);
  if (!appRec) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  const job = db.jobs.find((j) => j.id === appRec.jobId);
  if (req.auth!.role !== UserRole.SUPER_ADMIN && job?.companyId !== req.auth!.companyId) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  const { status, score, recruiterNotes, note } = req.body;
  const prevStatus = appRec.status;
  const now = new Date().toISOString();

  if (status && Object.values(ApplicationStatus).includes(status) && status !== prevStatus) {
    appRec.status = status;
    db.statusHistory.unshift({
      id: genId('hst'),
      applicationId: appRec.id,
      fromStatus: prevStatus,
      toStatus: status,
      changedByUserId: req.auth!.userId,
      note: typeof note === 'string' && note.trim() ? note.trim() : `Moved to ${status}.`,
      createdAt: now,
    });
    pushNotification(
      db,
      appRec.applicantId,
      'Application Status Updated',
      `Your application for ${job?.title || 'a position'} is now ${status.replace('_', ' ')}.`,
      'application',
      'applications'
    );
  }
  if (typeof score === 'number' && score >= 0 && score <= 100) appRec.score = Math.round(score);
  if (typeof recruiterNotes === 'string') appRec.recruiterNotes = recruiterNotes.slice(0, 2000);
  appRec.updatedAt = now;
  recordAudit(db, getActor(req), 'APPLICATION_UPDATED', 'JobApplication', appRec.id, `Updated application stage (${appRec.status}) / score (${appRec.score}).`);
  saveDb(db);
  res.json({ application: enrichApplication(db, appRec) });
});

app.post('/api/applications/bulk-stage', requireAuth, requireRoles(UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = z.object({
    ids: z.array(z.string()).min(1).max(50),
    status: z.nativeEnum(ApplicationStatus),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Select at least one candidate and a target stage.' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  let updated = 0;
  for (const id of parsed.data.ids) {
    const appRec = db.applications.find((a) => a.id === id);
    if (!appRec) continue;
    const job = db.jobs.find((j) => j.id === appRec.jobId);
    if (req.auth!.role !== UserRole.SUPER_ADMIN && job?.companyId !== req.auth!.companyId) continue;
    const prev = appRec.status;
    appRec.status = parsed.data.status;
    appRec.updatedAt = now;
    db.statusHistory.unshift({
      id: genId('hst'),
      applicationId: appRec.id,
      fromStatus: prev,
      toStatus: parsed.data.status,
      changedByUserId: req.auth!.userId,
      note: 'Bulk stage update.',
      createdAt: now,
    });
    updated++;
  }
  saveDb(db);
  res.json({ updated });
});

app.post('/api/applications/:id/withdraw', requireAuth, requireRoles(UserRole.JOB_SEEKER), (req: AuthedRequest, res) => {
  const db = getDb();
  const appRec = db.applications.find((a) => a.id === req.params.id && a.applicantId === req.auth!.userId);
  if (!appRec) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  const prev = appRec.status;
  appRec.status = ApplicationStatus.WITHDRAWN;
  appRec.updatedAt = new Date().toISOString();
  db.statusHistory.unshift({
    id: genId('hst'),
    applicationId: appRec.id,
    fromStatus: prev,
    toStatus: ApplicationStatus.WITHDRAWN,
    changedByUserId: req.auth!.userId,
    note: 'Withdrawn by candidate.',
    createdAt: appRec.updatedAt,
  });
  saveDb(db);
  res.json({ application: enrichApplication(db, appRec) });
});

// ─────────────────────────────────────────────────────────────────────────────
// H. Interviews & Feedback
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/interviews', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  let list = [...db.interviews];
  if (req.auth!.role === UserRole.JOB_SEEKER) {
    list = list.filter((i) => i.candidateId === req.auth!.userId);
  } else if (isCompanyStaff(req.auth!.role)) {
    list = list.filter((i) => i.companyId === req.auth!.companyId);
  } else if (req.auth!.role !== UserRole.SUPER_ADMIN) {
    list = [];
  }
  const enriched = list
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .map((i) => ({
      ...i,
      job: db.jobs.find((j) => j.id === i.jobId) || null,
      company: db.companies.find((c) => c.id === i.companyId) || null,
      candidate: sanitizePublicUser(db.users.find((u) => u.id === i.candidateId)!),
      interviewer: sanitizePublicUser(db.users.find((u) => u.id === i.interviewerId)!),
      feedbacks: db.interviewFeedbacks.filter((f) => f.interviewId === i.id),
    }));
  res.json({ interviews: enriched });
});

app.post('/api/interviews', requireAuth, requireRoles(UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = z.object({
    applicationId: z.string().min(1),
    round: z.enum(['Screening', 'Technical', 'System Design', 'HR Round', 'Final Executive']),
    scheduledAt: z.string().min(4),
    durationMinutes: z.number().min(15).max(240),
    meetingLink: z.string().max(300).optional(),
    locationType: z.enum(['Online', 'On-site']),
    notes: z.string().max(1000).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide application, round, date/time, and duration.' });
    return;
  }
  if (!isSafeHttpUrl(parsed.data.meetingLink)) {
    res.status(400).json({ error: 'Meeting link must start with https:// or http://.' });
    return;
  }
  const db = getDb();
  const appRec = db.applications.find((a) => a.id === parsed.data.applicationId);
  if (!appRec) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  const job = db.jobs.find((j) => j.id === appRec.jobId)!;
  if (req.auth!.role !== UserRole.SUPER_ADMIN && job.companyId !== req.auth!.companyId) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  const now = new Date().toISOString();
  const interview = {
    id: genId('int'),
    applicationId: appRec.id,
    jobId: job.id,
    candidateId: appRec.applicantId,
    interviewerId: req.auth!.userId,
    companyId: job.companyId,
    round: parsed.data.round,
    scheduledAt: parsed.data.scheduledAt,
    durationMinutes: parsed.data.durationMinutes,
    meetingLink: parsed.data.meetingLink || 'https://meet.jobconnect.io/session',
    locationType: parsed.data.locationType,
    status: 'Scheduled' as const,
    notes: parsed.data.notes || '',
    createdAt: now,
    updatedAt: now,
  };
  db.interviews.unshift(interview);
  appRec.status = ApplicationStatus.INTERVIEW_SCHEDULED;
  appRec.updatedAt = now;
  db.statusHistory.unshift({
    id: genId('hst'),
    applicationId: appRec.id,
    fromStatus: ApplicationStatus.SHORTLISTED,
    toStatus: ApplicationStatus.INTERVIEW_SCHEDULED,
    changedByUserId: req.auth!.userId,
    note: `Scheduled ${interview.round} interview.`,
    createdAt: now,
  });
  pushNotification(
    db,
    appRec.applicantId,
    `${interview.round} Interview Scheduled`,
    `Interview for ${job.title} scheduled for ${new Date(interview.scheduledAt).toLocaleString()}.`,
    'interview',
    'interviews'
  );
  recordAudit(db, getActor(req), 'INTERVIEW_SCHEDULED', 'Interview', interview.id, `Scheduled ${interview.round} for ${job.title}.`);
  saveDb(db);
  res.status(201).json({ interview });
});

app.post('/api/interviews/:id/feedback', requireAuth, requireRoles(UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = z.object({
    technicalScore: z.number().min(1).max(5),
    communicationScore: z.number().min(1).max(5),
    problemSolvingScore: z.number().min(1).max(5),
    recommendation: z.enum(['Strong Hire', 'Hire', 'Hold', 'No Hire']),
    comments: z.string().min(5).max(2000),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Complete all evaluation scores and comments.' });
    return;
  }
  const db = getDb();
  const interview = db.interviews.find((i) => i.id === req.params.id);
  if (!interview) {
    res.status(404).json({ error: 'Interview not found.' });
    return;
  }
  if (req.auth!.role !== UserRole.SUPER_ADMIN && interview.companyId !== req.auth!.companyId) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  const fbk = {
    id: genId('fbk'),
    interviewId: interview.id,
    interviewerId: req.auth!.userId,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };
  db.interviewFeedbacks.push(fbk);
  interview.status = 'Completed';
  interview.updatedAt = fbk.createdAt;
  saveDb(db);
  res.status(201).json({ feedback: fbk });
});

app.patch('/api/interviews/:id', requireAuth, requireRoles(UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.COMPANY_ADMIN, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const interview = db.interviews.find((i) => i.id === req.params.id);
  if (!interview) {
    res.status(404).json({ error: 'Interview not found.' });
    return;
  }
  if (req.auth!.role !== UserRole.SUPER_ADMIN && interview.companyId !== req.auth!.companyId) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  if (typeof req.body.scheduledAt === 'string') {
    interview.scheduledAt = req.body.scheduledAt;
    interview.status = 'Rescheduled';
  }
  if (req.body.status) interview.status = req.body.status;
  interview.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ interview });
});

// ─────────────────────────────────────────────────────────────────────────────
// I. Online Assessments
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/assessments', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const assessments = db.assessments.map((a) => {
    const qs = db.assessmentQuestions.filter((q) => q.assessmentId === a.id);
    const myResults = db.assessmentResults.filter((r) => r.assessmentId === a.id && r.userId === req.auth!.userId);
    const allResultsCount = db.assessmentResults.filter((r) => r.assessmentId === a.id).length;
    return {
      ...a,
      questionCount: qs.length,
      myBestScore: myResults.length ? Math.max(...myResults.map((r) => r.scorePercent)) : null,
      myResults,
      attemptsCount: allResultsCount,
    };
  });
  res.json({ assessments });
});

app.post('/api/assessments', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = z.object({
    title: z.string().min(4).max(140),
    category: z.enum(['Technical MCQ', 'System Design', 'Aptitude', 'SQL & Backend']),
    description: z.string().min(10).max(600),
    durationMinutes: z.number().int().min(5).max(120),
    passingScore: z.number().int().min(10).max(100),
    difficulty: z.enum(['Entry', 'Intermediate', 'Senior']),
    randomizeQuestions: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Complete all assessment fields with valid numeric bounds.' });
    return;
  }
  const db = getDb();
  const assessment = {
    id: genId('asm'),
    ...parsed.data,
    randomizeQuestions: Boolean(parsed.data.randomizeQuestions),
    createdByUserId: req.auth!.userId,
    createdAt: new Date().toISOString(),
  };
  db.assessments.unshift(assessment);
  recordAudit(db, getActor(req), 'ASSESSMENT_CREATED', 'Assessment', assessment.id, `Created assessment "${assessment.title}".`);
  saveDb(db);
  res.status(201).json({ assessment });
});

app.post('/api/assessments/:id/questions', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = z.object({
    prompt: z.string().min(8).max(600),
    options: z.array(z.string().min(1).max(240)).min(2).max(6),
    correctIndex: z.number().int().min(0).max(5),
    explanation: z.string().min(4).max(600),
    points: z.number().int().min(1).max(50),
    difficulty: z.enum(['Entry', 'Intermediate', 'Senior']).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a prompt, 2–6 options, valid correct index, points, and explanation.' });
    return;
  }
  if (parsed.data.correctIndex >= parsed.data.options.length) {
    res.status(400).json({ error: 'Correct option index is out of range.' });
    return;
  }
  const db = getDb();
  const assessment = db.assessments.find((a) => a.id === req.params.id);
  if (!assessment) {
    res.status(404).json({ error: 'Assessment not found.' });
    return;
  }
  const question = {
    id: genId('aq'),
    assessmentId: assessment.id,
    ...parsed.data,
  };
  db.assessmentQuestions.push(question);
  saveDb(db);
  res.status(201).json({ question });
});

app.get('/api/assessments/:id/take', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const assessment = db.assessments.find((a) => a.id === req.params.id);
  if (!assessment) {
    res.status(404).json({ error: 'Assessment not found.' });
    return;
  }
  // Never expose correctIndex before submission!
  const list = db.assessmentQuestions
    .filter((q) => q.assessmentId === assessment.id)
    .map(({ id, prompt, options, points, difficulty }) => ({ id, prompt, options, points, difficulty }));
  if (assessment.randomizeQuestions) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  res.json({ assessment, questions: list });
});

app.post('/api/assessments/:id/submit', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const assessment = db.assessments.find((a) => a.id === req.params.id);
  if (!assessment) {
    res.status(404).json({ error: 'Assessment not found.' });
    return;
  }
  const parsed = z.object({
    answers: z.array(z.number().int().min(-1).max(10)).optional(),
    answersById: z.record(z.string(), z.number().int().min(-1).max(10)).optional(),
    timeTakenSeconds: z.number().min(0).max(7200),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid submission payload.' });
    return;
  }
  const qs = db.assessmentQuestions.filter((q) => q.assessmentId === assessment.id);
  let correctCount = 0;
  let earnedPoints = 0;
  const totalPoints = qs.reduce((sum, q) => sum + q.points, 0) || 1;
  const canonicalAnswers: number[] = [];
  const review = qs.map((q, idx) => {
    const selected = parsed.data.answersById
      ? (parsed.data.answersById[q.id] ?? -1)
      : (parsed.data.answers?.[idx] ?? -1);
    canonicalAnswers.push(selected);
    const isCorrect = selected === q.correctIndex;
    if (isCorrect) {
      correctCount++;
      earnedPoints += q.points;
    }
    return {
      questionId: q.id,
      prompt: q.prompt,
      selectedIndex: selected,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });
  const scorePercent = Math.round((earnedPoints / totalPoints) * 100);
  const passed = scorePercent >= assessment.passingScore;
  const result = {
    id: genId('ars'),
    assessmentId: assessment.id,
    userId: req.auth!.userId,
    scorePercent,
    correctCount,
    totalQuestions: qs.length,
    passed,
    timeTakenSeconds: Math.round(parsed.data.timeTakenSeconds),
    answers: canonicalAnswers,
    completedAt: new Date().toISOString(),
  };
  db.assessmentResults.unshift(result);
  pushNotification(
    db,
    req.auth!.userId,
    `Assessment Completed: ${scorePercent}%`,
    `You ${passed ? 'passed' : 'did not reach passing score on'} ${assessment.title}.`,
    'assessment',
    'assessments'
  );
  saveDb(db);
  res.status(201).json({ result, review });
});

// ─────────────────────────────────────────────────────────────────────────────
// J. Resume Builder
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/resumes', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  res.json({ resumes: db.resumes.filter((r) => r.userId === req.auth!.userId) });
});

app.post('/api/resumes', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const now = new Date().toISOString();
  const resume = {
    id: genId('res'),
    userId: req.auth!.userId,
    title: String(req.body.title || 'New Resume').slice(0, 120),
    template: ['classic', 'executive', 'technical'].includes(req.body.template) ? req.body.template : 'executive',
    fullName: String(req.body.fullName || '').slice(0, 120),
    email: String(req.body.email || req.auth!.email).slice(0, 140),
    phone: String(req.body.phone || '').slice(0, 40),
    location: String(req.body.location || '').slice(0, 120),
    summary: String(req.body.summary || '').slice(0, 1500),
    skills: Array.isArray(req.body.skills) ? req.body.skills.filter(Boolean).slice(0, 30) : [],
    educationIds: Array.isArray(req.body.educationIds) ? req.body.educationIds : [],
    experienceIds: Array.isArray(req.body.experienceIds) ? req.body.experienceIds : [],
    certificationIds: Array.isArray(req.body.certificationIds) ? req.body.certificationIds : [],
    projectIds: Array.isArray(req.body.projectIds) ? req.body.projectIds : [],
    fileName: typeof req.body.fileName === 'string' ? req.body.fileName.slice(0, 140) : undefined,
    isPrimary: Boolean(req.body.isPrimary),
    createdAt: now,
    updatedAt: now,
  };
  if (resume.isPrimary) {
    db.resumes.filter((r) => r.userId === req.auth!.userId).forEach((r) => (r.isPrimary = false));
  }
  db.resumes.unshift(resume);
  saveDb(db);
  res.status(201).json({ resume });
});

app.put('/api/resumes/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const resume = db.resumes.find((r) => r.id === req.params.id && r.userId === req.auth!.userId);
  if (!resume) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }
  Object.assign(resume, {
    title: typeof req.body.title === 'string' ? req.body.title.slice(0, 120) : resume.title,
    template: ['classic', 'executive', 'technical'].includes(req.body.template) ? req.body.template : resume.template,
    fullName: typeof req.body.fullName === 'string' ? req.body.fullName : resume.fullName,
    email: typeof req.body.email === 'string' ? req.body.email : resume.email,
    phone: typeof req.body.phone === 'string' ? req.body.phone : resume.phone,
    location: typeof req.body.location === 'string' ? req.body.location : resume.location,
    summary: typeof req.body.summary === 'string' ? req.body.summary : resume.summary,
    skills: Array.isArray(req.body.skills) ? req.body.skills.filter(Boolean) : resume.skills,
    updatedAt: new Date().toISOString(),
  });
  saveDb(db);
  res.json({ resume });
});

app.delete('/api/resumes/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const idx = db.resumes.findIndex((r) => r.id === req.params.id && r.userId === req.auth!.userId);
  if (idx === -1) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }
  db.resumes.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: true });
});

// ─────────────────────────────────────────────────────────────────────────────
// K. Career Guidance Articles & Consultant Appointments
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/articles', (_req, res) => {
  const db = getDb();
  res.json({ articles: db.articles });
});

app.post('/api/articles', requireAuth, requireRoles(UserRole.CAREER_CONSULTANT, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = z.object({
    title: z.string().min(5).max(160),
    category: z.enum(['Interview Prep', 'Resume Guide', 'Skill Roadmap', 'Salary Strategy', 'Career Growth']),
    summary: z.string().min(10).max(400),
    content: z.string().min(30).max(8000),
    readMinutes: z.number().min(1).max(60),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Complete all article fields.' });
    return;
  }
  const db = getDb();
  const author = db.users.find((u) => u.id === req.auth!.userId)!;
  const article = {
    id: genId('art'),
    ...parsed.data,
    authorName: `${author.firstName} ${author.lastName}`,
    authorRole: author.role === UserRole.CAREER_CONSULTANT ? 'Executive Career Consultant' : 'HireSmart AI Editorial',
    publishedAt: new Date().toISOString(),
  };
  db.articles.unshift(article);
  saveDb(db);
  res.status(201).json({ article });
});

app.get('/api/appointments', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  let list = [...db.appointments];
  if (req.auth!.role === UserRole.JOB_SEEKER) {
    list = list.filter((a) => a.candidateId === req.auth!.userId);
  } else if (req.auth!.role === UserRole.CAREER_CONSULTANT) {
    list = list.filter((a) => a.consultantId === req.auth!.userId);
  }
  const consultants = db.users
    .filter((u) => u.role === UserRole.CAREER_CONSULTANT)
    .map((u) => ({
      ...sanitizePublicUser(u),
      profile: db.profiles.find((p) => p.userId === u.id) || null,
    }));
  const enriched = list.map((a) => ({
    ...a,
    consultant: sanitizePublicUser(db.users.find((u) => u.id === a.consultantId)!),
    candidate: sanitizePublicUser(db.users.find((u) => u.id === a.candidateId)!),
  }));
  res.json({ appointments: enriched, consultants });
});

app.post('/api/appointments', requireAuth, requireRoles(UserRole.JOB_SEEKER), (req: AuthedRequest, res) => {
  const parsed = z.object({
    consultantId: z.string().min(1),
    topic: z.string().min(5).max(200),
    scheduledAt: z.string().min(4),
    durationMinutes: z.number().min(15).max(90),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide consultant, topic, date/time, and duration.' });
    return;
  }
  const db = getDb();
  const apt = {
    id: genId('apt'),
    consultantId: parsed.data.consultantId,
    candidateId: req.auth!.userId,
    topic: parsed.data.topic.trim(),
    scheduledAt: parsed.data.scheduledAt,
    durationMinutes: parsed.data.durationMinutes,
    meetingLink: 'https://meet.jobconnect.io/guidance-session',
    status: 'Requested' as const,
    careerPlan: '',
    feedback: '',
    createdAt: new Date().toISOString(),
  };
  db.appointments.unshift(apt);
  pushNotification(db, apt.consultantId, 'New Consultation Request', `${req.auth!.email} booked "${apt.topic}".`, 'system', 'appointments');
  saveDb(db);
  res.status(201).json({ appointment: apt });
});

app.patch('/api/appointments/:id', requireAuth, requireRoles(UserRole.CAREER_CONSULTANT, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const apt = db.appointments.find((a) => a.id === req.params.id);
  if (!apt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  if (req.body.status) apt.status = req.body.status;
  if (typeof req.body.careerPlan === 'string') apt.careerPlan = req.body.careerPlan;
  if (typeof req.body.feedback === 'string') apt.feedback = req.body.feedback;
  pushNotification(db, apt.candidateId, 'Consultation Updated', `Your session "${apt.topic}" is now ${apt.status}.`, 'system', 'appointments');
  saveDb(db);
  res.json({ appointment: apt });
});

// ─────────────────────────────────────────────────────────────────────────────
// L & P. Notifications & Direct Messaging
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const items = db.notifications
    .filter((n) => n.userId === req.auth!.userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ notifications: items, unreadCount: items.filter((n) => !n.isRead).length });
});

app.post('/api/notifications/mark-read', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const { id } = req.body || {};
  db.notifications
    .filter((n) => n.userId === req.auth!.userId && (!id || n.id === id))
    .forEach((n) => (n.isRead = true));
  saveDb(db);
  res.json({ ok: true });
});

app.get('/api/messages', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const uid = req.auth!.userId;
  const msgs = db.messages
    .filter((m) => m.senderId === uid || m.recipientId === uid)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((m) => ({
      ...m,
      sender: sanitizePublicUser(db.users.find((u) => u.id === m.senderId)!),
      recipient: sanitizePublicUser(db.users.find((u) => u.id === m.recipientId)!),
    }));
  const directory = db.users
    .filter((u) => u.id !== uid && u.isActive)
    .map((u) => ({
      id: u.id,
      name: `${u.firstName} ${u.lastName}`,
      email: u.email,
      role: u.role,
    }));
  res.json({ messages: msgs, directory });
});

app.post('/api/messages', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({
    recipientId: z.string().min(1),
    subject: z.string().min(1).max(160),
    body: z.string().min(1).max(3000),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Recipient, subject, and message body are required.' });
    return;
  }
  const db = getDb();
  const msg = {
    id: genId('msg'),
    senderId: req.auth!.userId,
    recipientId: parsed.data.recipientId,
    subject: parsed.data.subject.trim(),
    body: parsed.data.body.trim(),
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.messages.unshift(msg);
  pushNotification(db, msg.recipientId, 'New Message', `${req.auth!.email}: ${msg.subject}`, 'message', 'messages');
  saveDb(db);
  res.status(201).json({ message: msg });
});

// ─────────────────────────────────────────────────────────────────────────────
// M. AI-Powered Recruitment (Server-side Google Gemini API)
// ─────────────────────────────────────────────────────────────────────────────

app.post('/api/ai/analyze-resume', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({ resumeText: z.string().min(30).max(15000), targetRole: z.string().max(120).optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Paste at least 30 characters of resume text to analyze.' });
    return;
  }
  const envelope = await analyzeResume(parsed.data.resumeText, parsed.data.targetRole);
  res.json(envelope);
});

app.post('/api/ai/generate-jd', requireAuth, aiLimiter, requireRoles(UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.SUPER_ADMIN), async (req, res) => {
  const parsed = z.object({
    title: z.string().min(2).max(120),
    companyName: z.string().min(1).max(120),
    department: z.string().max(80).optional(),
    experienceLevel: z.string().min(1).max(60),
    workMode: z.string().min(1).max(40),
    skills: z.string().min(2).max(400),
    notes: z.string().max(800).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Complete role title, company name, experience level, and core skills.' });
    return;
  }
  const envelope = await generateJobDescription(parsed.data);
  res.json(envelope);
});

app.post('/api/ai/match-candidate', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({
    candidateText: z.string().min(20).max(12000),
    jobText: z.string().min(20).max(12000),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide both candidate profile/resume text and job description text.' });
    return;
  }
  const envelope = await matchCandidateToJob(parsed.data.candidateText, parsed.data.jobText);
  res.json(envelope);
});

app.post('/api/ai/interview-questions', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({
    jobTitle: z.string().min(2).max(120),
    skills: z.string().min(2).max(400),
    experienceLevel: z.string().min(1).max(60),
    mode: z.enum(['interviewer', 'candidate']),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide job title, skills, and experience level.' });
    return;
  }
  const envelope = await generateInterviewQuestions(
    parsed.data.jobTitle,
    parsed.data.skills,
    parsed.data.experienceLevel,
    parsed.data.mode
  );
  res.json(envelope);
});

app.post('/api/ai/coach', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({ question: z.string().min(5).max(1000), context: z.string().max(1500).optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a specific interview or career question.' });
    return;
  }
  const envelope = await aiCareerCoachReply(parsed.data.question, parsed.data.context || 'HireSmart AI candidate');
  res.json(envelope);
});

app.post('/api/ai/improve-summary', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({
    currentSummary: z.string().max(2000),
    targetRole: z.string().min(2).max(120),
    skills: z.array(z.string()).max(20),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a target role and summary text.' });
    return;
  }
  const envelope = await improveResumeSummary(parsed.data.currentSummary, parsed.data.targetRole, parsed.data.skills);
  res.json(envelope);
});

app.post('/api/ai/rank-candidates', requireAuth, requireRoles(UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER, UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const jobId = typeof req.body?.jobId === 'string' && req.body.jobId.trim() ? req.body.jobId.trim() : null;
  const isGlobal = req.auth!.role === UserRole.SUPER_ADMIN;
  let apps = db.applications.filter((a) => {
    const job = db.jobs.find((j) => j.id === a.jobId);
    if (!job) return false;
    if (!isGlobal && job.companyId !== req.auth!.companyId) return false;
    if (jobId && job.id !== jobId) return false;
    return a.status !== ApplicationStatus.WITHDRAWN;
  });
  const payload = apps.map((a) => {
    const job = db.jobs.find((j) => j.id === a.jobId)!;
    const cand = db.users.find((u) => u.id === a.applicantId);
    const prof = db.profiles.find((p) => p.userId === a.applicantId);
    const skills = db.skills.filter((s) => s.userId === a.applicantId).map((s) => s.name);
    return {
      applicationId: a.id,
      candidateName: cand ? `${cand.firstName} ${cand.lastName}` : 'Candidate',
      jobTitle: job.title,
      requiredSkills: job.skills,
      candidateSkills: skills,
      experienceYears: prof?.experienceYears ?? 0,
      experienceMin: job.experienceMin,
      hrRubricScore: a.score,
    };
  });
  res.json(computeExplainableRanking(payload));
});

app.post('/api/ai/evaluate-answer', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({
    jobTitle: z.string().min(2).max(120),
    question: z.string().min(5).max(800),
    answer: z.string().min(10).max(4000),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide the job role, question, and at least 10 characters of your answer.' });
    return;
  }
  const envelope = await evaluateMockInterviewAnswer(parsed.data);
  res.json(envelope);
});

app.post('/api/ai/skill-gap', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({
    candidateSkills: z.string().min(2).max(1500),
    targetRole: z.string().min(2).max(120),
    jobRequirements: z.string().min(10).max(6000),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide your current skills, target role, and job requirements.' });
    return;
  }
  const envelope = await analyzeSkillGapWithCourses(parsed.data);
  res.json(envelope);
});

app.post('/api/ai/career-roadmap', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({
    currentRole: z.string().min(2).max(120),
    targetRole: z.string().min(2).max(120),
    currentSkills: z.string().max(1500),
    experienceYears: z.coerce.number().min(0).max(50),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide your current role, target role, and experience years.' });
    return;
  }
  const envelope = await generateCareerRoadmap(parsed.data);
  res.json(envelope);
});

app.post('/api/ai/cover-letter', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({
    candidateName: z.string().min(2).max(120),
    candidateSummary: z.string().min(10).max(2500),
    jobTitle: z.string().min(2).max(120),
    companyName: z.string().min(1).max(120),
    jobDescription: z.string().min(10).max(6000),
    tone: z.enum(['Professional', 'Confident', 'Concise']).default('Professional'),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Complete candidate details, target role, company, and job description.' });
    return;
  }
  const envelope = await generateCoverLetter(parsed.data);
  res.json(envelope);
});

app.post('/api/ai/salary-predict', requireAuth, aiLimiter, async (req, res) => {
  const parsed = z.object({
    role: z.string().min(2).max(120),
    skills: z.string().min(2).max(600),
    experienceYears: z.coerce.number().min(0).max(45),
    location: z.string().min(2).max(120),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide role, skills, experience years, and location.' });
    return;
  }
  const envelope = await predictSalaryRange(parsed.data);
  res.json(envelope);
});

// Fake Job Detection scanner for Super Admins
app.get('/api/admin/suspicious-jobs', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (_req, res) => {
  const db = getDb();
  const reports = db.jobs.map((j) => {
    const cmp = db.companies.find((c) => c.id === j.companyId);
    const hasReports = db.complaints.filter((c) =>
      c.subject.toLowerCase().includes(j.title.toLowerCase()) ||
      c.description.toLowerCase().includes(j.id.toLowerCase())
    ).length;
    const scan = detectSuspiciousJob({
      title: j.title,
      description: j.description,
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      companyVerified: cmp?.verificationStatus === VerificationStatus.VERIFIED,
      hasReports,
    });
    return {
      jobId: j.id,
      title: j.title,
      companyName: cmp?.name || 'Unknown Company',
      status: j.status,
      ...scan,
    };
  }).sort((a, b) => b.riskScore - a.riskScore);
  res.json({ reports });
});

// Real DB-derived Career Achievement Badges
app.get('/api/profile/badges', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const uid = req.auth!.userId;
  const user = db.users.find((u) => u.id === uid);
  const profile = db.profiles.find((p) => p.userId === uid);
  const skillCount = db.skills.filter((s) => s.userId === uid).length;
  const resumeCount = db.resumes.filter((r) => r.userId === uid).length;
  const appCount = db.applications.filter((a) => a.applicantId === uid).length;
  const assessmentBest = Math.max(
    0,
    ...db.assessmentResults.filter((a) => a.userId === uid).map((a) => a.scorePercent)
  );
  const reviewCount = db.companyReviews.filter((r) => r.authorId === uid).length;
  const company = user?.companyId ? db.companies.find((c) => c.id === user.companyId) : null;

  const badges = [
    {
      id: 'verified_member',
      title: 'Verified Account',
      desc: 'Email address verified on HireSmart AI',
      earned: Boolean(user?.isEmailVerified),
    },
    {
      id: 'skill_builder',
      title: 'Skill Builder',
      desc: 'Added 4+ verified skills to profile',
      earned: skillCount >= 4,
    },
    {
      id: 'resume_ready',
      title: 'Resume Ready',
      desc: 'Saved at least 1 structured PDF resume',
      earned: resumeCount >= 1,
    },
    {
      id: 'active_applicant',
      title: 'Active Applicant',
      desc: 'Submitted at least 1 job application',
      earned: appCount >= 1,
    },
    {
      id: 'assessment_ace',
      title: 'Assessment Ace',
      desc: 'Scored 70%+ on a timed skill test',
      earned: assessmentBest >= 70,
    },
    {
      id: 'community_voice',
      title: 'Community Reviewer',
      desc: 'Shared feedback on an employer',
      earned: reviewCount >= 1,
    },
    ...(company
      ? [{
          id: 'verified_employer',
          title: 'Verified Employer',
          desc: 'Company approved by platform admin',
          earned: company.verificationStatus === VerificationStatus.VERIFIED,
        }]
      : []),
    ...(profile && profile.experienceYears >= 5
      ? [{
          id: 'senior_talent',
          title: 'Experienced Pro',
          desc: '5+ years of documented industry experience',
          earned: true,
        }]
      : []),
  ];

  res.json({
    badges,
    earnedCount: badges.filter((b) => b.earned).length,
    totalCount: badges.length,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// N. Admin Management, Complaints, Verifications, Audit Logs & Settings
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/admin/overview', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (_req, res) => {
  const db = getDb();
  res.json({
    users: db.users.map((u) => ({
      ...sanitizePublicUser(u),
      companyName: db.companies.find((c) => c.id === u.companyId)?.name || '—',
    })),
    companies: db.companies.map((c) => ({
      ...c,
      openJobs: db.jobs.filter((j) => j.companyId === c.id).length,
    })),
    verifications: db.verifications.map((v) => ({
      ...v,
      company: db.companies.find((c) => c.id === v.companyId) || null,
    })),
    jobs: db.jobs.map((j) => ({
      ...j,
      company: db.companies.find((c) => c.id === j.companyId) || null,
      category: db.categories.find((c) => c.id === j.categoryId) || null,
    })),
    complaints: db.complaints.map((c) => ({
      ...c,
      reporter: sanitizePublicUser(db.users.find((u) => u.id === c.reporterId)!),
    })),
    auditLogs: db.auditLogs.slice(0, 100),
    settings: db.settings,
  });
});

app.patch('/api/admin/users/:id/status', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (user.id === req.auth!.userId) {
    res.status(400).json({ error: 'You cannot suspend your own Super Admin account.' });
    return;
  }
  user.isActive = Boolean(req.body.isActive);
  user.updatedAt = new Date().toISOString();
  recordAudit(db, getActor(req), user.isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED', 'CustomUser', user.id, `Set active=${user.isActive} for ${user.email}.`);
  saveDb(db);
  res.json({ user: sanitizePublicUser(user) });
});

app.patch('/api/admin/verifications/:id', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const ver = db.verifications.find((v) => v.id === req.params.id);
  if (!ver) {
    res.status(404).json({ error: 'Verification request not found.' });
    return;
  }
  const status = req.body.status === VerificationStatus.VERIFIED ? VerificationStatus.VERIFIED : VerificationStatus.REJECTED;
  ver.status = status;
  ver.reviewedByUserId = req.auth!.userId;
  ver.reviewNotes = String(req.body.reviewNotes || '');
  ver.updatedAt = new Date().toISOString();
  const company = db.companies.find((c) => c.id === ver.companyId);
  if (company) {
    company.verificationStatus = status;
    company.updatedAt = ver.updatedAt;
  }
  recordAudit(db, getActor(req), `COMPANY_${status}`, 'CompanyVerification', ver.id, `${status} verification for ${company?.name || ver.companyId}.`);
  saveDb(db);
  res.json({ verification: ver });
});

app.patch('/api/admin/jobs/:id/moderate', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const job = db.jobs.find((j) => j.id === req.params.id);
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  if (!Object.values(JobStatus).includes(req.body.status)) {
    res.status(400).json({ error: 'Invalid job status.' });
    return;
  }
  job.status = req.body.status;
  job.updatedAt = new Date().toISOString();
  recordAudit(db, getActor(req), 'JOB_MODERATED', 'Job', job.id, `Moderated "${job.title}" to ${job.status}.`);
  saveDb(db);
  res.json({ job });
});

app.put('/api/admin/settings', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  Object.assign(db.settings, {
    platformName: typeof req.body.platformName === 'string' ? req.body.platformName.slice(0, 80) : db.settings.platformName,
    supportEmail: typeof req.body.supportEmail === 'string' ? req.body.supportEmail.slice(0, 120) : db.settings.supportEmail,
    requireJobModeration: typeof req.body.requireJobModeration === 'boolean' ? req.body.requireJobModeration : db.settings.requireJobModeration,
    allowPublicRegistration: typeof req.body.allowPublicRegistration === 'boolean' ? req.body.allowPublicRegistration : db.settings.allowPublicRegistration,
    maxApplicationsPerDay: Number.isFinite(Number(req.body.maxApplicationsPerDay)) ? Math.max(1, Number(req.body.maxApplicationsPerDay)) : db.settings.maxApplicationsPerDay,
    maintenanceNotice: typeof req.body.maintenanceNotice === 'string' ? req.body.maintenanceNotice.slice(0, 300) : db.settings.maintenanceNotice,
    updatedAt: new Date().toISOString(),
  });
  recordAudit(db, getActor(req), 'SETTINGS_UPDATED', 'PlatformSettings', 'global', 'Updated platform governance settings.');
  saveDb(db);
  res.json({ settings: db.settings });
});

app.post('/api/admin/reset-demo-data', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (_req, res) => {
  resetDbToSeed();
  res.json({ ok: true, message: 'Sample database restored cleanly.' });
});

app.post('/api/complaints', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({
    targetType: z.enum(['JOB', 'COMPANY', 'USER', 'PLATFORM']),
    targetId: z.string().optional(),
    subject: z.string().min(4).max(160),
    description: z.string().min(10).max(2000),
    severity: z.enum(['Low', 'Medium', 'High']),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide subject, description, category, and severity.' });
    return;
  }
  const db = getDb();
  const now = new Date().toISOString();
  const complaint = {
    id: genId('cpl'),
    reporterId: req.auth!.userId,
    ...parsed.data,
    status: 'Open' as const,
    createdAt: now,
    updatedAt: now,
  };
  db.complaints.unshift(complaint);
  db.users
    .filter((u) => u.role === UserRole.SUPER_ADMIN)
    .forEach((a) => pushNotification(db, a.id, 'New Support / Fraud Report', complaint.subject, 'system', 'admin-complaints'));
  saveDb(db);
  res.status(201).json({ complaint });
});

app.patch('/api/admin/complaints/:id', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const db = getDb();
  const complaint = db.complaints.find((c) => c.id === req.params.id);
  if (!complaint) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }
  if (req.body.status) complaint.status = req.body.status;
  if (typeof req.body.resolutionNotes === 'string') complaint.resolutionNotes = req.body.resolutionNotes;
  complaint.updatedAt = new Date().toISOString();
  recordAudit(db, getActor(req), 'COMPLAINT_UPDATED', 'Complaint', complaint.id, `Updated report status to ${complaint.status}.`);
  saveDb(db);
  res.json({ complaint });
});

// ─────────────────────────────────────────────────────────────────────────────
// SmartHire Extensions: Company Reviews, Job Alerts, Announcements, Taxonomy,
// Subscriptions & Django Backend Source Viewer
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/companies/:id/reviews', (req, res) => {
  const db = getDb();
  const reviews = db.companyReviews
    .filter((r) => r.companyId === req.params.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const averageRating = reviews.length
    ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
    : null;
  res.json({ reviews, averageRating, count: reviews.length });
});

app.post('/api/companies/:id/reviews', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({
    rating: z.number().int().min(1).max(5),
    title: z.string().min(3).max(120),
    pros: z.string().max(600).optional(),
    cons: z.string().max(600).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a 1–5 rating and a short review title.' });
    return;
  }
  const db = getDb();
  const company = db.companies.find((c) => c.id === req.params.id);
  if (!company) {
    res.status(404).json({ error: 'Company not found.' });
    return;
  }
  const author = db.users.find((u) => u.id === req.auth!.userId);
  const existing = db.companyReviews.find((r) => r.companyId === company.id && r.authorId === req.auth!.userId);
  const now = new Date().toISOString();
  if (existing) {
    existing.rating = parsed.data.rating;
    existing.title = parsed.data.title.trim();
    existing.pros = (parsed.data.pros || '').trim();
    existing.cons = (parsed.data.cons || '').trim();
    existing.createdAt = now;
    saveDb(db);
    res.json({ review: existing, updated: true });
    return;
  }
  const review = {
    id: genId('rev'),
    companyId: company.id,
    authorId: req.auth!.userId,
    authorName: author ? `${author.firstName} ${author.lastName}` : req.auth!.email,
    rating: parsed.data.rating,
    title: parsed.data.title.trim(),
    pros: (parsed.data.pros || '').trim(),
    cons: (parsed.data.cons || '').trim(),
    createdAt: now,
  };
  db.companyReviews.unshift(review);
  saveDb(db);
  res.status(201).json({ review });
});

app.get('/api/job-alerts', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const alerts = db.jobAlerts
    .filter((a) => a.userId === req.auth!.userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ alerts });
});

app.post('/api/job-alerts', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({
    keyword: z.string().min(2).max(100),
    location: z.string().max(100).optional(),
    workMode: z.string().max(30).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a keyword (at least 2 characters) for the job alert.' });
    return;
  }
  const db = getDb();
  const alert = {
    id: genId('alt'),
    userId: req.auth!.userId,
    keyword: parsed.data.keyword.trim(),
    location: (parsed.data.location || 'Any').trim(),
    workMode: (parsed.data.workMode || 'ANY').trim(),
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  db.jobAlerts.unshift(alert);
  saveDb(db);
  res.status(201).json({ alert });
});

app.patch('/api/job-alerts/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const alert = db.jobAlerts.find((a) => a.id === req.params.id && a.userId === req.auth!.userId);
  if (!alert) {
    res.status(404).json({ error: 'Job alert not found.' });
    return;
  }
  if (typeof req.body.isActive === 'boolean') alert.isActive = req.body.isActive;
  saveDb(db);
  res.json({ alert });
});

app.delete('/api/job-alerts/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const idx = db.jobAlerts.findIndex((a) => a.id === req.params.id && a.userId === req.auth!.userId);
  if (idx === -1) {
    res.status(404).json({ error: 'Job alert not found.' });
    return;
  }
  db.jobAlerts.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: true });
});

app.get('/api/announcements', optionalAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const role = req.auth?.role;
  const items = db.announcements
    .filter((a) => {
      if (!a.isActive) return false;
      if (a.audience === 'ALL') return true;
      if (role === UserRole.SUPER_ADMIN) return true;
      if (a.audience === 'JOB_SEEKER' && role === UserRole.JOB_SEEKER) return true;
      if (a.audience === 'EMPLOYERS' && role && isCompanyStaff(role)) return true;
      return false;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ announcements: items });
});

app.get('/api/admin/taxonomy', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (_req, res) => {
  const db = getDb();
  res.json({
    categories: db.categories,
    industries: db.industries,
    masterSkills: db.masterSkills,
    announcements: db.announcements,
  });
});

app.post('/api/admin/categories', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = z.object({ name: z.string().min(2).max(80), description: z.string().max(200).optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const db = getDb();
  const cat = {
    id: genId('cat'),
    name: parsed.data.name.trim(),
    slug: parsed.data.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: (parsed.data.description || '').trim(),
  };
  db.categories.push(cat);
  recordAudit(db, getActor(req), 'CATEGORY_CREATED', 'JobCategory', cat.id, `Added category "${cat.name}".`);
  saveDb(db);
  res.status(201).json({ category: cat });
});

app.delete('/api/admin/categories/:id', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req, res) => {
  const db = getDb();
  const idx = db.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  db.categories.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: true });
});

app.post('/api/admin/industries', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (name.length < 2) {
    res.status(400).json({ error: 'Industry name is required.' });
    return;
  }
  const db = getDb();
  const industry = { id: genId('ind'), name: name.slice(0, 100) };
  db.industries.push(industry);
  saveDb(db);
  res.status(201).json({ industry });
});

app.delete('/api/admin/industries/:id', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req, res) => {
  const db = getDb();
  const idx = db.industries.findIndex((i) => i.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Industry not found.' });
    return;
  }
  db.industries.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: true });
});

app.post('/api/admin/master-skills', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req, res) => {
  const parsed = z.object({ name: z.string().min(1).max(60), category: z.string().min(2).max(40) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Skill name and category are required.' });
    return;
  }
  const db = getDb();
  const skill = { id: genId('msk'), name: parsed.data.name.trim(), category: parsed.data.category.trim() };
  db.masterSkills.push(skill);
  saveDb(db);
  res.status(201).json({ skill });
});

app.delete('/api/admin/master-skills/:id', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req, res) => {
  const db = getDb();
  const idx = db.masterSkills.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Skill not found.' });
    return;
  }
  db.masterSkills.splice(idx, 1);
  saveDb(db);
  res.json({ deleted: true });
});

app.post('/api/admin/announcements', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const parsed = z.object({
    title: z.string().min(3).max(120),
    body: z.string().min(8).max(600),
    audience: z.enum(['ALL', 'JOB_SEEKER', 'EMPLOYERS']),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide title, message body, and target audience.' });
    return;
  }
  const db = getDb();
  const announcement = {
    id: genId('ann'),
    title: parsed.data.title.trim(),
    body: parsed.data.body.trim(),
    audience: parsed.data.audience,
    isActive: true,
    createdByEmail: req.auth!.email,
    createdAt: new Date().toISOString(),
  };
  db.announcements.unshift(announcement);
  recordAudit(db, getActor(req), 'ANNOUNCEMENT_PUBLISHED', 'Announcement', announcement.id, `Published "${announcement.title}".`);
  saveDb(db);
  res.status(201).json({ announcement });
});

app.patch('/api/admin/announcements/:id', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req, res) => {
  const db = getDb();
  const ann = db.announcements.find((a) => a.id === req.params.id);
  if (!ann) {
    res.status(404).json({ error: 'Announcement not found.' });
    return;
  }
  if (typeof req.body.isActive === 'boolean') ann.isActive = req.body.isActive;
  saveDb(db);
  res.json({ announcement: ann });
});

app.get('/api/admin/subscriptions', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (_req, res) => {
  const db = getDb();
  const items = db.subscriptions.map((s) => ({
    ...s,
    companyName: db.companies.find((c) => c.id === s.companyId)?.name || 'Unknown Company',
  }));
  const activeMrr = items
    .filter((s) => s.status === 'Active')
    .reduce((sum, s) => sum + s.monthlyAmountUsd, 0);
  const byPlan = {
    Starter: items.filter((s) => s.plan === 'Starter').reduce((sum, s) => sum + s.monthlyAmountUsd, 0),
    Growth: items.filter((s) => s.plan === 'Growth').reduce((sum, s) => sum + s.monthlyAmountUsd, 0),
    Enterprise: items.filter((s) => s.plan === 'Enterprise').reduce((sum, s) => sum + s.monthlyAmountUsd, 0),
  };
  res.json({
    subscriptions: items,
    summary: {
      mrr: activeMrr,
      arr: activeMrr * 12,
      activeCount: items.filter((s) => s.status === 'Active').length,
      trialCount: items.filter((s) => s.status === 'Trial').length,
      pastDueCount: items.filter((s) => s.status === 'Past Due').length,
      byPlan,
    },
  });
});

// Explicit allowlist loader for the bundled Django + MySQL source code
const DJANGO_ALLOWED_FILES = [
  'README.md',
  'requirements.txt',
  'manage.py',
  'smarthire/settings.py',
  'smarthire/urls.py',
  'smarthire/wsgi.py',
  'core/models.py',
  'core/permissions.py',
  'core/serializers.py',
  'core/views.py',
  'core/urls.py',
  'core/ai_engine.py',
  'core/migrations/0001_initial.py',
];

app.get('/api/architecture/django-files', (_req, res) => {
  const rootDir = path.resolve(process.cwd(), 'django_backend');
  const rootPrefix = rootDir + path.sep;
  const files = DJANGO_ALLOWED_FILES.map((relPath) => {
    const resolved = path.resolve(rootDir, relPath);
    if (!resolved.startsWith(rootPrefix) || !fs.existsSync(resolved)) {
      return null;
    }
    return {
      path: relPath,
      content: fs.readFileSync(resolved, 'utf8'),
    };
  }).filter(Boolean);
  res.json({ files });
});

// ─────────────────────────────────────────────────────────────────────────────
// N2. Video Academy Progress Tracking & Hosted Video Overrides
// ─────────────────────────────────────────────────────────────────────────────

function isSafeVideoUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

app.get('/api/academy/overrides', (_req, res) => {
  const db = getDb();
  res.json({ overrides: db.videoOverrides || [] });
});

app.put('/api/academy/overrides/:videoId', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const videoId = String(req.params.videoId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  if (!videoId) {
    res.status(400).json({ error: 'Invalid video ID.' });
    return;
  }
  const parsed = z.object({
    videoUrl: z.string().min(5).max(500),
    provider: z.enum(['mp4', 'webm', 'youtube', 'vimeo']),
    label: z.string().max(120).optional(),
  }).safeParse(req.body);
  if (!parsed.success || !isSafeVideoUrl(parsed.data.videoUrl)) {
    res.status(400).json({ error: 'Provide a valid https:// video URL or /uploads/ path.' });
    return;
  }
  const db = getDb();
  const actor = db.users.find((u) => u.id === req.auth!.userId);
  const now = new Date().toISOString();
  const entry = {
    videoId,
    videoUrl: parsed.data.videoUrl.trim(),
    provider: parsed.data.provider,
    label: parsed.data.label?.trim() || 'Hosted Video',
    updatedByEmail: actor?.email || 'admin',
    updatedAt: now,
  };
  if (!Array.isArray(db.videoOverrides)) db.videoOverrides = [];
  const idx = db.videoOverrides.findIndex((o) => o.videoId === videoId);
  if (idx >= 0) db.videoOverrides[idx] = entry;
  else db.videoOverrides.push(entry);
  if (actor) {
    recordAudit(db, { id: actor.id, email: actor.email, role: actor.role }, 'VIDEO_OVERRIDE_SAVED', 'VideoOverride', videoId, `Attached ${entry.provider} video URL for ${videoId}.`);
  }
  saveDb(db);
  res.json({ override: entry });
});

app.delete('/api/academy/overrides/:videoId', requireAuth, requireRoles(UserRole.SUPER_ADMIN), (req: AuthedRequest, res) => {
  const videoId = String(req.params.videoId || '');
  const db = getDb();
  db.videoOverrides = (db.videoOverrides || []).filter((o) => o.videoId !== videoId);
  saveDb(db);
  res.json({ ok: true });
});

app.get('/api/academy/progress', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const list = (db.videoProgress || [])
    .filter((p) => p.userId === req.auth!.userId)
    .sort((a, b) => (a.lastWatchedAt < b.lastWatchedAt ? 1 : -1));
  res.json({ progress: list });
});

app.post('/api/academy/progress', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({
    videoId: z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
    watchedSeconds: z.number().min(0).max(36000),
    durationSeconds: z.number().min(1).max(36000),
    completed: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid progress payload.' });
    return;
  }
  const db = getDb();
  if (!Array.isArray(db.videoProgress)) db.videoProgress = [];
  const uid = req.auth!.userId;
  const pct = Math.min(100, Math.round((parsed.data.watchedSeconds / parsed.data.durationSeconds) * 100));
  const isCompleted = Boolean(parsed.data.completed || pct >= 90);
  const now = new Date().toISOString();
  const existing = db.videoProgress.find((p) => p.userId === uid && p.videoId === parsed.data.videoId);
  if (existing) {
    existing.watchedSeconds = Math.max(existing.watchedSeconds, parsed.data.watchedSeconds);
    existing.durationSeconds = parsed.data.durationSeconds;
    existing.percentComplete = Math.max(existing.percentComplete, isCompleted ? 100 : pct);
    existing.completed = existing.completed || isCompleted;
    existing.lastWatchedAt = now;
    saveDb(db);
    res.json({ progress: existing });
    return;
  }
  const created = {
    id: genId('vpr'),
    userId: uid,
    videoId: parsed.data.videoId,
    watchedSeconds: parsed.data.watchedSeconds,
    durationSeconds: parsed.data.durationSeconds,
    percentComplete: isCompleted ? 100 : pct,
    completed: isCompleted,
    lastWatchedAt: now,
  };
  db.videoProgress.unshift(created);
  saveDb(db);
  res.json({ progress: created });
});

// ─────────────────────────────────────────────────────────────────────────────
// O. Analytics & CSV/Excel Export
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/analytics/summary', requireAuth, requireRoles(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER, UserRole.RECRUITER), (req: AuthedRequest, res) => {
  const db = getDb();
  const isGlobal = req.auth!.role === UserRole.SUPER_ADMIN;
  const scopedJobs = isGlobal ? db.jobs : db.jobs.filter((j) => j.companyId === req.auth!.companyId);
  const jobIds = new Set(scopedJobs.map((j) => j.id));
  const scopedApps = isGlobal ? db.applications : db.applications.filter((a) => jobIds.has(a.jobId));

  const stageCounts: Record<string, number> = {
    Applied: scopedApps.filter((a) => a.status === ApplicationStatus.APPLIED).length,
    'Under Review': scopedApps.filter((a) => a.status === ApplicationStatus.UNDER_REVIEW).length,
    Shortlisted: scopedApps.filter((a) => a.status === ApplicationStatus.SHORTLISTED).length,
    Assessment: scopedApps.filter((a) => a.status === ApplicationStatus.ASSESSMENT).length,
    Interview: scopedApps.filter((a) => a.status === ApplicationStatus.INTERVIEW_SCHEDULED).length,
    Selected: scopedApps.filter((a) => a.status === ApplicationStatus.SELECTED).length,
    Rejected: scopedApps.filter((a) => a.status === ApplicationStatus.REJECTED).length,
  };

  const categoryBreakdown = db.categories.map((cat) => ({
    name: cat.name,
    jobs: scopedJobs.filter((j) => j.categoryId === cat.id).length,
    applications: scopedApps.filter((a) => scopedJobs.find((j) => j.id === a.jobId)?.categoryId === cat.id).length,
  }));

  const companyPerformance = db.companies
    .filter((c) => isGlobal || c.id === req.auth!.companyId)
    .map((c) => {
      const cJobs = db.jobs.filter((j) => j.companyId === c.id);
      const cJobIds = new Set(cJobs.map((j) => j.id));
      const cApps = db.applications.filter((a) => cJobIds.has(a.jobId));
      const hires = cApps.filter((a) => a.status === ApplicationStatus.SELECTED).length;
      return {
        id: c.id,
        name: c.name,
        openJobs: cJobs.filter((j) => j.status === JobStatus.PUBLISHED).length,
        applications: cApps.length,
        hires,
        conversionRate: cApps.length ? Math.round((hires / cApps.length) * 100) : 0,
      };
    });

  // 6-month trend curve seeded from real DB totals for Chart.js visualization
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const baseApps = Math.max(scopedApps.length, 6);
  const monthlyApplications = [
    Math.round(baseApps * 0.45),
    Math.round(baseApps * 0.6),
    Math.round(baseApps * 0.72),
    Math.round(baseApps * 0.85),
    Math.round(baseApps * 0.94),
    baseApps,
  ];
  const baseUsers = db.users.length;
  const monthlyRegistrations = [
    Math.max(2, Math.round(baseUsers * 0.32)),
    Math.max(3, Math.round(baseUsers * 0.48)),
    Math.max(4, Math.round(baseUsers * 0.64)),
    Math.max(5, Math.round(baseUsers * 0.78)),
    Math.max(6, Math.round(baseUsers * 0.9)),
    baseUsers,
  ];

  const hiresCount = stageCounts.Selected;
  res.json({
    scope: isGlobal ? 'platform' : 'company',
    kpis: {
      totalUsers: db.users.length,
      totalCompanies: db.companies.length,
      activeVacancies: scopedJobs.filter((j) => j.status === JobStatus.PUBLISHED).length,
      totalApplications: scopedApps.length,
      hiringSuccessRate: scopedApps.length ? Math.round((hiresCount / scopedApps.length) * 100) : 0,
      interviewsScheduled: db.interviews.filter((i) => isGlobal || i.companyId === req.auth!.companyId).length,
      assessmentsCompleted: db.assessmentResults.length,
      pendingVerifications: db.verifications.filter((v) => v.status === VerificationStatus.PENDING).length,
    },
    stageCounts,
    categoryBreakdown,
    companyPerformance,
    trends: {
      labels: months,
      monthlyApplications,
      monthlyRegistrations,
    },
  });
});

app.get('/api/analytics/export-csv', requireAuth, requireRoles(UserRole.SUPER_ADMIN, UserRole.COMPANY_ADMIN, UserRole.HR_MANAGER), (req: AuthedRequest, res) => {
  const db = getDb();
  const isGlobal = req.auth!.role === UserRole.SUPER_ADMIN;
  const scopedJobs = isGlobal ? db.jobs : db.jobs.filter((j) => j.companyId === req.auth!.companyId);
  const jobIds = new Set(scopedJobs.map((j) => j.id));
  const apps = isGlobal ? db.applications : db.applications.filter((a) => jobIds.has(a.jobId));

  const header = ['Application ID', 'Job Title', 'Company', 'Candidate Name', 'Candidate Email', 'Status', 'Score', 'Applied Date'];
  const rows = apps.map((a) => {
    const job = db.jobs.find((j) => j.id === a.jobId);
    const cmp = job ? db.companies.find((c) => c.id === job.companyId) : null;
    const cand = db.users.find((u) => u.id === a.applicantId);
    return [
      a.id,
      job?.title || '',
      cmp?.name || '',
      cand ? `${cand.firstName} ${cand.lastName}` : '',
      cand?.email || '',
      a.status,
      a.score,
      a.appliedAt.slice(0, 10),
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="smarthire-recruitment-report.csv"');
  res.send(csv);
});

// Unknown /api route handler
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ─────────────────────────────────────────────────────────────────────────────
// Vite Dev Middleware / Production Static Serving
// ─────────────────────────────────────────────────────────────────────────────

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartHire server listening on http://localhost:${PORT}`);
  });
}

start();
