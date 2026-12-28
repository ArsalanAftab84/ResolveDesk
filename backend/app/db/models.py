# Import all SQLAlchemy models here so Alembic registers them in Base.metadata
from app.modules.audit.models import TicketEvent
from app.modules.auth.models import RefreshToken, User, UserRole
from app.modules.organizations.models import Company, Department
from app.modules.tickets.models import Ticket, TicketComment, TicketPriority, TicketStatus
from app.modules.approvals.models import TicketApproval  # noqa: F401
from app.modules.notifications.models import Notification  # noqa: F401

__all__ = [
    "Company",
    "Department",
    "RefreshToken",
    "Ticket",
    "TicketComment",
    "TicketEvent",
    "TicketPriority",
    "TicketStatus",
    "User",
    "UserRole",
    "Notification",
]
