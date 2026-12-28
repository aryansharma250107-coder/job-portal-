"""DRF API views for SmartHire – AI-Powered Job Portal & Recruitment Management System."""
import random
from django.db.models import Avg, Count, Q
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .ai_engine import (
    compute_candidate_ranking,
    draft_job_description,
    improve_resume_summary,
    match_candidate_to_job,
    parse_resume_text,
)
from .models import (
    ActivityLog,
    Announcement,
    Application,
    Assessment,
    AssessmentAttempt,
    AssessmentQuestion,
    Company,
    CompanyReview,
    Industry,
    Interview,
    Job,
    JobAlert,
    JobCategory,
    MasterSkill,
    Notification,
    Resume,
    Subscription,
)
from .permissions import IsCompanyStaff, IsSuperAdmin
from .serializers import (
    AnnouncementSerializer,
    ApplicationSerializer,
    AssessmentAttemptSerializer,
    AssessmentQuestionSerializer,
    AssessmentSerializer,
    CompanyReviewSerializer,
    CompanySerializer,
    IndustrySerializer,
    InterviewSerializer,
    JobAlertSerializer,
    JobCategorySerializer,
    JobSerializer,
    MasterSkillSerializer,
    NotificationSerializer,
    RegisterSerializer,
    ResumeSerializer,
    SubscriptionSerializer,
    UserSerializer,
)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        ActivityLog.objects.create(actor=user, action="REGISTER", entity_type="User", entity_id=str(user.id))
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class CompanyViewSet(viewsets.ModelViewSet):
    queryset = Company.objects.annotate(
        average_rating=Avg("reviews__rating"),
        review_count=Count("reviews"),
    )
    serializer_class = CompanySerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "reviews"]:
            return [permissions.AllowAny()]
        if self.action in ["verify"]:
            return [IsSuperAdmin()]
        return [permissions.IsAuthenticated()]

    @action(detail=True, methods=["post"], permission_classes=[IsSuperAdmin])
    def verify(self, request, pk=None):
        company = self.get_object()
        next_status = request.data.get("verification_status")
        if next_status not in {"VERIFIED", "REJECTED", "PENDING"}:
            return Response({"detail": "Invalid verification status."}, status=400)
        company.verification_status = next_status
        company.verified_by = request.user
        company.save(update_fields=["verification_status", "verified_by", "updated_at"])
        ActivityLog.objects.create(actor=request.user, action=f"COMPANY_{next_status}", entity_type="Company", entity_id=str(company.id))
        return Response(CompanySerializer(company).data)

    @action(detail=True, methods=["get", "post"], permission_classes=[permissions.IsAuthenticatedOrReadOnly])
    def reviews(self, request, pk=None):
        company = self.get_object()
        if request.method == "GET":
            return Response(CompanyReviewSerializer(company.reviews.select_related("author"), many=True).data)
        serializer = CompanyReviewSerializer(data={**request.data, "company": company.id})
        serializer.is_valid(raise_exception=True)
        review, created = CompanyReview.objects.update_or_create(
            company=company,
            author=request.user,
            defaults={
                "rating": serializer.validated_data["rating"],
                "title": serializer.validated_data["title"],
                "pros": serializer.validated_data.get("pros", ""),
                "cons": serializer.validated_data.get("cons", ""),
            },
        )
        return Response(CompanyReviewSerializer(review).data, status=201 if created else 200)


class JobViewSet(viewsets.ModelViewSet):
    serializer_class = JobSerializer

    def get_queryset(self):
        qs = Job.objects.select_related("company", "category")
        if not self.request.user.is_authenticated or self.request.user.role == "JOB_SEEKER":
            qs = qs.filter(status="PUBLISHED")
        q = self.request.query_params.get("q")
        if q:
            qs = qs.filter(Q(title__icontains=q) | Q(description__icontains=q) | Q(location__icontains=q))
        work_mode = self.request.query_params.get("work_mode")
        if work_mode:
            qs = qs.filter(work_mode=work_mode)
        return qs.order_by("-created_at")

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        return [IsCompanyStaff()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user, company=self.request.user.company)


class ApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = ApplicationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Application.objects.select_related("job", "candidate")
        if user.role == "SUPER_ADMIN":
            return qs
        if user.role in {"COMPANY", "HR_MANAGER"} and user.company_id:
            return qs.filter(job__company_id=user.company_id)
        return qs.filter(candidate=user)

    def perform_create(self, serializer):
        app = serializer.save(candidate=self.request.user, status="APPLIED")
        ActivityLog.objects.create(actor=self.request.user, action="APPLICATION_SUBMITTED", entity_type="Application", entity_id=str(app.id))


class JobAlertViewSet(viewsets.ModelViewSet):
    serializer_class = JobAlertSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return JobAlert.objects.filter(user=self.request.user).order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ResumeViewSet(viewsets.ModelViewSet):
    serializer_class = ResumeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Resume.objects.filter(user=self.request.user).order_by("-updated_at")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class InterviewViewSet(viewsets.ModelViewSet):
    serializer_class = InterviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Interview.objects.select_related("application__job", "application__candidate")
        if user.role == "SUPER_ADMIN":
            return qs
        if user.role in {"COMPANY", "HR_MANAGER"} and user.company_id:
            return qs.filter(application__job__company_id=user.company_id)
        return qs.filter(application__candidate=user)


class AssessmentViewSet(viewsets.ModelViewSet):
    queryset = Assessment.objects.prefetch_related("questions")
    serializer_class = AssessmentSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "take", "submit"]:
            return [permissions.IsAuthenticated()]
        return [IsCompanyStaff()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["get"])
    def take(self, request, pk=None):
        assessment = self.get_object()
        questions = list(assessment.questions.all())
        if assessment.randomize_questions:
            random.shuffle(questions)
        return Response(
            {
                "id": assessment.id,
                "title": assessment.title,
                "duration_minutes": assessment.duration_minutes,
                "randomize_questions": assessment.randomize_questions,
                "questions": AssessmentQuestionPublicSerializer(questions, many=True).data,
            }
        )

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        assessment = self.get_object()
        answers_by_id = request.data.get("answers_by_id", {})
        total_points = 0
        earned_points = 0
        for question in assessment.questions.all():
            total_points += question.points
            if answers_by_id.get(str(question.id)) == question.correct_index:
                earned_points += question.points
        pct = round((earned_points / total_points) * 100) if total_points else 0
        attempt = AssessmentAttempt.objects.create(
            assessment=assessment,
            candidate=request.user,
            answers=answers_by_id,
            score=pct,
            passed=pct >= assessment.passing_score,
            submitted_at=timezone.now(),
        )
        return Response(AssessmentAttemptSerializer(attempt).data, status=201)

    @action(detail=True, methods=["post"], permission_classes=[IsCompanyStaff])
    def add_question(self, request, pk=None):
        assessment = self.get_object()
        serializer = AssessmentQuestionSerializer(data={**request.data, "assessment": assessment.id})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=201)


class AnnouncementListView(viewsets.ModelViewSet):
    serializer_class = AnnouncementSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated and self.request.user.role == "SUPER_ADMIN":
            return Announcement.objects.order_by("-created_at")
        return Announcement.objects.filter(is_active=True).order_by("-created_at")

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        return [IsSuperAdmin()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class TaxonomyViewSet(viewsets.ModelViewSet):
    permission_classes = [IsSuperAdmin]
    queryset = JobCategory.objects.all()
    serializer_class = JobCategorySerializer


class IndustryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsSuperAdmin]
    queryset = Industry.objects.all()
    serializer_class = IndustrySerializer


class MasterSkillViewSet(viewsets.ModelViewSet):
    permission_classes = [IsSuperAdmin]
    queryset = MasterSkill.objects.all()
    serializer_class = MasterSkillSerializer


class SubscriptionViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsSuperAdmin]
    queryset = Subscription.objects.select_related("company").order_by("-started_at")
    serializer_class = SubscriptionSerializer


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by("-created_at")


class AIRankCandidatesView(APIView):
    permission_classes = [IsCompanyStaff]

    def post(self, request):
        job_id = request.data.get("job_id")
        job = Job.objects.filter(id=job_id).first()
        if not job:
            return Response({"detail": "Job not found."}, status=404)
        apps = Application.objects.filter(job=job).select_related("candidate")
        payload = [
            {
                "application_id": a.id,
                "candidate_name": a.candidate.get_full_name() or a.candidate.email,
                "status": a.status,
                "years_experience": getattr(a.candidate, "years_experience", 3),
                "skills": list(a.candidate.skills.values_list("name", flat=True)) if hasattr(a.candidate, "skills") else [],
            }
            for a in apps
        ]
        result = compute_candidate_ranking(job.title, job.required_skills or [], payload)
        return Response(result)


class AIResumeParseView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        return Response(parse_resume_text(request.data.get("text", "")))


class AIImproveSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        return Response(
            improve_resume_summary(
                request.data.get("summary", ""),
                request.data.get("target_role", ""),
                request.data.get("skills", []),
            )
        )


class AIMatchView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        return Response(
            match_candidate_to_job(
                request.data.get("candidate_skills", []),
                request.data.get("job_skills", []),
                request.data.get("job_title", ""),
            )
        )


class AIDraftJDView(APIView):
    permission_classes = [IsCompanyStaff]

    def post(self, request):
        return Response(
            draft_job_description(
                request.data.get("title", ""),
                request.data.get("skills", []),
                request.data.get("experience_level", "Mid-Level"),
            )
        )
