"""Platforma rollari → huquqlar. Loyiha (to'y) ichidagi rollar `modules/weddings/access.py` da."""

from app.modules.users.models import UserRole

ROLE_PERMISSIONS: dict[UserRole, set[str]] = {
    UserRole.couple: {"weddings:create"},
    UserRole.vendor: {"weddings:create"},
    UserRole.moderator: {"vendors:moderate", "reviews:moderate", "audit:read", "users:read"},
    UserRole.admin: {"*"},
}


def has_permission(role: UserRole, permission: str) -> bool:
    perms = ROLE_PERMISSIONS.get(role, set())
    return "*" in perms or permission in perms
