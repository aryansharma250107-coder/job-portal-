"""Django REST Framework serializers for SmartHire."""
from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import (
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

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "status",
            "company",
            "headline",
            "location",
            "email_verified",
            "created_at",
        ]
        read_only_fields = ["id", "status", "email_verified", "created_at"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["email", "password", "first_name", "last_name", "role"]

    def validate_role(self, value: str) -> str:
        allowed = {"JOB_SEEKER", "COMPANY", "HR_MANAGER"}
        if value not in allowed:
            raise serializers.ValidationError("Self-registration is not permitted for this role.")
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data, username=validated_data["email"])
        user.set_password(password)
        user.save()
        return user


class JobCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = JobCategory
        fields = "__all__"


class IndustrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Industry
        fields = "__all__"


class MasterSkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = MasterSkill
        fields = "__all__"


class CompanySerializer(serializers.ModelSerializer):
    average_rating = serializers.FloatField(read_only=True, required=False)
    review_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = Company
        fields = "__all__"
        read_only_fields = ["verification_status", "verified_by", "created_at", "updated_at"]


class CompanyReviewSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="author.get_full_name", read_only=True)

    class Meta:
        model = CompanyReview
        fields = ["id", "company", "author", "author_name", "rating", "title", "pros", "cons", "created_at"]
        read_only_fields = ["id", "author", "created_at"]


class JobSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)

    class Meta:
        model = Job
        fields = "__all__"
        read_only_fields = ["created_by", "created_at", "updated_at"]


class JobAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobAlert
        fields = "__all__"
        read_only_fields = ["user", "created_at"]


class ResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resume
        fields = "__all__"
        read_only_fields = ["user", "created_at", "updated_at"]


class ApplicationSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source="job.title", read_only=True)
    candidate_name = serializers.CharField(source="candidate.get_full_name", read_only=True)

    class Meta:
        model = Application
        fields = "__all__"
        read_only_fields = ["candidate", "match_score", "created_at", "updated_at"]


class InterviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interview
        fields = "__all__"
        read_only_fields = ["created_at"]


class AssessmentQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssessmentQuestion
        fields = ["id", "assessment", "prompt", "options", "correct_index", "difficulty", "points"]


class AssessmentQuestionPublicSerializer(serializers.ModelSerializer):
    """Omits correct_index when served to candidates taking a timed assessment."""

    class Meta:
        model = AssessmentQuestion
        fields = ["id", "prompt", "options", "difficulty", "points"]


class AssessmentSerializer(serializers.ModelSerializer):
    questions = AssessmentQuestionPublicSerializer(many=True, read_only=True)

    class Meta:
        model = Assessment
        fields = "__all__"
        read_only_fields = ["created_by", "created_at"]


class AssessmentAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssessmentAttempt
        fields = "__all__"
        read_only_fields = ["candidate", "score", "passed", "submitted_at"]


class SubscriptionSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.name", read_only=True)

    class Meta:
        model = Subscription
        fields = "__all__"


class AnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Announcement
        fields = "__all__"
        read_only_fields = ["created_by", "created_at"]


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = "__all__"
        read_only_fields = ["user", "created_at"]
