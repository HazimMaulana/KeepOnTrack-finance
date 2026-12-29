#!/bin/sh
set -e

mkdir -p /app/data

echo "[KeepOnTrack] Menyiapkan database SQLite..."
node ./node_modules/prisma/build/index.js db push --skip-generate

echo "[KeepOnTrack] Menjalankan server Next.js pada port ${PORT:-3000}..."
exec node server.js
