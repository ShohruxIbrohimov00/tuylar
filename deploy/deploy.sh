#!/usr/bin/env bash
# Serverda ishga tushadi (GitHub Actions yoki qo'lda): bash deploy/deploy.sh
# Kod allaqachon /opt/tuylar ga ko'chirilgan bo'ladi; .env shu papkada (git'ga kirmaydi).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "XATO: $(pwd)/.env yo'q. .env.example dan nusxa olib to'ldiring (deploy/README.md)." >&2
  exit 1
fi

echo "==> Image'lar qurilmoqda"
[ "${SKIP_BUILD:-}" = 1 ] || docker compose build --pull

echo "==> Xizmatlar yangilanmoqda (migratsiyalar API ishga tushganda qo'llanadi)"
docker compose up -d --remove-orphans

echo "==> API tayyor bo'lishini kutamiz"
status=""
for _ in $(seq 1 60); do
  status=$(docker inspect -f '{{.State.Health.Status}}' "$(docker compose ps -q api)" 2>/dev/null || true)
  [ "$status" = "healthy" ] && break
  sleep 5
done
if [ "$status" != "healthy" ]; then
  echo "XATO: API ishga tushmadi (holat: ${status:-none}). Oxirgi loglar:" >&2
  docker compose logs --tail=150 api >&2
  exit 1
fi

echo "==> Telegram webhook va bot menyusi"
docker compose exec -T api python -m app.cli telegram-setup

echo "==> Eski image'lar tozalanmoqda"
docker image prune -f >/dev/null

docker compose ps
echo "Tayyor."
