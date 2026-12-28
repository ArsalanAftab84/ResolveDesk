import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.modules.approvals.models import TicketApproval
from app.modules.approvals.schemas import ApprovalCreate, ApprovalDecision, ApprovalOut
from app.modules.audit.service import log_ticket_event
from app.modules.auth.dependencies import assert_ticket_access, require_roles
from app.modules.auth.models import User, UserRole
from app.modules.tickets.models import Ticket
from app.modules.notifications.service import notify_users_async

router = APIRouter(prefix="/api/v1/approvals", tags=["Approvals"])


async def _to_approval_out(db: AsyncSession, item: TicketApproval) -> ApprovalOut:
    ticket = await db.get(Ticket, item.ticket_id)
    requester = await db.get(User, item.requested_by_id)
    reviewer = await db.get(User, item.reviewed_by_id) if item.reviewed_by_id else None

    return ApprovalOut(
        **{
            col.name: getattr(item, col.name)
            for col in TicketApproval.__table__.columns
        },
        ticket_number=ticket.ticket_number if ticket else "",
        requested_by_name=requester.full_name if requester else "IT Staff",
        reviewed_by_name=reviewer.full_name if reviewer else None,
    )


@router.post("", response_model=ApprovalOut, status_code=status.HTTP_201_CREATED)
async def create_approval_request(
    payload: ApprovalCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD, UserRole.IT_SUPPORT)
    ),
) -> ApprovalOut:
    ticket = await db.get(Ticket, payload.ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")

    assert_ticket_access(current_user, ticket)

    item = TicketApproval(
        ticket_id=ticket.id,
        company_id=ticket.company_id,
        requested_by_id=current_user.id,
        request_type=payload.request_type,
        title=payload.title.strip(),
        details=payload.details.strip(),
        estimated_cost=payload.estimated_cost.strip() if payload.estimated_cost else None,
        status="pending",
    )
    db.add(item)
    await db.flush()

    await log_ticket_event(
        db=db,
        ticket_id=ticket.id,
        actor_id=current_user.id,
        event_type="assistance_approval_requested",
        metadata={"type": item.request_type, "title": item.title},
    )

    leads_res = await db.execute(
        select(User.id).where(
            User.role.in_([UserRole.IT_LEAD, UserRole.SUPER_ADMIN]),
            User.is_active.is_(True),
        )
    )
    lead_ids = list(leads_res.scalars().all())
    notify_users_async(
        db=db,
        user_ids=lead_ids,
        ticket_id=ticket.id,
        notif_type="approval_request",
        title=f"Approval Requested: {ticket.ticket_number}",
        message=f"{current_user.full_name} requested {item.request_type}: {item.title}",
    )
    
    await db.commit()
    await db.refresh(item)
    return await _to_approval_out(db, item)


@router.get("", response_model=list[ApprovalOut])
async def list_approvals(
    ticket_id: uuid.UUID | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD, UserRole.IT_SUPPORT)
    ),
) -> list[ApprovalOut]:
    query = select(TicketApproval)

    if not current_user.is_global_role:
        query = query.where(TicketApproval.company_id == current_user.company_id)
    if ticket_id:
        query = query.where(TicketApproval.ticket_id == ticket_id)
    if status_filter:
        query = query.where(TicketApproval.status == status_filter)

    res = await db.execute(query.order_by(TicketApproval.created_at.desc()))
    items = list(res.scalars().all())
    return [await _to_approval_out(db, i) for i in items]


@router.patch("/{approval_id}/decision", response_model=ApprovalOut)
async def decide_approval(
    approval_id: uuid.UUID,
    payload: ApprovalDecision,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD)),
) -> ApprovalOut:
    item = await db.get(TicketApproval, approval_id)
    if not item:
        raise HTTPException(status_code=404, detail="Approval request not found.")

    item.status = payload.status
    item.reviewed_by_id = current_user.id
    item.reviewed_at = datetime.now(UTC)
    item.review_note = payload.review_note.strip() if payload.review_note else None

    await log_ticket_event(
        db=db,
        ticket_id=item.ticket_id,
        actor_id=current_user.id,
        event_type=f"approval_{payload.status}",
        metadata={"title": item.title, "note": item.review_note},
    )

    ticket = await db.get(Ticket, item.ticket_id)
    ticket_ref = ticket.ticket_number if ticket else "Ticket"
    notify_users_async(
        db=db,
        user_ids=[item.requested_by_id],
        ticket_id=item.ticket_id,
        notif_type="approval_decision",
        title=f"Request {payload.status.title()}: {ticket_ref}",
        message=f"{current_user.full_name} marked '{item.title}' as {payload.status}.",
    )

    await db.commit()
    await db.refresh(item)
    return await _to_approval_out(db, item)