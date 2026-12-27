from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ROOT_ENV,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "RDesk"
    environment: str = "development"
    frontend_url: str = "http://localhost:5173"
    cors_origins: str = "http://localhost:5173"

    # Security
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    # Database & Redis
    database_url: str
    redis_url: str = "redis://localhost:6379/0"

    # SLA Escalation Thresholds
    sla_l1_email_minutes: int = 15
    sla_l2_whatsapp_minutes: int = 30

    # Email SMTP Settings
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = "support@rdesk.com"
    smtp_use_tls: bool = False

    # Meta WhatsApp Cloud API (Plugged in later)
    whatsapp_enabled: bool = False
    whatsapp_api_version: str = "v21.0"
    whatsapp_phone_number_id: str = ""
    whatsapp_access_token: str = ""
    whatsapp_sla_template_name: str = "sla_escalation_alert"

    @property
    def sync_database_url(self) -> str:
        """Sync URL used by Alembic migrations and Celery workers."""
        return self.database_url.replace("+asyncpg", "+psycopg")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]