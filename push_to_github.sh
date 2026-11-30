#!/usr/bin/env bash
# Creates a GitHub repo from this folder and pushes it.
# Needs the GitHub CLI (https://cli.github.com) and `gh auth login` done once.
# Usage: ./push_to_github.sh [repo-name] [--private]
set -euo pipefail
REPO="${1:-salon-assist}"
VISIBILITY="--public"
[[ "${2:-}" == "--private" ]] && VISIBILITY="--private"

cd "$(dirname "$0")"
[ -d .git ] || { git init -b main && git add . && git commit -m "Salon Assist: React + FastAPI + PostgreSQL"; }
gh repo create "$REPO" $VISIBILITY --source=. --remote=origin --push
echo
echo "Pushed. Next: open https://dashboard.render.com/blueprints → New Blueprint Instance → pick '$REPO'."
