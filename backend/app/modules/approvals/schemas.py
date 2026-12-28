import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ApprovalType = Literal["resource", "approval", "assistance"]
ApprovalStatus = Literal["pending", "approved", "rejected", "fulfilled"]


class ApprovalCreate(BaseModel):
    ticket_id: uuid.UUID
    request_type: ApprovalType = "approval"
    title: str = Field(min_length=3, max_length=200)
    details: str = Field(min_length=3)
    estimated_cost: str | None = None


class ApprovalDecision(BaseModel):
    status: Literal["approved", "rejected", "fulfilled"]
    review_note: str | None = None


class ApprovalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    ticket_id: uuid.UUID
    company_id: uuid.UUID
    requested_by_id: uuid.UUID
    reviewed_by_id: uuid.UUID | None
    request_type: str
    title: str
    details: str
    estimated_cost: str | None
    status: str
    review_note: str | None
    created_at: datetime
    reviewed_at: datetime | None
    # Enriched display fields
    ticket_number: str = ""
    requested_by_name: str = ""
    reviewed_by_name: str | None = None