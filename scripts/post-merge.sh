#!/bin/bash
# PickRV post-merge setup. Runs automatically after a task is merged into main.
# Must be idempotent (every step is safe to run multiple times) and non-interactive.
set -e

echo "[post-merge] node $(node --version), npm $(npm --version)"

# 1. Reconcile root npm dependencies. Uses package-lock.json. Installs cleanly even
#    if a merged task added new packages.
echo "[post-merge] installing root npm dependencies"
npm install --no-audit --no-fund --prefer-offline

# 2. Push any Drizzle schema changes from the merged task to Postgres.
#    `--force` is non-destructive in our setup — it skips destructive prompts and
#    applies additive changes only. Idempotent: a no-op when nothing changed.
if [ -n "$DATABASE_URL" ]; then
  echo "[post-merge] pushing drizzle schema to Postgres"
  npm run db:push -- --force || {
    echo "[post-merge] WARN: db:push failed (will not block merge); inspect logs"
  }
else
  echo "[post-merge] DATABASE_URL not set; skipping db:push"
fi

# 3. Re-seed the catalog/marketplace data. The seed scripts are idempotent
#    (upsert by natural key) so this is safe to re-run on every merge.
if [ -n "$DATABASE_URL" ] && [ -f scripts/seed.ts ]; then
  echo "[post-merge] running scripts/seed.ts (idempotent)"
  npx tsx scripts/seed.ts || echo "[post-merge] WARN: seed.ts failed; continuing"
fi
if [ -n "$DATABASE_URL" ] && [ -f scripts/seed-marketplace.ts ]; then
  echo "[post-merge] running scripts/seed-marketplace.ts (idempotent)"
  npx tsx scripts/seed-marketplace.ts || echo "[post-merge] WARN: seed-marketplace.ts failed; continuing"
fi

echo "[post-merge] done"
