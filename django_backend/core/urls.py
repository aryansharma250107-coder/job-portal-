"""URL routes for SmartHire core REST API."""
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AIDraftJDView,
    AIImproveSummaryView,
    AIMatchView,
    AIRankCandidatesView,
    AIResumeParseView,
    AnnouncementListView,
    ApplicationViewSet,
    AssessmentViewSet,
    CompanyViewSet,
    IndustryViewSet,
    InterviewViewSet,
    JobAlertViewSet,
    JobViewSet,
    MasterSkillViewSet,
    MeView,
    NotificationViewSet,
    RegisterView,
    ResumeViewSet,
    SubscriptionViewSet,
    TaxonomyViewSet,
)

router = DefaultRouter()
router.register("companies", CompanyViewSet, basename="company")
router.register("jobs", JobViewSet, basename="job")
router.register("applications", ApplicationViewSet, basename="application")
router.register("job-alerts", JobAlertViewSet, basename="job-alert")
router.register("resumes", ResumeViewSet, basename="resume")
router.register("interviews", InterviewViewSet, basename="interview")
router.register("assessments", AssessmentViewSet, basename="assessment")
router.register("announcements", AnnouncementListView, basename="announcement")
router.register("notifications", NotificationViewSet, basename="notification")
router.register("admin/categories", TaxonomyViewSet, basename="admin-category")
router.register("admin/industries", IndustryViewSet, basename="admin-industry")
router.register("admin/skills", MasterSkillViewSet, basename="admin-skill")
router.register("admin/subscriptions", SubscriptionViewSet, basename="admin-subscription")

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/me/", MeView.as_view(), name="me"),
    path("ai/rank-candidates/", AIRankCandidatesView.as_view(), name="ai-rank"),
    path("ai/parse-resume/", AIResumeParseView.as_view(), name="ai-parse-resume"),
    path("ai/improve-summary/", AIImproveSummaryView.as_view(), name="ai-improve-summary"),
    path("ai/match/", AIMatchView.as_view(), name="ai-match"),
    path("ai/draft-jd/", AIDraftJDView.as_view(), name="ai-draft-jd"),
    path("", include(router.urls)),
]
