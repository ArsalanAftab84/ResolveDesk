import uuid
from datetime import UTC, datetime

import jwt
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.modules.auth.models import RefreshToken, User, UserRole
from app.modules.auth.schemas import TokenPairResponse, UserCreateRequest, UserOut


async def _issue_token_pair(db: AsyncSession, user: User) -> TokenPairResponse:
    access_token = create_access_token(
        subject=str(user.id),
        role=user.role.value,
        company_id=str(user.company_id) if user.company_id else None,
    )
    raw_refresh_token, expires_at = create_refresh_token(subject=str(user.id))

    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(raw_refresh_token),
            expires_at=expires_at,
        )
    )
    await db.commit()

    return TokenPairResponse(
        access_token=access_token,
        refresh_token=raw_refresh_token,
        user=UserOut.model_validate(user),
    )


async def authenticate_user(
    db: AsyncSession,
    email: str,
    password: str,
) -> TokenPairResponse:
    normalized_email = email.strip().lower()
    result = await db.execute(select(User).where(User.email == normalized_email))
    user = result.scalar_one_or_none()

    if user is None or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled.",
        )

    return await _issue_token_pair(db, user)


async def rotate_refresh_token(
    db: AsyncSession,
    raw_refresh_token: str,
) -> TokenPairResponse:
    try:
        payload = decode_token(raw_refresh_token)
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        ) from exc

    if payload.get("type") != "refresh" or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type.",
        )

    token_digest = hash_token(raw_refresh_token)
    result = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_digest))
    stored_token = result.scalar_one_or_none()

    now = datetime.now(UTC)
    if (
        stored_token is None
        or stored_token.revoked_at is not None
        or stored_token.expires_at <= now
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has been revoked or expired.",
        )

    user_result = await db.execute(select(User).where(User.id == uuid.UUID(payload["sub"])))
    user = user_result.scalar_one_or_none()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive.",
        )

    stored_token.revoked_at = now
    return await _issue_token_pair(db, user)


async def revoke_refresh_token(db: AsyncSession, raw_refresh_token: str) -> None:
    token_digest = hash_token(raw_refresh_token)
    result = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_digest))
    stored_token = result.scalar_one_or_none()
    if stored_token and stored_token.revoked_at is None:
        stored_token.revoked_at = datetime.now(UTC)
        await db.commit()


async def create_user_account(db: AsyncSession, data: UserCreateRequest) -> User:
    is_global = data.role in {UserRole.SUPER_ADMIN, UserRole.IT_LEAD}
    if not is_global and data.company_id is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"company_id is required for role '{data.role.value}'.",
        )
    if is_global and data.company_id is not None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Global role '{data.role.value}' must not be locked to a single company.",
        )

    normalized_email = data.email.strip().lower()
    existing = await db.execute(select(User).where(User.email == normalized_email))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists.",
        )

    user = User(
        email=normalized_email,
        full_name=data.full_name.strip(),
        hashed_password=hash_password(data.password),
        role=data.role,
        company_id=data.company_id,
        department_id=data.department_id,
        whatsapp_number=data.whatsapp_number,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user
