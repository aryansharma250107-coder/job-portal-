from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class User(AbstractUser):
    class Role(models.TextChoices):
        SUPER_ADMIN = "SUPER_ADMIN", "Super Admin"
        HR_MANAGER = "HR_MANAGER", "HR Manager"
        COMPANY = "COMPANY", "Company"
        JOB_SEEKER = "JOB_SEEKER", "Job Seeker"

    email = models.EmailField(unique=True, db_index=True)
    role = models.CharField(max_length=24, choices=Role.choices, default=Role.JOB_SEEKER, db_index=True)
    is_email_verified = models.BooleanField(default=False)
    is_suspended = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    class Meta:
        db_table = "sh_users"
        indexes = [models.Index(fields=["role", "is_active"])]


class Skill(TimeStampedModel):
    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=90, unique=True)
    category = models.CharField(max_length=80, blank=True)

    class Meta:
        db_table = "sh_skills"
        ordering = ["name"]


class JobCategory(TimeStampedModel):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True)
    description = models.TextField(blank=True)

    class Meta:
        db_table = "sh_job_categories"
        ordering = ["name"]


class CandidateProfile(TimeStampedModel):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="candidate_profile")
    headline = models.CharField(max_length=200, blank=True)
    bio = models.TextField(blank=True)
    phone = models.CharField(max_length=32, blank=True)
    location = models.CharField(max_length=140, blank=True, db_index=True)
    experience_years = models.PositiveSmallIntegerField(default=0)
    expected_salary = models.CharField(max_length=80, blank=True)
    linkedin_url = models.URLField(blank=True)
    portfolio_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    skills = models.ManyToManyField(Skill, through="CandidateSkill", related_name="candidates")
    profile_completion = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "sh_candidate_profiles"


class CandidateSkill(TimeStampedModel):
    class Proficiency(models.TextChoices):
        BEGINNER = "BEGINNER", "Beginner"
        INTERMEDIATE = "INTERMEDIATE", "Intermediate"
        ADVANCED = "ADVANCED", "Advanced"
        EXPERT = "EXPERT", "Expert"

    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE)
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE)
    proficiency = models.CharField(max_length=20, choices=Proficiency.choices, default=Proficiency.INTERMEDIATE)
    years = models.PositiveSmallIntegerField(default=1)

    class Meta:
        db_table = "sh_candidate_skills"
        constraints = [models.UniqueConstraint(fields=["candidate", "skill"], name="uniq_candidate_skill")]


class CompanyProfile(TimeStampedModel):
    class VerificationStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"

    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="company_profile")
    name = models.CharField(max_length=160, db_index=True)
    slug = models.SlugField(max_length=180, unique=True)
    industry = models.CharField(max_length=120, db_index=True)
    size = models.CharField(max_length=60, blank=True)
    headquarters = models.CharField(max_length=180, blank=True)
    website = models.URLField(blank=True)
    linkedin_url = models.URLField(blank=True)
    description = models.TextField(blank=True)
    logo = models.ImageField(upload_to="companies/logos/", null=True, blank=True)
    banner = models.ImageField(upload_to="companies/banners/", null=True, blank=True)
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.PENDING, db_index=True
    )

    class Meta:
        db_table = "sh_company_profiles"


class HRProfile(TimeStampedModel):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="hr_profile")
    company = models.ForeignKey(CompanyProfile, on_delete=models.CASCADE, related_name="hr_members")
    job_title = models.CharField(max_length=120, default="HR Manager")
    department = models.CharField(max_length=100, default="Talent Acquisition")
    can_publish_jobs = models.BooleanField(default=True)
    can_manage_assessments = models.BooleanField(default=True)

    class Meta:
        db_table = "sh_hr_profiles"


class Education(TimeStampedModel):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="educations")
    institution = models.CharField(max_length=180)
    degree = models.CharField(max_length=120)
    field_of_study = models.CharField(max_length=120)
    start_year = models.PositiveSmallIntegerField()
    end_year = models.PositiveSmallIntegerField(null=True, blank=True)
    grade = models.CharField(max_length=40, blank=True)

    class Meta:
        db_table = "sh_educations"


class Experience(TimeStampedModel):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="experiences")
    company = models.CharField(max_length=160)
    title = models.CharField(max_length=160)
    location = models.CharField(max_length=140, blank=True)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    is_current = models.BooleanField(default=False)
    description = models.TextField(blank=True)

    class Meta:
        db_table = "sh_experiences"


class Certification(TimeStampedModel):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="certifications")
    name = models.CharField(max_length=180)
    issuer = models.CharField(max_length=140)
    issue_year = models.PositiveSmallIntegerField()
    credential_id = models.CharField(max_length=100, blank=True)

    class Meta:
        db_table = "sh_certifications"


class Resume(TimeStampedModel):
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="resumes")
    title = models.CharField(max_length=160)
    template = models.CharField(max_length=32, default="executive")
    summary = models.TextField(blank=True)
    parsed_text = models.TextField(blank=True)
    file = models.FileField(upload_to="resumes/", null=True, blank=True)
    is_primary = models.BooleanField(default=False)

    class Meta:
        db_table = "sh_resumes"


class Job(TimeStampedModel):
    class WorkMode(models.TextChoices):
        REMOTE = "REMOTE", "Remote"
        HYBRID = "HYBRID", "Hybrid"
        ONSITE = "ONSITE", "On-site"

    class EmploymentType(models.TextChoices):
        FULL_TIME = "FULL_TIME", "Full-time"
        PART_TIME = "PART_TIME", "Part-time"
        CONTRACT = "CONTRACT", "Contract"
        INTERNSHIP = "INTERNSHIP", "Internship"

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PENDING_REVIEW = "PENDING_REVIEW", "Pending Review"
        PUBLISHED = "PUBLISHED", "Published"
        PAUSED = "PAUSED", "Paused"
        CLOSED = "CLOSED", "Closed"

    company = models.ForeignKey(CompanyProfile, on_delete=models.CASCADE, related_name="jobs")
    category = models.ForeignKey(JobCategory, on_delete=models.PROTECT, related_name="jobs")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    title = models.CharField(max_length=180, db_index=True)
    location = models.CharField(max_length=140, db_index=True)
    work_mode = models.CharField(max_length=16, choices=WorkMode.choices, db_index=True)
    employment_type = models.CharField(max_length=20, choices=EmploymentType.choices, db_index=True)
    salary_min = models.PositiveIntegerField()
    salary_max = models.PositiveIntegerField()
    currency = models.CharField(max_length=8, default="USD")
    experience_min = models.PositiveSmallIntegerField(default=0)
    experience_max = models.PositiveSmallIntegerField(default=10)
    description = models.TextField()
    qualifications = models.TextField(blank=True)
    deadline = models.DateField(db_index=True)
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.DRAFT, db_index=True)
    required_skills = models.ManyToManyField(Skill, through="JobSkill", related_name="jobs")

    class Meta:
        db_table = "sh_jobs"
        indexes = [models.Index(fields=["status", "category", "-created_at"])]
        constraints = [
            models.CheckConstraint(condition=models.Q(salary_max__gte=models.F("salary_min")), name="chk_job_salary_range"),
        ]


class JobSkill(models.Model):
    job = models.ForeignKey(Job, on_delete=models.CASCADE)
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE)
    is_required = models.BooleanField(default=True)

    class Meta:
        db_table = "sh_job_skills"
        constraints = [models.UniqueConstraint(fields=["job", "skill"], name="uniq_job_skill")]


class JobApplication(TimeStampedModel):
    class Stage(models.TextChoices):
        APPLIED = "APPLIED", "Applied"
        UNDER_REVIEW = "UNDER_REVIEW", "Under Review"
        SHORTLISTED = "SHORTLISTED", "Shortlisted"
        ASSESSMENT = "ASSESSMENT", "Assessment"
        INTERVIEW = "INTERVIEW", "Interview"
        SELECTED = "SELECTED", "Selected"
        REJECTED = "REJECTED", "Rejected"
        WITHDRAWN = "WITHDRAWN", "Withdrawn"

    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name="applications")
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="applications")
    resume = models.ForeignKey(Resume, on_delete=models.SET_NULL, null=True, blank=True)
    cover_letter = models.TextField()
    stage = models.CharField(max_length=24, choices=Stage.choices, default=Stage.APPLIED, db_index=True)
    match_score = models.PositiveSmallIntegerField(default=0, validators=[MaxValueValidator(100)])
    hr_override_score = models.PositiveSmallIntegerField(null=True, blank=True, validators=[MaxValueValidator(100)])
    hr_notes = models.TextField(blank=True)

    class Meta:
        db_table = "sh_job_applications"
        constraints = [models.UniqueConstraint(fields=["job", "candidate"], name="uniq_job_candidate_app")]
        indexes = [models.Index(fields=["job", "stage", "-created_at"])]


class SavedJob(TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_jobs")
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name="saved_by")

    class Meta:
        db_table = "sh_saved_jobs"
        constraints = [models.UniqueConstraint(fields=["user", "job"], name="uniq_saved_job")]


class Interview(TimeStampedModel):
    class Status(models.TextChoices):
        SCHEDULED = "SCHEDULED", "Scheduled"
        RESCHEDULED = "RESCHEDULED", "Rescheduled"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    application = models.ForeignKey(JobApplication, on_delete=models.CASCADE, related_name="interviews")
    interviewer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="assigned_interviews")
    round_name = models.CharField(max_length=60)
    scheduled_at = models.DateTimeField(db_index=True)
    duration_minutes = models.PositiveSmallIntegerField(default=45)
    mode = models.CharField(max_length=20, default="ONLINE")
    meeting_link = models.URLField(blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.SCHEDULED)

    class Meta:
        db_table = "sh_interviews"


class InterviewFeedback(TimeStampedModel):
    interview = models.ForeignKey(Interview, on_delete=models.CASCADE, related_name="feedbacks")
    reviewer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    technical_score = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    communication_score = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    problem_solving_score = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    recommendation = models.CharField(max_length=30)
    comments = models.TextField()

    class Meta:
        db_table = "sh_interview_feedbacks"
        constraints = [models.UniqueConstraint(fields=["interview", "reviewer"], name="uniq_interview_reviewer")]


class Assessment(TimeStampedModel):
    company = models.ForeignKey(CompanyProfile, on_delete=models.CASCADE, null=True, blank=True, related_name="assessments")
    title = models.CharField(max_length=180)
    category = models.CharField(max_length=60)
    difficulty = models.CharField(max_length=30, default="Intermediate")
    duration_minutes = models.PositiveSmallIntegerField(default=15)
    passing_score = models.PositiveSmallIntegerField(default=70, validators=[MaxValueValidator(100)])
    randomize_questions = models.BooleanField(default=True)

    class Meta:
        db_table = "sh_assessments"


class AssessmentQuestion(TimeStampedModel):
    assessment = models.ForeignKey(Assessment, on_delete=models.CASCADE, related_name="questions")
    prompt = models.TextField()
    difficulty = models.CharField(max_length=20, default="Intermediate")
    explanation = models.TextField(blank=True)
    points = models.PositiveSmallIntegerField(default=10)

    class Meta:
        db_table = "sh_assessment_questions"


class AssessmentOption(models.Model):
    question = models.ForeignKey(AssessmentQuestion, on_delete=models.CASCADE, related_name="options")
    label = models.CharField(max_length=300)
    is_correct = models.BooleanField(default=False)

    class Meta:
        db_table = "sh_assessment_options"


class AssessmentAttempt(TimeStampedModel):
    assessment = models.ForeignKey(Assessment, on_delete=models.CASCADE, related_name="attempts")
    candidate = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="assessment_attempts")
    score_percent = models.PositiveSmallIntegerField(default=0)
    passed = models.BooleanField(default=False)
    time_taken_seconds = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "sh_assessment_attempts"


class AssessmentAnswer(models.Model):
    attempt = models.ForeignKey(AssessmentAttempt, on_delete=models.CASCADE, related_name="answers")
    question = models.ForeignKey(AssessmentQuestion, on_delete=models.CASCADE)
    selected_option = models.ForeignKey(AssessmentOption, on_delete=models.SET_NULL, null=True)
    is_correct = models.BooleanField(default=False)

    class Meta:
        db_table = "sh_assessment_answers"
        constraints = [models.UniqueConstraint(fields=["attempt", "question"], name="uniq_attempt_question")]


class Notification(TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    title = models.CharField(max_length=160)
    body = models.TextField()
    category = models.CharField(max_length=40, default="system")
    is_read = models.BooleanField(default=False, db_index=True)

    class Meta:
        db_table = "sh_notifications"


class Message(TimeStampedModel):
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_messages")
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="received_messages")
    subject = models.CharField(max_length=180)
    body = models.TextField()
    is_read = models.BooleanField(default=False)

    class Meta:
        db_table = "sh_messages"


class CompanyReview(TimeStampedModel):
    company = models.ForeignKey(CompanyProfile, on_delete=models.CASCADE, related_name="reviews")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="company_reviews")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    title = models.CharField(max_length=160)
    pros = models.TextField()
    cons = models.TextField(blank=True)

    class Meta:
        db_table = "sh_company_reviews"
        constraints = [models.UniqueConstraint(fields=["company", "author"], name="uniq_company_review_author")]


class JobAlert(TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="job_alerts")
    keyword = models.CharField(max_length=120)
    location = models.CharField(max_length=120, blank=True)
    work_mode = models.CharField(max_length=20, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "sh_job_alerts"


class Subscription(TimeStampedModel):
    class Plan(models.TextChoices):
        FREE = "FREE", "Starter"
        GROWTH = "GROWTH", "Growth"
        ENTERPRISE = "ENTERPRISE", "Enterprise"

    company = models.ForeignKey(CompanyProfile, on_delete=models.CASCADE, related_name="subscriptions")
    plan = models.CharField(max_length=24, choices=Plan.choices, default=Plan.FREE)
    monthly_amount_usd = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    status = models.CharField(max_length=20, default="ACTIVE")
    renewal_date = models.DateField()

    class Meta:
        db_table = "sh_subscriptions"


class ActivityLog(TimeStampedModel):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=80, db_index=True)
    entity_type = models.CharField(max_length=80)
    entity_id = models.CharField(max_length=80)
    details = models.TextField(blank=True)

    class Meta:
        db_table = "sh_activity_logs"
        ordering = ["-created_at"]
