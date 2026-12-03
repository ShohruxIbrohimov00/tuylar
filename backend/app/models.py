"""Barcha modellar ro'yxati — Alembic va testlar metadata'ni shu yerdan oladi."""

from app.core.db import Base
from app.modules.audit.models import AuditLog
from app.modules.auth.models import RefreshToken, TelegramLoginRequest
from app.modules.bookings.models import InquiryMessage, Offer
from app.modules.budget.models import BudgetCategory, Expense, ExpensePayment
from app.modules.guests.models import Guest, GuestGroup, RsvpResponse
from app.modules.invitations.models import InvitationSite, InvitationTemplate, InvitationView
from app.modules.media.models import Media
from app.modules.notifications.models import Notification
from app.modules.reference.models import Category, CategoryAttribute, District, Feature, Region, VenueType
from app.modules.tasks.models import Task, TaskTemplate, TimelineEvent
from app.modules.users.models import User
from app.modules.vendors.models import (
    Favorite,
    Inquiry,
    Review,
    Vendor,
    VendorBusyDate,
    VendorDeliveryZone,
    VendorFeature,
    VendorPortfolio,
    VendorService,
    VenueDetail,
    VenueHall,
)
from app.modules.wedding_vendors.models import WeddingVendor
from app.modules.weddings.models import Wedding, WeddingMember, WeddingMemberInvite

__all__ = [
    "Base", "AuditLog", "InquiryMessage", "Offer", "RefreshToken", "TelegramLoginRequest", "BudgetCategory", "Expense",
    "ExpensePayment",
    "Guest", "GuestGroup", "RsvpResponse", "InvitationSite", "InvitationTemplate", "InvitationView",
    "Media", "Notification", "Category", "CategoryAttribute", "District", "Feature", "Region", "VenueType",
    "Favorite", "Inquiry", "Review", "Vendor", "VenueDetail", "VenueHall", "VendorFeature", "VendorService",
    "VendorPortfolio", "VendorBusyDate", "VendorDeliveryZone", "WeddingVendor",
    "Task", "TaskTemplate", "TimelineEvent", "User", "Wedding", "WeddingMember", "WeddingMemberInvite",
]
