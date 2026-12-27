FROM ghcr.io/astral-sh/uv:0.11.18 AS uv

FROM python:3.13-slim

RUN addgroup --system --gid 1000 app && \
    adduser --system --uid 1000 --ingroup app app

WORKDIR /app

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy

COPY --from=uv /uv /uvx /bin/

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY ./app ./app
COPY ./migrations ./migrations
COPY alembic.ini entrypoint.sh ./

RUN chown -R app:app /app

ENV PATH="/app/.venv/bin:$PATH"

USER app

HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health')"

CMD ["./entrypoint.sh"]
