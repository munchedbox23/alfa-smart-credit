FROM python:3.12-slim AS base

WORKDIR /app
RUN pip install --no-cache-dir uv==0.13.5
COPY pyproject.toml uv.lock README.md ./
COPY src ./src

FROM base AS test

COPY tests ./tests
ENV PYTHONIOENCODING=utf-8:strict
RUN uv sync --locked \
    && uv run --locked --no-sync pytest tests -q \
    && touch /tmp/tests-passed

FROM base AS runtime

COPY --from=test /tmp/tests-passed /tmp/tests-passed
RUN uv sync --locked --no-dev && rm /tmp/tests-passed

ENV PATH="/app/.venv/bin:$PATH" ASSISTANCE_HOST=0.0.0.0 PYTHONIOENCODING=utf-8:strict
EXPOSE 8001 8002
CMD ["credit-assistant-api"]
