#!/usr/bin/env bash
# Starts the whole app for local development:
#   PostgreSQL (docker) · OCR service :8000 · API :4000 · web :3001
# Ctrl+C stops everything this script started.
set -e
cd "$(dirname "$0")"

docker compose up -d db
trap 'kill 0' EXIT

(cd ocr-service && .venv/bin/uvicorn main:app --port 8000) &
(cd backend && npm run start:dev) &
(cd frontend && npm run dev) &
wait
