export const UserRole = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  COMPANY_ADMIN: 'COMPANY_ADMIN',
  HR_MANAGER: 'HR_MANAGER',
  RECRUITER: 'RECRUITER',
  JOB_SEEKER: 'JOB_SEEKER',
  CAREER_CONSULTANT: 'CAREER_CONSULTANT',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ApplicationStatus = {
  APPLIED: 'APPLIED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  SHORTLISTED: 'SHORTLISTED',
  ASSESSMENT: 'ASSESSMENT',
  INTERVIEW_SCHEDULED: 'INTERVIEW_SCHEDULED',
  SELECTED: 'SELECTED',
  REJECTED: 'REJECTED',
  WITHDRAWN: 'WITHDRAWN',
} as const;
export type ApplicationStatus = (typeof ApplicationStatus)[keyof typeof ApplicationStatus];

export const JobStatus = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  PENDING_REVIEW: 'PENDING_REVIEW',
  PAUSED: 'PAUSED',
  CLOSED: 'CLOSED',
  REJECTED: 'REJECTED',
} as const;
export type JobStatus = (typeof JobStatus)[keyof typeof JobStatus];

export const WorkMode = {
  REMOTE: 'REMOTE',
  HYBRID: 'HYBRID',
  ONSITE: 'ONSITE',
} as const;
export type WorkMode = (typeof WorkMode)[keyof typeof WorkMode];

export const EmploymentType = {
  FULL_TIME: 'FULL_TIME',
  PART_TIME: 'PART_TIME',
  CONTRACT: 'CONTRACT',
  INTERNSHIP: 'INTERNSHIP',
} as const;
export type EmploymentType = (typeof EmploymentType)[keyof typeof EmploymentType];

export const VerificationStatus = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
} as const;
export type VerificationStatus = (typeof VerificationStatus)[keyof typeof VerificationStatus];

export interface CustomUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  companyId?: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  avatarUrl?: string;
  isDemoAccount?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord extends CustomUser {
  passwordHash: string;
  passwordResetToken?: string | null;
  verificationToken?: string | null;
}

export interface UserProfile {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  phone: string;
  location: string;
  experienceYears: number;
  expectedSalary?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  availability: string;
  preferredWorkMode: WorkMode;
  notificationPreferences: {
    jobAlerts: boolean;
    applicationUpdates: boolean;
    interviewReminders: boolean;
    adminAnnouncements: boolean;
    emailDigest: boolean;
  };
  privacySettings: {
    profileVisibleToRecruiters: boolean;
    showSalaryExpectation: boolean;
    allowDirectMessages: boolean;
  };
  updatedAt: string;
}

export interface Education {
  id: string;
  userId: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  grade?: string;
}

export interface Experience {
  id: string;
  userId: string;
  company: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
}

export interface Skill {
  id: string;
  userId: string;
  name: string;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  years: number;
}

export interface Certification {
  id: string;
  userId: string;
  name: string;
  issuer: string;
  issueYear: string;
  credentialId?: string;
}

export interface ProjectItem {
  id: string;
  userId: string;
  title: string;
  role: string;
  techStack: string[];
  description: string;
  link?: string;
}

export interface Resume {
  id: string;
  userId: string;
  title: string;
  template: 'classic' | 'executive' | 'technical';
  fullName: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string[];
  educationIds: string[];
  experienceIds: string[];
  certificationIds: string[];
  projectIds: string[];
  fileName?: string;
  isPrimary: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  industry: string;
  size: string;
  location: string;
  headquarters: string;
  website: string;
  description: string;
  culture: string;
  foundedYear: number;
  logoInitials: string;
  brandColor: string;
  coverImageUrl?: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyEmployee {
  id: string;
  companyId: string;
  userId: string;
  jobTitle: string;
  department: string;
  role: UserRole;
  joinedAt: string;
}

export interface JobCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Job {
  id: string;
  companyId: string;
  categoryId: string;
  createdByUserId: string;
  title: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  experienceMin: number;
  experienceMax: number;
  description: string;
  responsibilities: string[];
  qualifications: string[];
  skills: string[];
  benefits: string[];
  deadline: string;
  status: JobStatus;
  viewsCount: number;
  openings: number;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavedJob {
  id: string;
  userId: string;
  jobId: string;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  applicantId: string;
  resumeId?: string;
  assignedRecruiterId?: string;
  coverLetter: string;
  status: ApplicationStatus;
  score: number; // 0-100 manual recruiter rubric score
  recruiterNotes: string;
  appliedAt: string;
  updatedAt: string;
}

export interface ApplicationStatusHistory {
  id: string;
  applicationId: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  changedByUserId: string;
  note: string;
  createdAt: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  jobId: string;
  candidateId: string;
  interviewerId: string;
  companyId: string;
  round: 'Screening' | 'Technical' | 'System Design' | 'HR Round' | 'Final Executive';
  scheduledAt: string;
  durationMinutes: number;
  meetingLink: string;
  locationType: 'Online' | 'On-site';
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewFeedback {
  id: string;
  interviewId: string;
  interviewerId: string;
  technicalScore: number; // 1-5
  communicationScore: number; // 1-5
  problemSolvingScore: number; // 1-5
  recommendation: 'Strong Hire' | 'Hire' | 'Hold' | 'No Hire';
  comments: string;
  createdAt: string;
}

export interface AssessmentQuestion {
  id: string;
  assessmentId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  points: number;
  difficulty?: 'Entry' | 'Intermediate' | 'Senior';
}

export interface Assessment {
  id: string;
  title: string;
  category: 'Technical MCQ' | 'System Design' | 'Aptitude' | 'SQL & Backend';
  description: string;
  durationMinutes: number;
  passingScore: number;
  difficulty: 'Entry' | 'Intermediate' | 'Senior';
  randomizeQuestions?: boolean;
  createdByUserId: string;
  createdAt: string;
}

export interface AssessmentResult {
  id: string;
  assessmentId: string;
  userId: string;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  timeTakenSeconds: number;
  answers: number[];
  completedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: 'application' | 'interview' | 'job_alert' | 'system' | 'message' | 'assessment';
  isRead: boolean;
  linkView?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  subject: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface CareerArticle {
  id: string;
  title: string;
  category: 'Interview Prep' | 'Resume Guide' | 'Skill Roadmap' | 'Salary Strategy' | 'Career Growth';
  summary: string;
  content: string;
  authorName: string;
  authorRole: string;
  readMinutes: number;
  imageUrl?: string;
  publishedAt: string;
}

export interface ConsultantAppointment {
  id: string;
  consultantId: string;
  candidateId: string;
  topic: string;
  scheduledAt: string;
  durationMinutes: number;
  meetingLink: string;
  status: 'Requested' | 'Confirmed' | 'Completed' | 'Cancelled';
  careerPlan: string;
  feedback: string;
  createdAt: string;
}

export interface CompanyVerification {
  id: string;
  companyId: string;
  submittedByUserId: string;
  registrationNumber: string;
  taxDocumentName: string;
  notes: string;
  status: VerificationStatus;
  reviewedByUserId?: string;
  reviewNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Complaint {
  id: string;
  reporterId: string;
  targetType: 'JOB' | 'COMPANY' | 'USER' | 'PLATFORM';
  targetId?: string;
  subject: string;
  description: string;
  severity: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'Investigating' | 'Resolved' | 'Dismissed';
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorUserId: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  requireJobModeration: boolean;
  allowPublicRegistration: boolean;
  maxApplicationsPerDay: number;
  defaultCurrency: string;
  maintenanceNotice: string;
  updatedAt: string;
}

export interface CompanyReview {
  id: string;
  companyId: string;
  authorId: string;
  authorName: string;
  rating: number;
  title: string;
  pros: string;
  cons: string;
  createdAt: string;
}

export interface JobAlert {
  id: string;
  userId: string;
  keyword: string;
  location: string;
  workMode: string;
  isActive: boolean;
  createdAt: string;
}

export interface Subscription {
  id: string;
  companyId: string;
  plan: 'Starter' | 'Growth' | 'Enterprise';
  monthlyAmountUsd: number;
  status: 'Active' | 'Trial' | 'Past Due';
  renewalDate: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: 'ALL' | 'JOB_SEEKER' | 'EMPLOYERS';
  isActive: boolean;
  createdByEmail: string;
  createdAt: string;
}

export interface IndustryItem {
  id: string;
  name: string;
}

export interface MasterSkill {
  id: string;
  name: string;
  category: string;
}

export interface VideoProgress {
  id: string;
  userId: string;
  videoId: string;
  watchedSeconds: number;
  durationSeconds: number;
  percentComplete: number;
  completed: boolean;
  lastWatchedAt: string;
}

export interface VideoOverride {
  videoId: string;
  videoUrl: string;
  provider: 'mp4' | 'webm' | 'youtube' | 'vimeo';
  label?: string;
  updatedByEmail: string;
  updatedAt: string;
}

export interface JobConnectDatabase {
  users: UserRecord[];
  profiles: UserProfile[];
  educations: Education[];
  experiences: Experience[];
  skills: Skill[];
  certifications: Certification[];
  projects: ProjectItem[];
  resumes: Resume[];
  companies: Company[];
  companyEmployees: CompanyEmployee[];
  categories: JobCategory[];
  jobs: Job[];
  savedJobs: SavedJob[];
  applications: JobApplication[];
  statusHistory: ApplicationStatusHistory[];
  interviews: Interview[];
  interviewFeedbacks: InterviewFeedback[];
  assessments: Assessment[];
  assessmentQuestions: AssessmentQuestion[];
  assessmentResults: AssessmentResult[];
  notifications: Notification[];
  messages: Message[];
  articles: CareerArticle[];
  appointments: ConsultantAppointment[];
  verifications: CompanyVerification[];
  complaints: Complaint[];
  auditLogs: AuditLog[];
  faqs: FAQItem[];
  companyReviews: CompanyReview[];
  jobAlerts: JobAlert[];
  subscriptions: Subscription[];
  announcements: Announcement[];
  industries: IndustryItem[];
  masterSkills: MasterSkill[];
  videoProgress: VideoProgress[];
  videoOverrides: VideoOverride[];
  settings: PlatformSettings;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: 'Super Admin',
  [UserRole.COMPANY_ADMIN]: 'Company',
  [UserRole.HR_MANAGER]: 'HR Manager',
  [UserRole.RECRUITER]: 'Recruiter',
  [UserRole.JOB_SEEKER]: 'Job Seeker',
  [UserRole.CAREER_CONSULTANT]: 'Career Consultant',
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  [ApplicationStatus.APPLIED]: 'Applied',
  [ApplicationStatus.UNDER_REVIEW]: 'Under Review',
  [ApplicationStatus.SHORTLISTED]: 'Shortlisted',
  [ApplicationStatus.ASSESSMENT]: 'Assessment',
  [ApplicationStatus.INTERVIEW_SCHEDULED]: 'Interview',
  [ApplicationStatus.SELECTED]: 'Selected',
  [ApplicationStatus.REJECTED]: 'Rejected',
  [ApplicationStatus.WITHDRAWN]: 'Withdrawn',
};

export const PIPELINE_STAGES: ApplicationStatus[] = [
  ApplicationStatus.APPLIED,
  ApplicationStatus.UNDER_REVIEW,
  ApplicationStatus.SHORTLISTED,
  ApplicationStatus.ASSESSMENT,
  ApplicationStatus.INTERVIEW_SCHEDULED,
  ApplicationStatus.SELECTED,
  ApplicationStatus.REJECTED,
];
