.PHONY: check frontend-check backend-check ml-check smoke smoke-fault

UV ?= uv

check: frontend-check backend-check ml-check

frontend-check:
	@if [ -f frontend/package.json ]; then \
		npm --prefix frontend run typecheck && \
		npm --prefix frontend run lint && \
		npm --prefix frontend run lint:styles && \
		npm --prefix frontend run format:check && \
		npm --prefix frontend test -- --runInBand && \
		npm --prefix frontend run build; \
	else \
		echo "Frontend is empty; checks are skipped."; \
	fi

backend-check:
	@if [ -f backend/go.mod ]; then \
		cd backend && test -z "$$(gofmt -l .)" && go vet ./... && go test -race ./... && go build ./...; \
	else \
		echo "Backend is empty; checks are skipped."; \
	fi

ml-check:
	@if [ -f ml/pyproject.toml ]; then \
		cd ml && $(UV) run --locked ruff check . && $(UV) run --locked ruff format --check . && $(UV) run --locked pytest; \
	else \
		echo "ML is empty; checks are skipped."; \
	fi

# Шесть демо-сценариев через API; нужен запущенный стек (docker compose up -d --build) и Node 20+.
smoke:
	node scripts/smoke-e2e.mjs

# То же и сценарий 7: на время останавливает сервис ml, затем запускает его снова.
smoke-fault:
	node scripts/smoke-e2e.mjs --fault 7
