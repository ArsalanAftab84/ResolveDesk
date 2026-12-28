import uuid
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.modules.audit.models import TicketEvent
from app.modules.audit.service import log_ticket_event
from app.modules.auth.dependencies import assert_ticket_access, get_current_user, require_roles
from app.modules.auth.models import User, UserRole
from app.modules.escalations.notifier import send_email
from app.modules.escalations.tasks import (
    cancel_ticket_escalations,
    schedule_ticket_escalations,
)
from app.modules.notifications.service import notify_users_async
from app.modules.organizations.models import Company
from app.modules.tickets.models import Ticket, TicketComment, TicketPriority, TicketStatus
from app.modules.tickets.schemas import (
    CommentCreate,
    CommentOut,
    TicketCreate,
    TicketDetailOut,
    TicketEventOut,
    TicketOut,
    TicketReassignRequest,
    TicketStatusUpdate,
)

router = APIRouter(prefix="/api/v1/tickets", tags=["Tickets"])


async def _pick_company_support_agent(
    db: AsyncSession, company_id: uuid.UUID
) -> uuid.UUID | None:
    """Strictly routes to an active IT Support person belonging to the same company."""
    res = await db.execute(
        select(User).where(
            User.company_id == company_id,
            User.role == UserRole.IT_SUPPORT,
            User.is_active.is_(True),
        )
    )
    agents = list(res.scalars().all())
    if not agents:
        return None
    if len(agents) == 1:
        return agents[0].id

    # If a company has multiple support agents, pick the one with the fewest open tickets
    closed_states = [TicketStatus.RESOLVED, TicketStatus.CLOSED]
    best_agent_id = agents[0].id
    lowest_load: int | None = None

    for agent in agents:
        load = (
            await db.scalar(
                select(func.count(Ticket.id)).where(
                    Ticket.assigned_to_id == agent.id,
                    Ticket.status.notin_(closed_states),
                )
            )
            or 0
        )
        if lowest_load is None or load < lowest_load:
            lowest_load = load
            best_agent_id = agent.id

    return best_agent_id


def _build_event_summary(
    event_type: str,
    actor_name: str,
    meta: dict,
    user_names: dict[str, str],
) -> str:
    def name_of(uid: str | None) -> str:
        if not uid:
            return "Unassigned"
        return user_names.get(str(uid), "IT Staff")

    if event_type == "ticket_created":
        assigned = name_of(meta.get("assigned_to_id"))
        return f"{actor_name} created this ticket and routed it to {assigned}."
    if event_type == "ticket_accepted":
        return f"{actor_name} accepted the ticket and started working on it."
    if event_type == "ticket_reassigned":
        from_name = name_of(meta.get("from_user_id"))
        to_name = name_of(meta.get("to_user_id"))
        override = " (Cross-Company Override)" if meta.get("is_cross_company_override") else ""
        reason = f" — Reason: {meta['reason']}" if meta.get("reason") else ""
        return f"{actor_name} reassigned ticket from {from_name} to {to_name}{override}{reason}."
    if event_type == "status_changed":
        old_s = str(meta.get("from", "")).replace("_", " ").title()
        new_s = str(meta.get("to", "")).replace("_", " ").title()
        return f"{actor_name} moved status from {old_s} to {new_s}."
    if event_type == "comment_added":
        return (
            f"{actor_name} added an internal IT note."
            if meta.get("is_internal")
            else f"{actor_name} posted a reply."
        )
    if event_type == "assistance_approval_requested":
        return f"{actor_name} requested {meta.get('type', 'assistance')}: \"{meta.get('title', '')}\"."
    if event_type.startswith("approval_"):
        decision = event_type.replace("approval_", "").title()
        note = f" — Note: {meta['note']}" if meta.get("note") else ""
        return f"{actor_name} marked \"{meta.get('title', 'request')}\" as {decision}{note}."
    if "l1" in event_type:
        return "L1 SLA breached — escalation email sent to IT Support & IT Lead."
    if "l2" in event_type:
        return "L2 SLA breached — urgent WhatsApp & in-app alert escalated to IT Lead."

    return f"{actor_name} recorded {event_type.replace('_', ' ')}."


@router.post("", response_model=TicketOut, status_code=status.HTTP_201_CREATED)
async def create_ticket(
    payload: TicketCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Ticket:
    # Company-scoped users are strictly locked to their own company
    if current_user.is_global_role:
        if not payload.company_id:
            raise HTTPException(status_code=400, detail="company_id is required for global users.")
        target_company_id = payload.company_id
    else:
        if not current_user.company_id:
            raise HTTPException(status_code=400, detail="User is not linked to any company.")
        target_company_id = current_user.company_id

    company = await db.get(Company, target_company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found.")

    ticket_count = (
        await db.scalar(select(func.count(Ticket.id)).where(Ticket.company_id == company.id)) or 0
    )
    ticket_number = f"RD-{company.code.upper()}-{ticket_count + 1:04d}"

    assigned_to_id = await _pick_company_support_agent(db, company.id)
    now = datetime.now(UTC)

    ticket = Ticket(
        ticket_number=ticket_number,
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category.strip(),
        priority=payload.priority,
        status=TicketStatus.PENDING_ACCEPTANCE,
        company_id=company.id,
        department_id=payload.department_id or current_user.department_id,
        requester_id=current_user.id,
        assigned_to_id=assigned_to_id,
        is_cross_company_override=False,
        sla_l1_due_at=now + timedelta(minutes=company.sla_l1_minutes),
        sla_l2_due_at=now + timedelta(minutes=company.sla_l2_minutes),
    )
    db.add(ticket)
    await db.flush()

    await log_ticket_event(
        db=db,
        ticket_id=ticket.id,
        actor_id=current_user.id,
        event_type="ticket_created",
        metadata={
            "ticket_number": ticket_number,
            "assigned_to_id": str(assigned_to_id) if assigned_to_id else None,
        },
    )

    l1_id, l2_id = schedule_ticket_escalations(
        ticket.id,
        l1_minutes=company.sla_l1_minutes,
        l2_minutes=company.sla_l2_minutes,
    )
    ticket.l1_celery_task_id = l1_id
    ticket.l2_celery_task_id = l2_id

    target_ids: list[uuid.UUID] = []
    target_emails: list[str] = []

    if ticket.assigned_to_id:
        assignee = await db.get(User, ticket.assigned_to_id)
        if assignee and assignee.is_active:
            target_ids.append(assignee.id)
            target_emails.append(assignee.email)
    else:
        sup_res = await db.execute(
            select(User).where(
                User.company_id == ticket.company_id,
                User.role == UserRole.IT_SUPPORT,
                User.is_active.is_(True),
            )
        )
        for agent in sup_res.scalars().all():
            target_ids.append(agent.id)
            target_emails.append(agent.email)

    sla_minutes = company.sla_l1_minutes if company else 15

    notify_users_async(
        db=db,
        user_ids=target_ids,
        ticket_id=ticket.id,
        notif_type="ticket_assigned",
        title=f"New Ticket {ticket.ticket_number}",
        message=f"{ticket.title} ({ticket.priority.value.upper()}) — Accept within {sla_minutes}m.",
    )
    if target_emails:
        background_tasks.add_task(
            send_email,
            target_emails,
            f"[RDesk New Ticket] {ticket.ticket_number} — {ticket.title}",
            f"A new ticket has been assigned to your queue.\n\n"
            f"Ticket: {ticket.ticket_number}\nPriority: {ticket.priority.value.upper()}\n"
            f"Accept within {sla_minutes} minutes to avoid L1 escalation.",
        )

    await db.commit()
    await db.refresh(ticket)
    return ticket


@router.get("", response_model=list[TicketOut])
async def list_tickets(
    company_id: uuid.UUID | None = Query(default=None),
    status_filter: TicketStatus | None = Query(default=None, alias="status"),
    priority: TicketPriority | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Ticket]:
    query = select(Ticket)

    if current_user.is_global_role:
        if company_id:
            query = query.where(Ticket.company_id == company_id)
    elif current_user.role == UserRole.IT_SUPPORT:
        # Own company queue + any external ticket manually reassigned by IT Lead
        query = query.where(
            or_(
                Ticket.company_id == current_user.company_id,
                and_(
                    Ticket.is_cross_company_override.is_(True),
                    Ticket.assigned_to_id == current_user.id,
                ),
            )
        )
    else:
        # Employee sees only their own tickets
        query = query.where(Ticket.requester_id == current_user.id)

    if status_filter:
        query = query.where(Ticket.status == status_filter)
    if priority:
        query = query.where(Ticket.priority == priority)

    result = await db.execute(query.order_by(Ticket.created_at.desc()))
    return list(result.scalars().all())


@router.get("/{ticket_id}", response_model=TicketDetailOut)
async def get_ticket_detail(
    ticket_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TicketDetailOut:
    ticket = await db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")

    assert_ticket_access(current_user, ticket)

    comments_q = select(TicketComment).where(TicketComment.ticket_id == ticket.id)
    if current_user.role == UserRole.EMPLOYEE:
        comments_q = comments_q.where(TicketComment.is_internal.is_(False))

    comments_res = await db.execute(comments_q.order_by(TicketComment.created_at.asc()))
    events_res = await db.execute(
        select(TicketEvent)
        .where(TicketEvent.ticket_id == ticket.id)
        .order_by(TicketEvent.created_at.asc())
    )

    comments = list(comments_res.scalars().all())
    events = list(events_res.scalars().all())

    # Collect every user UUID referenced by comments & audit metadata
    uid_set: set[uuid.UUID] = set()
    for c in comments:
        uid_set.add(c.author_id)
    for ev in events:
        if ev.actor_id:
            uid_set.add(ev.actor_id)
        for key in ("assigned_to_id", "from_user_id", "to_user_id"):
            raw = (ev.metadata_json or {}).get(key)
            if raw:
                try:
                    uid_set.add(uuid.UUID(str(raw)))
                except ValueError:
                    pass

    user_names: dict[str, str] = {}
    if uid_set:
        u_res = await db.execute(
            select(User.id, User.full_name).where(User.id.in_(uid_set))
        )
        user_names = {str(uid): full_name for uid, full_name in u_res.all()}

    enriched_comments = [
        CommentOut.model_validate(c).model_copy(
            update={"author_name": user_names.get(str(c.author_id), "User")}
        )
        for c in comments
    ]

    enriched_events = []
    for ev in events:
        actor_name = (
            user_names.get(str(ev.actor_id), "System") if ev.actor_id else "System"
        )
        enriched_events.append(
            TicketEventOut.model_validate(ev).model_copy(
                update={
                    "actor_name": actor_name,
                    "summary": _build_event_summary(
                        ev.event_type,
                        actor_name,
                        ev.metadata_json or {},
                        user_names,
                    ),
                }
            )
        )

    return TicketDetailOut(
        **TicketOut.model_validate(ticket).model_dump(),
        comments=enriched_comments,
        events=enriched_events,
    )


@router.post("/{ticket_id}/accept", response_model=TicketOut)
async def accept_ticket(
    ticket_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD, UserRole.IT_SUPPORT)
    ),
) -> Ticket:
    ticket = await db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")

    assert_ticket_access(current_user, ticket)

    if ticket.status in {TicketStatus.RESOLVED, TicketStatus.CLOSED}:
        raise HTTPException(status_code=400, detail="Cannot accept a resolved or closed ticket.")

    now = datetime.now(UTC)
    ticket.status = TicketStatus.IN_PROGRESS
    if ticket.assigned_to_id is None:
        ticket.assigned_to_id = current_user.id
    if ticket.accepted_at is None:
        ticket.accepted_at = now
    if ticket.first_response_at is None:
        ticket.first_response_at = now

    await log_ticket_event(
        db=db,
        ticket_id=ticket.id,
        actor_id=current_user.id,
        event_type="ticket_accepted",
        metadata={"accepted_by": current_user.full_name},
    )

    cancel_ticket_escalations(ticket.l1_celery_task_id, ticket.l2_celery_task_id)
    ticket.l1_celery_task_id = None
    ticket.l2_celery_task_id = None

    await db.commit()
    await db.refresh(ticket)
    return ticket


@router.post("/{ticket_id}/reassign", response_model=TicketOut)
async def reassign_ticket(
    ticket_id: uuid.UUID,
    payload: TicketReassignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD)),
) -> Ticket:
    """IT Lead override: manually assign a ticket to any IT Support person across all companies."""
    ticket = await db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")

    new_assignee = await db.get(User, payload.assigned_to_id)
    if not new_assignee or not new_assignee.is_active:
        raise HTTPException(status_code=404, detail="Target support agent not found.")
    if new_assignee.role not in {UserRole.IT_SUPPORT, UserRole.IT_LEAD}:
        raise HTTPException(status_code=400, detail="Ticket can only be assigned to IT staff.")

    company = await db.get(Company, ticket.company_id)
    l1_mins = company.sla_l1_minutes if company else 15
    l2_mins = company.sla_l2_minutes if company else 30

    previous_assignee_id = ticket.assigned_to_id
    is_override = (
        new_assignee.role == UserRole.IT_SUPPORT and new_assignee.company_id != ticket.company_id
    )
    now = datetime.now(UTC)

    ticket.assigned_to_id = new_assignee.id
    ticket.is_cross_company_override = is_override
    ticket.status = TicketStatus.PENDING_ACCEPTANCE
    ticket.accepted_at = None
    ticket.sla_l1_due_at = now + timedelta(minutes=l1_mins)
    ticket.sla_l2_due_at = now + timedelta(minutes=l2_mins)

    cancel_ticket_escalations(ticket.l1_celery_task_id, ticket.l2_celery_task_id)
    l1_id, l2_id = schedule_ticket_escalations(
        ticket.id,
        l1_minutes=l1_mins,
        l2_minutes=l2_mins,
    )
    ticket.l1_celery_task_id = l1_id
    ticket.l2_celery_task_id = l2_id

    await log_ticket_event(
        db=db,
        ticket_id=ticket.id,
        actor_id=current_user.id,
        event_type="ticket_reassigned",
        metadata={
            "from_user_id": str(previous_assignee_id) if previous_assignee_id else None,
            "to_user_id": str(new_assignee.id),
            "is_cross_company_override": is_override,
            "reason": payload.reason,
        },
    )
    await db.commit()
    await db.refresh(ticket)
    return ticket


@router.patch("/{ticket_id}/status", response_model=TicketOut)
async def update_ticket_status(
    ticket_id: uuid.UUID,
    payload: TicketStatusUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD, UserRole.IT_SUPPORT)
    ),
) -> Ticket:
    ticket = await db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")

    assert_ticket_access(current_user, ticket)

    unaccepted_states = {
        TicketStatus.PENDING_ACCEPTANCE,
        TicketStatus.ESCALATED_L1,
        TicketStatus.ESCALATED_L2,
    }
    if ticket.status in unaccepted_states and payload.status in {
        TicketStatus.RESOLVED,
        TicketStatus.CLOSED,
        TicketStatus.WAITING_ON_USER,
    }:
        raise HTTPException(
            status_code=400,
            detail="Ticket must be accepted into In Progress before it can be updated or resolved.",
        )

    old_status = ticket.status.value
    ticket.status = payload.status

    if payload.status in {
        TicketStatus.IN_PROGRESS,
        TicketStatus.WAITING_ON_USER,
        TicketStatus.RESOLVED,
        TicketStatus.CLOSED,
    }:
        cancel_ticket_escalations(ticket.l1_celery_task_id, ticket.l2_celery_task_id)
        ticket.l1_celery_task_id = None
        ticket.l2_celery_task_id = None

    if payload.status == TicketStatus.RESOLVED:
        ticket.resolved_at = datetime.now(UTC)

    await log_ticket_event(
        db=db,
        ticket_id=ticket.id,
        actor_id=current_user.id,
        event_type="status_changed",
        metadata={"from": old_status, "to": payload.status.value},
    )
    await db.commit()
    await db.refresh(ticket)
    return ticket


@router.post("/{ticket_id}/comments", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
async def add_comment(
    ticket_id: uuid.UUID,
    payload: CommentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TicketComment:
    ticket = await db.get(Ticket, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")

    assert_ticket_access(current_user, ticket)

    if current_user.role == UserRole.EMPLOYEE and payload.is_internal:
        raise HTTPException(status_code=403, detail="Employees cannot post internal IT notes.")

    comment = TicketComment(
        ticket_id=ticket.id,
        author_id=current_user.id,
        body=payload.body.strip(),
        is_internal=payload.is_internal,
    )
    db.add(comment)

    if (
        current_user.role != UserRole.EMPLOYEE
        and not payload.is_internal
        and ticket.first_response_at is None
    ):
        ticket.first_response_at = datetime.now(UTC)

    await log_ticket_event(
        db=db,
        ticket_id=ticket.id,
        actor_id=current_user.id,
        event_type="comment_added",
        metadata={"is_internal": payload.is_internal},
    )
    await db.commit()
    await db.refresh(comment)
    return comment