import uuid
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.audit.models import TicketEvent


async def log_ticket_event(
    db: AsyncSession,
    ticket_id: uuid.UUID,
    actor_id: uuid.UUID | None,
    event_type: str,
    metadata: dict[str, Any] | None = None,
) -> None:
    db.add(
        TicketEvent(
            ticket_id=ticket_id,
            actor_id=actor_id,
            event_type=event_type,
            metadata_json=metadata or {},
        )
    )