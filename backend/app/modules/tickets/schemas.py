import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.modules.tickets.models import TicketPriority, TicketStatus


class TicketCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=3)
    category: str = "General IT"
    priority: TicketPriority = TicketPriority.MEDIUM
    # Required only when super_admin / it_lead raises a ticket; auto-filled for employees
    company_id: uuid.UUID | None = None
    department_id: uuid.UUID | None = None


class TicketStatusUpdate(BaseModel):
    status: TicketStatus


class TicketReassignRequest(BaseModel):
    assigned_to_id: uuid.UUID
    reason: str | None = None


class CommentCreate(BaseModel):
    body: str = Field(min_length=1)
    is_internal: bool = False


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    ticket_id: uuid.UUID
    author_id: uuid.UUID
    body: str
    is_internal: bool
    created_at: datetime


class TicketEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    ticket_id: uuid.UUID
    actor_id: uuid.UUID | None
    event_type: str
    metadata_json: dict[str, Any]
    created_at: datetime


class TicketOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    ticket_number: str
    title: str
    description: str
    category: str
    status: TicketStatus
    priority: TicketPriority
    company_id: uuid.UUID
    department_id: uuid.UUID | None
    requester_id: uuid.UUID
    assigned_to_id: uuid.UUID | None
    is_cross_company_override: bool
    sla_l1_due_at: datetime | None
    sla_l2_due_at: datetime | None
    accepted_at: datetime | None
    first_response_at: datetime | None
    l1_escalated_at: datetime | None
    l2_whatsapp_sent_at: datetime | None
    resolved_at: datetime | None
    created_at: datetime
    updated_at: datetime


class TicketDetailOut(TicketOut):
    comments: list[CommentOut] = []
    events: list[TicketEventOut] = []