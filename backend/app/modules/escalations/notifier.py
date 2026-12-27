import json
import logging
import smtplib
import urllib.request
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def send_email(to_emails: list[str], subject: str, body: str) -> bool:
    recipients = [email.strip() for email in to_emails if email and email.strip()]
    if not recipients:
        return False

    msg = EmailMessage()
    msg["From"] = settings.smtp_from_email
    msg["To"] = ", ".join(recipients)
    msg["Subject"] = subject
    msg.set_content(body)

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            if settings.smtp_use_tls:
                server.starttls()
            if settings.smtp_username and settings.smtp_password:
                server.login(settings.smtp_username, settings.smtp_password)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.error("Email delivery failed: %s", exc)
        return False


def send_whatsapp_message(phone_number: str, message: str) -> bool:
    """Sends via Meta WhatsApp Cloud API when configured; logs cleanly in local dev."""
    clean_phone = "".join(ch for ch in phone_number if ch.isdigit())
    if not clean_phone:
        return False

    if not settings.whatsapp_api_token or not settings.whatsapp_phone_number_id:
        logger.warning("[DEV WHATSAPP SIMULATED] To: +%s | Message: %s", clean_phone, message)
        return True

    url = (
        f"https://graph.facebook.com/v20.0/{settings.whatsapp_phone_number_id}/messages"
    )
    payload = json.dumps(
        {
            "messaging_product": "whatsapp",
            "to": clean_phone,
            "type": "text",
            "text": {"body": message},
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Authorization": f"Bearer {settings.whatsapp_api_token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return 200 <= resp.status < 300
    except Exception as exc:
        logger.error("WhatsApp delivery failed for +%s: %s", clean_phone, exc)
        return False