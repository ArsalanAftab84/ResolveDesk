## Summary
- What changed and why?

## Scope
- [ ] Backend (FastAPI / Celery / Alembic)
- [ ] Frontend (React / TypeScript)
- [ ] Infrastructure / Docs

## Pre-Merge Local Checks (Required — No CI)
- [ ] `ruff check` and `ruff format --check` pass
- [ ] `mypy app` passes
- [ ] `pytest` passes (including tenant isolation tests)
- [ ] `npm run build` and TypeScript checks pass
- [ ] Database migrations tested cleanly (`alembic upgrade head`)
- [ ] No secrets or `.env` files included