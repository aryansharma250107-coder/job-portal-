from rest_framework.permissions import BasePermission


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "SUPER_ADMIN")


class IsCompanyOrHR(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("COMPANY", "HR_MANAGER", "SUPER_ADMIN")
        )


class IsJobSeeker(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "JOB_SEEKER")


class IsApplicationOwnerOrCompanyStaff(BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if user.role == "SUPER_ADMIN":
            return True
        if user.role == "JOB_SEEKER":
            return obj.candidate.user_id == user.id
        if user.role == "COMPANY":
            return obj.job.company.owner_id == user.id
        if user.role == "HR_MANAGER":
            return hasattr(user, "hr_profile") and obj.job.company_id == user.hr_profile.company_id
        return False
