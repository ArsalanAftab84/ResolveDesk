import logging
import uuid
from datetime import UTC, datetime

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

import app.db.models  # noqa: F401
from app.core.celery_app import celery_app
from app.core.config import get_settings
from app.modules.audit.models import TicketEvent
from app.modules.auth.models import User, UserRole
from app.modules.escalations.notifier import send_email, send_whatsapp_message
from app.modules.organizations.models import Company
from app.modules.tickets.models import Ticket, TicketStatus
from app.modules.notifications.service import notify_users_sync

logger = logging.getLogger(__name__)
settings = get_settings()

sync_engine = create_engine(settings.sync_database_url, pool_pre_ping=True)
SyncSessionLocal = sessionmaker(bind=sync_engine, autocommit=False, autoflush=False)


def schedule_ticket_escalations(
    ticket_id: uuid.UUID,
    l1_minutes: int = 15,
    l2_minutes: int = 30,
) -> tuple[str | None, str | None]:
    """Queue L1 (15m Email) and L2 (30m WhatsApp) timers in Redis/Celery."""
    try:
        l1_task = escalate_ticket_l1_email.apply_async(
            args=[str(ticket_id)],
            countdown=max(l1_minutes * 60, 1),
        )
        l2_task = escalate_ticket_l2_whatsapp.apply_async(
            args=[str(ticket_id)],
            countdown=max(l2_minutes * 60, 1),
        )
        return l1_task.id, l2_task.id
    except Exception as exc:
        logger.warning("Could not schedule Celery escalations for %s: %s", ticket_id, exc)
        return None, None


def cancel_ticket_escalations(
    l1_task_id: str | None,
    l2_task_id: str | None,
) -> None:
    """Revoke pending escalation timers when a ticket is accepted, reassigned, or closed."""
    for task_id in (l1_task_id, l2_task_id):
        if task_id:
            try:
                celery_app.control.revoke(task_id, terminate=False)
            except Exception as exc:
                logger.warning("Could not revoke Celery task %s: %s", task_id, exc)


@celery_app.task(name="rdesk.escalate_l1_email")
def escalate_ticket_l1_email(ticket_id_str: str) -> str:
    """15-minute SLA breach: email the assigned IT Support agent and all IT Leads."""
    ticket_id = uuid.UUID(ticket_id_str)

    with SyncSessionLocal() as db:
        ticket = db.get(Ticket, ticket_id)
        if not ticket:
            return "ticket_not_found"

        # Abort if already accepted or no longer pending
        if ticket.accepted_at is not None or ticket.status != TicketStatus.PENDING_ACCEPTANCE:
            return "skipped_already_handled"

        company = db.get(Company, ticket.company_id)
        company_name = company.name if company else "Unknown Company"

        recipients: list[str] = []
        if ticket.assigned_to_id:
            assignee = db.get(User, ticket.assigned_to_id)
            if assignee and assignee.is_active:
                recipients.append(assignee.email)

        leads = (
            db.execute(
                select(User).where(
                    User.role == UserRole.IT_LEAD,
                    User.is_active.is_(True),
                )
            )
            .scalars()
            .all()
        )
        for lead in leads:
            if lead.email not in recipients:
                recipients.append(lead.email)

        subject = f"[RDesk L1 Escalation] {ticket.ticket_number} Unaccepted ({company_name})"
        body = (
            f"Ticket {ticket.ticket_number} has not been accepted within the 15-minute SLA.\n\n"
            f"Company: {company_name}\n"
            f"Title: {ticket.title}\n"
            f"Priority: {ticket.priority.value.upper()}\n\n"
            "Please accept or reassign this ticket immediately in RDesk."
        )

        sent = send_email(recipients, subject, body)
        ticket.status = TicketStatus.ESCALATED_L1
        ticket.l1_escalated_at = datetime.now(UTC)

        db.add(
            TicketEvent(
                ticket_id=ticket.id,
                actor_id=None,
                event_type="escalated_l1_email",
                metadata_json={"recipients": recipients, "email_sent": sent},
            )
        )
        
        alert_user_ids = [lead.id for lead in leads]
        if ticket.assigned_to_id:
           alert_user_ids.append(ticket.assigned_to_id)
        notify_users_sync(
            db=db,
            user_ids=alert_user_ids,
            ticket_id=ticket.id,
            notif_type="sla_l1",
            title=f"L1 SLA Breached: {ticket.ticket_number}",
            message=f"{company_name} — Unaccepted after {company.sla_l1_minutes if company else 15}m. Email alert sent.",
        )

        db.commit()
        return "escalated_l1"


@celery_app.task(name="rdesk.escalate_l2_whatsapp")
def escalate_ticket_l2_whatsapp(ticket_id_str: str) -> str:
    """30-minute SLA breach: WhatsApp alert to IT Leads (+ fallback email copy)."""
    ticket_id = uuid.UUID(ticket_id_str)

    with SyncSessionLocal() as db:
        ticket = db.get(Ticket, ticket_id)
        if not ticket:
            return "ticket_not_found"

        if ticket.accepted_at is not None or ticket.status not in {
            TicketStatus.PENDING_ACCEPTANCE,
            TicketStatus.ESCALATED_L1,
        }:
            return "skipped_already_handled"

        company = db.get(Company, ticket.company_id)
        company_name = company.name if company else "Unknown Company"

        leads = (
            db.execute(
                select(User).where(
                    User.role == UserRole.IT_LEAD,
                    User.is_active.is_(True),
                )
            )
            .scalars()
            .all()
        )

        message = (
            f"URGENT RDesk L2 Escalation (30m SLA Breach)\n"
            f"Ticket: {ticket.ticket_number}\n"
            f"Company: {company_name}\n"
            f"Issue: {ticket.title}\n"
            f"Priority: {ticket.priority.value.upper()}\n"
            "Action needed: Log in to RDesk and reassign immediately."
        )

        notified_numbers: list[str] = []
        lead_emails: list[str] = []
        for lead in leads:
            lead_emails.append(lead.email)
            if lead.whatsapp_number:
                if send_whatsapp_message(lead.whatsapp_number, message):
                    notified_numbers.append(lead.whatsapp_number)

        # Also drop an urgent copy to Mailpit / email so IT Leads never miss it
        send_email(
            lead_emails,
            f"[URGENT L2 - 30m Breach] {ticket.ticket_number} ({company_name})",
            message,
        )

        ticket.status = TicketStatus.ESCALATED_L2
        ticket.l2_whatsapp_sent_at = datetime.now(UTC)

        db.add(
            TicketEvent(
                ticket_id=ticket.id,
                actor_id=None,
                event_type="escalated_l2_whatsapp",
                metadata_json={"whatsapp_numbers": notified_numbers},
            )
        )

        notify_users_sync(
            db=db,
            user_ids=[lead.id for lead in leads],
            ticket_id=ticket.id,
            notif_type="sla_l2",
            title=f"URGENT L2 Escalation: {ticket.ticket_number}",
            message=f"{company_name} — Unhandled after 30m SLA. Transferred to IT Lead for immediate reassignment.",
        )

        db.commit()
        return "escalated_l2"