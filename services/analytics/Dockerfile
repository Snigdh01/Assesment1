# Multi-stage non-root Dockerfile for WorkSphere FastAPI Analytics Service (Assessment 09)
FROM python:3.12-slim AS builder
WORKDIR /build
COPY services/analytics/requirements.txt ./
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

FROM python:3.12-slim AS runner
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1
RUN useradd --create-home --shell /bin/sh appuser
COPY --from=builder /install /usr/local
COPY --chown=appuser:appuser services/analytics/app ./app
USER appuser
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')" || exit 1
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
