import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.modules.auth.models import UserRole


class LoginRequest(BaseModel):
    email: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str
    role: UserRole
    company_id: uuid.UUID | None
    department_id: uuid.UUID | None
    whatsapp_number: str | None
    is_active: bool
    created_at: datetime

class TokenPairResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserOut

class UserCreateRequest(BaseModel):
    email: str
    full_name: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=6, max_length=128)
    role: UserRole
    company_id: uuid.UUID | None = None
    department_id: uuid.UUID | None = None
    whatsapp_number: str | None = None