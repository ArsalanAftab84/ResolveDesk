import asyncio
from typing import Any

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.modules.auth.models import User, UserRole
from app.modules.organizations.models import Company, Department


async def seed_database() -> None:
    async with AsyncSessionLocal() as db:
        # 1. Seed two sample companies
        companies_data = [
            {"name": "Company Alpha", "code": "ALPHA", "email_domain": "alpha.local"},
            {"name": "Company Beta", "code": "BETA", "email_domain": "beta.local"},
        ]
        companies: dict[str, Company] = {}
        for company_data in companies_data:
            company_res = await db.execute(
                select(Company).where(Company.code == company_data["code"])
            )
            company = company_res.scalar_one_or_none()
            if company is None:
                company = Company(**company_data)
                db.add(company)
                await db.flush()
            companies[company_data["code"]] = company

        # 2. Seed one department per company
        depts: dict[str, Department] = {}
        for code, company in companies.items():
            dept_res = await db.execute(
                select(Department).where(
                    Department.company_id == company.id,
                    Department.name == "Operations",
                )
            )
            dept = dept_res.scalar_one_or_none()
            if dept is None:
                dept = Department(company_id=company.id, name="Operations")
                db.add(dept)
                await db.flush()
            depts[code] = dept

        # 3. Seed baseline users (Dev password: Password123!)
        default_pw = hash_password("Password123!")
        users_data: list[dict[str, Any]] = [
            {
                "email": "lead@rdesk.local",
                "full_name": "Global IT Lead",
                "role": UserRole.IT_LEAD,
                "company_id": None,
                "department_id": None,
                "whatsapp_number": "+923000000001",
            },
            {
                "email": "support.alpha@rdesk.local",
                "full_name": "IT Support Alpha",
                "role": UserRole.IT_SUPPORT,
                "company_id": companies["ALPHA"].id,
                "department_id": None,
                "whatsapp_number": None,
            },
            {
                "email": "support.beta@rdesk.local",
                "full_name": "IT Support Beta",
                "role": UserRole.IT_SUPPORT,
                "company_id": companies["BETA"].id,
                "department_id": None,
                "whatsapp_number": None,
            },
            {
                "email": "emp.alpha@rdesk.local",
                "full_name": "Employee Alpha",
                "role": UserRole.EMPLOYEE,
                "company_id": companies["ALPHA"].id,
                "department_id": depts["ALPHA"].id,
                "whatsapp_number": None,
            },
            {
                "email": "emp.beta@rdesk.local",
                "full_name": "Employee Beta",
                "role": UserRole.EMPLOYEE,
                "company_id": companies["BETA"].id,
                "department_id": depts["BETA"].id,
                "whatsapp_number": None,
            },
        ]

        for user_data in users_data:
            user_res = await db.execute(select(User).where(User.email == user_data["email"]))
            if user_res.scalar_one_or_none() is None:
                db.add(User(hashed_password=default_pw, **user_data))

        await db.commit()
        print("RDesk dev seed completed successfully.")


if __name__ == "__main__":
    asyncio.run(seed_database())