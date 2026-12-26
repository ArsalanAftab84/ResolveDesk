from app.core.celery_app import celery_app


@celery_app.task(name="sla.ping")
def ping_worker() -> str:
    return "pong"
