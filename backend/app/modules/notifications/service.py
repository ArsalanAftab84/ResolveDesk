import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session

from app.modules.notifications.models import Notification


def notify_users_async(
    db: AsyncSession,
    user_ids: list[uuid.UUID],
    title: str,
    message: str,
    notif_type: str,
    ticket_id: uuid.UUID | None = None,
) -> None:
    """Queue in-app notifications in the current async DB transaction."""
    for uid in set(user_ids):
        db.add(
            Notification(
                user_id=uid,
                ticket_id=ticket_id,
                title=title,
                message=message,
                notif_type=notif_type,
            )
        )


def notify_users_sync(
    db: Session,
    user_ids: list[uuid.UUID],
    title: str,
    message: str,
    notif_type: str,
    ticket_id: uuid.UUID | None = None,
) -> None:
    """Queue in-app notifications inside synchronous Celery escalation tasks."""
    for uid in set(user_ids):
        db.add(
            Notification(
                user_id=uid,
                ticket_id=ticket_id,
                title=title,
                message=message,
                notif_type=notif_type,
            )
        )