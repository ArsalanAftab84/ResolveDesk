.PHONY: infra-up infra-down check-backend check-frontend check

infra-up:
	docker compose -f infra/docker-compose.dev.yml up -d

infra-down:
	docker compose -f infra/docker-compose.dev.yml down

check-backend:
	cd backend && uv run ruff check . && uv run ruff format --check . && uv run mypy app && uv run pytest

check-frontend:
	cd frontend && npm run lint && npx tsc --noEmit && npm run build

check: check-backend check-frontend