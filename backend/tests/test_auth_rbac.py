import uuid

import pytest
from fastapi import HTTPException

from app.core.security import create_access_token, decode_token, hash_password, verify_password
from app.modules.auth.dependencies import assert_company_access, assert_ticket_access
from app.modules.auth.models import User, UserRole
from app.modules.tickets.models import Ticket


def test_password_hashing_and_jwt_roundtrip() -> None:
    hashed = hash_password("SuperSecret123!")
    assert verify_password("SuperSecret123!", hashed) is True
    assert verify_password("WrongPassword", hashed) is False

    user_id = str(uuid.uuid4())
    company_id = str(uuid.uuid4())
    token = create_access_token(user_id, UserRole.IT_SUPPORT.value, company_id)
    payload = decode_token(token)

    assert payload["sub"] == user_id
    assert payload["role"] == "it_support"
    assert payload["company_id"] == company_id
    assert payload["type"] == "access"


def test_company_isolation_blocks_cross_company_support() -> None:
    company_a = uuid.uuid4()
    company_b = uuid.uuid4()

    support_b = User(
        id=uuid.uuid4(),
        email="support.b@rdesk.local",
        full_name="Support B",
        hashed_password="x",
        role=UserRole.IT_SUPPORT,
        company_id=company_b,
    )
    ticket_a = Ticket(
        id=uuid.uuid4(),
        ticket_number="RD-ALPHA-0001",
        title="VPN down",
        description="Cannot connect",
        company_id=company_a,
        requester_id=uuid.uuid4(),
        assigned_to_id=None,
        is_cross_company_override=False,
    )

    with pytest.raises(HTTPException) as exc_info:
        assert_company_access(support_b, company_a)
    assert exc_info.value.status_code == 403

    with pytest.raises(HTTPException) as ticket_exc:
        assert_ticket_access(support_b, ticket_a)
    assert ticket_exc.value.status_code == 403


def test_it_lead_and_cross_company_override_access() -> None:
    company_a = uuid.uuid4()
    company_b = uuid.uuid4()

    it_lead = User(
        id=uuid.uuid4(),
        email="lead@rdesk.local",
        full_name="Global Lead",
        hashed_password="x",
        role=UserRole.IT_LEAD,
        company_id=None,
    )
    support_b = User(
        id=uuid.uuid4(),
        email="support.b@rdesk.local",
        full_name="Support B",
        hashed_password="x",
        role=UserRole.IT_SUPPORT,
        company_id=company_b,
    )
    overridden_ticket = Ticket(
        id=uuid.uuid4(),
        ticket_number="RD-ALPHA-0002",
        title="Server issue",
        description="Needs urgent help",
        company_id=company_a,
        requester_id=uuid.uuid4(),
        assigned_to_id=support_b.id,
        is_cross_company_override=True,
    )

    # Global IT Lead can access any company and ticket
    assert_company_access(it_lead, company_a)
    assert_ticket_access(it_lead, overridden_ticket)

    # Support B can access ONLY this specifically overridden ticket (not Company A generally)
    assert_ticket_access(support_b, overridden_ticket)
    with pytest.raises(HTTPException):
        assert_company_access(support_b, company_a)
