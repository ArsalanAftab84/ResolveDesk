import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.modules.auth.dependencies import assert_company_access, get_current_user, require_roles
from app.modules.auth.models import User, UserRole
from app.modules.auth.schemas import UserOut
from app.modules.organizations.models import Company, Department
from app.modules.organizations.schemas import (
    CompanyCreate,
    CompanyOut,
    DepartmentCreate,
    DepartmentOut,
)

router = APIRouter(prefix="/api/v1", tags=["Organizations"])


@router.post("/companies", response_model=CompanyOut, status_code=status.HTTP_201_CREATED)
async def create_company(
    payload: CompanyCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD)),
) -> Company:
    clean_code = payload.code.strip().upper()
    existing = await db.execute(
        select(Company).where(or_(Company.name == payload.name.strip(), Company.code == clean_code))
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Company name or code already exists.")

    company = Company(
        name=payload.name.strip(),
        code=clean_code,
        email_domain=payload.email_domain,
        sla_l1_minutes=payload.sla_l1_minutes,
        sla_l2_minutes=payload.sla_l2_minutes,
    )
    db.add(company)
    await db.commit()
    await db.refresh(company)
    return company


@router.get("/companies", response_model=list[CompanyOut])
async def list_companies(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Company]:
    query = select(Company).order_by(Company.name.asc())
    if not current_user.is_global_role:
        query = query.where(Company.id == current_user.company_id)

    result = await db.execute(query)
    return list(result.scalars().all())


@router.post(
    "/companies/{company_id}/departments",
    response_model=DepartmentOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_department(
    company_id: uuid.UUID,
    payload: DepartmentCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD)),
) -> Department:
    company = await db.get(Company, company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company not found.")

    dept = Department(company_id=company_id, name=payload.name.strip())
    db.add(dept)
    await db.commit()
    await db.refresh(dept)
    return dept


@router.get("/companies/{company_id}/departments", response_model=list[DepartmentOut])
async def list_departments(
    company_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Department]:
    assert_company_access(current_user, company_id)
    result = await db.execute(
        select(Department)
        .where(Department.company_id == company_id)
        .order_by(Department.name.asc())
    )
    return list(result.scalars().all())


@router.get("/support-agents", response_model=list[UserOut])
async def list_support_agents(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles(UserRole.SUPER_ADMIN, UserRole.IT_LEAD)),
) -> list[User]:
    """Lists all active IT Support & IT Lead users for manual reassignment."""
    result = await db.execute(
        select(User)
        .where(
            User.is_active.is_(True),
            User.role.in_([UserRole.IT_SUPPORT, UserRole.IT_LEAD]),
        )
        .order_by(User.full_name.asc())
    )
    return list(result.scalars().all())