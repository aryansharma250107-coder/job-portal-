import { SectionHeader } from '../ui/Primitives';

const MODEL_INVENTORY = [
  ['CustomUser', 'email (UNIQUE), role (ENUM), company_id (FK), is_active, is_email_verified', 'idx_user_role_email'],
  ['UserProfile', 'user_id (1:1 FK), headline, bio, linkedin_url, portfolio_url, preferences JSON', 'PK(id), UNIQUE(user_id)'],
  ['Company', 'slug (UNIQUE), industry, size, verification_status, brand_color', 'idx_company_verified'],
  ['CompanyEmployee', 'company_id (FK), user_id (FK), department, job_title, role', 'UNIQUE(company_id, user_id)'],
  ['Education', 'user_id (FK), institution, degree, field_of_study, start_year, end_year', 'idx_edu_user'],
  ['Experience', 'user_id (FK), company, title, start_date, end_date, is_current', 'idx_exp_user'],
  ['Skill', 'user_id (FK), name, proficiency, years', 'idx_skill_user_name'],
  ['Certification', 'user_id (FK), name, issuer, issue_year, credential_id', 'idx_cert_user'],
  ['Resume', 'user_id (FK), template, summary, skills JSON, is_primary', 'idx_resume_user'],
  ['JobCategory', 'name, slug (UNIQUE), description', 'UNIQUE(slug)'],
  ['Job', 'company_id (FK), category_id (FK), work_mode, salary_min/max, status, deadline', 'idx_job_status_cat'],
  ['SavedJob', 'user_id (FK), job_id (FK)', 'UNIQUE(user_id, job_id)'],
  ['JobApplication', 'job_id (FK), applicant_id (FK), resume_id (FK), status, score', 'UNIQUE(job_id, applicant_id)'],
  ['ApplicationStatusHistory', 'application_id (FK), from_status, to_status, changed_by_user_id (FK)', 'idx_hist_app'],
  ['Interview', 'application_id (FK), company_id (FK), round, scheduled_at, status', 'idx_int_company_time'],
  ['InterviewFeedback', 'interview_id (FK), technical/comm/prob scores, recommendation', 'UNIQUE(interview_id, interviewer_id)'],
  ['Assessment', 'title, category, duration_minutes, passing_score, difficulty', 'idx_asm_category'],
  ['AssessmentQuestion', 'assessment_id (FK), prompt, options JSON, correct_index, points', 'idx_q_asm'],
  ['AssessmentResult', 'assessment_id (FK), user_id (FK), score_percent, passed, answers JSON', 'idx_res_user_asm'],
  ['Notification', 'user_id (FK), title, category, is_read, link_view', 'idx_ntf_user_unread'],
  ['Message', 'sender_id (FK), recipient_id (FK), subject, body, is_read', 'idx_msg_threads'],
  ['CareerArticle', 'title, category, summary, content, author_name, read_minutes', 'idx_art_category'],
  ['ConsultantAppointment', 'consultant_id (FK), candidate_id (FK), scheduled_at, career_plan', 'idx_apt_consultant'],
  ['CompanyVerification', 'company_id (FK), registration_number, status, reviewed_by (FK)', 'idx_ver_status'],
  ['Complaint', 'reporter_id (FK), target_type, target_id, severity, status', 'idx_cmp_status'],
  ['AuditLog', 'actor_user_id (FK), action, entity_type, entity_id, created_at', 'idx_audit_time'],
];

const API_CONTRACT = [
  ['POST', '/api/auth/register/', 'Public', 'Register Job Seeker, Company Admin, or Consultant'],
  ['POST', '/api/auth/login/', 'Public', 'Verify scrypt password and issue JWT Bearer token'],
  ['GET / PUT', '/api/profile/me/', 'Authenticated', 'Read/update user profile, links, privacy, and completion %'],
  ['GET', '/api/jobs/', 'Public / Staff', 'Paginated search with keyword, salary, mode, category filters'],
  ['POST / PUT / DELETE', '/api/jobs/:id/', 'Company / HR / Admin', 'Full vacancy lifecycle CRUD with moderation rule'],
  ['POST', '/api/applications/', 'Job Seeker', 'Submit application with composite duplicate guard'],
  ['PATCH', '/api/applications/:id/stage/', 'Recruiter / HR / Admin', 'Move ATS stage, update rubric score, notes, and history'],
  ['POST', '/api/interviews/', 'Recruiter / HR / Admin', 'Schedule interview round and notify candidate'],
  ['POST', '/api/interviews/:id/feedback/', 'Staff', 'Save structured evaluation scorecard'],
  ['GET / POST', '/api/assessments/:id/submit/', 'Authenticated', 'Serve safe questions and auto-grade server-side'],
  ['GET / POST / PUT', '/api/resumes/', 'Authenticated', 'Multi-version printable Resume Builder storage'],
  ['POST', '/api/ai/*', 'Authenticated', 'Server-side Gemini Interactions API (gemini-helium)'],
  ['GET', '/api/analytics/summary/', 'Staff / Admin', 'Chart.js KPI, trend, category, and funnel payloads'],
  ['GET', '/api/analytics/export-csv/', 'HR / Company / Admin', 'Formula-safe RFC-4180 CSV download'],
  ['GET / PATCH', '/api/admin/*', 'Super Admin', 'User suspension, verification approvals, moderation, audit logs'],
];

const DJANGO_MODELS_SNIPPET = `class JobApplication(models.Model):
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name="applications")
    applicant = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name="applications")
    resume = models.ForeignKey(Resume, null=True, blank=True, on_delete=models.SET_NULL)
    status = models.CharField(max_length=32, choices=ApplicationStatus.choices, db_index=True)
    score = models.PositiveSmallIntegerField(default=0)
    recruiter_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "jc_job_applications"
        constraints = [
            models.UniqueConstraint(
                fields=["job", "applicant"],
                name="uniq_job_applicant_application",
            )
        ]
        indexes = [models.Index(fields=["job", "status", "-created_at"])]`;

export function ArchitectureBlueprintView() {
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Backend Architecture & Django / MySQL Blueprint"
        description="Transparent documentation of the live runtime backend alongside the exact Django REST Framework + MySQL migration contract."
      />

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-sm text-blue-950 leading-relaxed space-y-2">
        <p className="font-semibold">Honest Runtime Disclosure</p>
        <p className="text-xs leading-relaxed">
          This hosted preview runs on a real <strong>Node.js / Express REST API</strong> with salted <strong>scrypt</strong> password hashing, <strong>HMAC-SHA256 JWT</strong> role-based access control, persistent JSON relational storage (<code className="font-mono bg-blue-100/80 px-1 rounded">data/jobconnect-db.json</code>), and server-side <strong>Google Gemini API</strong> endpoints. Because Python/Django and MySQL daemons are not available inside this browser-preview runtime, every endpoint and entity strictly mirrors the Django REST Framework + MySQL schema below so your team can swap backends without rewriting frontend contracts.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 font-display">26 Normalized Relational Models</h3>
        </div>
        <table className="w-full text-xs text-left min-w-[700px]">
          <thead className="bg-slate-50 border-b border-slate-200 font-medium text-slate-500">
            <tr>
              <th className="px-6 py-2.5">Model / Table</th>
              <th className="px-4 py-2.5">Key Columns &amp; Foreign Keys</th>
              <th className="px-6 py-2.5">Indexes &amp; Unique Constraints</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {MODEL_INVENTORY.map(([name, cols, idx]) => (
              <tr key={name}>
                <td className="px-6 py-2.5 font-mono font-medium text-slate-900">{name}</td>
                <td className="px-4 py-2.5 text-slate-600">{cols}</td>
                <td className="px-6 py-2.5 font-mono text-blue-800">{idx}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 font-display">REST API Contract (DRF-Compatible)</h3>
        </div>
        <table className="w-full text-xs text-left min-w-[700px]">
          <thead className="bg-slate-50 border-b border-slate-200 font-medium text-slate-500">
            <tr>
              <th className="px-6 py-2.5">Method</th>
              <th className="px-4 py-2.5">Endpoint</th>
              <th className="px-4 py-2.5">RBAC Permission</th>
              <th className="px-6 py-2.5">Purpose</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {API_CONTRACT.map(([method, endpoint, perm, desc]) => (
              <tr key={endpoint}>
                <td className="px-6 py-2.5 font-mono font-semibold text-slate-800 whitespace-nowrap">{method}</td>
                <td className="px-4 py-2.5 font-mono text-blue-800 whitespace-nowrap">{endpoint}</td>
                <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{perm}</td>
                <td className="px-6 py-2.5 text-slate-600">{desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-slate-900 text-slate-100 rounded-xl p-6 overflow-x-auto">
        <p className="text-xs font-medium text-slate-400 mb-3">Reference Django Model Snippet (apps/applications/models.py)</p>
        <pre className="text-xs font-mono leading-relaxed">{DJANGO_MODELS_SNIPPET}</pre>
      </div>
    </div>
  );
}
