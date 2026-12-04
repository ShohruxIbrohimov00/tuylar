#!/usr/bin/env bash
# Serverdagi .env faylini yaratadi yoki yangilaydi. Qiymatlar buyruq satrida emas, stdin orqali
# "KALIT=qiymat" ko'rinishida keladi (jarayonlar ro'yxatida ko'rinmaydi).
#
#   printf 'DOMAIN=tuylar.uz\n...' | bash deploy/write-env.sh /opt/tuylar
#
# - Maxfiy kalitlar serverning o'zida bir marta tasodifiy yaratiladi va keyin HECH QACHON o'zgartirilmaydi
#   (POSTGRES_PASSWORD o'zgarsa baza ochilmay qoladi).
# - Domen, email va bot ma'lumotlari: berilgan bo'lsa yangilanadi, bo'sh bo'lsa eskisi qoladi.
set -euo pipefail
umask 077

ENV_FILE="${1:-.}/.env"
fail() { echo "XATO: $*" >&2; exit 1; }

DOMAIN="" ACME_EMAIL="" TELEGRAM_BOT_TOKEN="" TELEGRAM_BOT_USERNAME=""
while IFS= read -r line || [ -n "$line" ]; do
  line="${line%$'\r'}"
  key="${line%%=*}"
  value="${line#*=}"
  case "$key" in
    DOMAIN|ACME_EMAIL|TELEGRAM_BOT_TOKEN|TELEGRAM_BOT_USERNAME) printf -v "$key" '%s' "$value" ;;
  esac
done

# Ko'p uchraydigan xatolar: "https://tuylar.uz/" yoki "@tuylar_bot"
DOMAIN="${DOMAIN#http://}"; DOMAIN="${DOMAIN#https://}"; DOMAIN="${DOMAIN%/}"
TELEGRAM_BOT_USERNAME="${TELEGRAM_BOT_USERNAME#@}"

check() { [ -z "$2" ] || [[ "$2" =~ $3 ]] || fail "$1 noto'g'ri formatda."; }
check DOMAIN "$DOMAIN" '^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$'
check ACME_EMAIL "$ACME_EMAIL" '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
check TELEGRAM_BOT_USERNAME "$TELEGRAM_BOT_USERNAME" '^[A-Za-z0-9_]{5,32}$'
check TELEGRAM_BOT_TOKEN "$TELEGRAM_BOT_TOKEN" '^[0-9]+:[A-Za-z0-9_-]{20,}$'

# Birinchi marta hamma ma'lumot shart: yarim .env yaratilmaydi
if [ ! -f "$ENV_FILE" ]; then
  missing=""
  for key in DOMAIN ACME_EMAIL TELEGRAM_BOT_TOKEN TELEGRAM_BOT_USERNAME; do
    [ -n "${!key}" ] || missing="$missing $key"
  done
  [ -z "$missing" ] || fail "GitHub Secrets/Variables'da yo'q:$missing (deploy/README.md)"
  : > "$ENV_FILE"
fi
chmod 600 "$ENV_FILE"

current() { sed -n "s/^$1=//p" "$ENV_FILE" | tail -n 1; }

put() { # put KALIT qiymat
  local tmp="$ENV_FILE.tmp"
  grep -v "^$1=" "$ENV_FILE" > "$tmp" || true
  printf '%s=%s\n' "$1" "$2" >> "$tmp"
  mv "$tmp" "$ENV_FILE"
}

for key in SECRET_KEY POSTGRES_PASSWORD S3_SECRET_KEY TELEGRAM_WEBHOOK_SECRET; do
  if [ -z "$(current "$key")" ]; then
    secret=$(openssl rand -hex 32)
    put "$key" "$secret"
  fi
done

if [ -n "$DOMAIN" ]; then
  put SITE_URL "https://$DOMAIN"
  put API_URL "https://api.$DOMAIN"
  put FILES_URL "https://files.$DOMAIN"
fi
[ -z "$ACME_EMAIL" ] || put ACME_EMAIL "$ACME_EMAIL"
[ -z "$TELEGRAM_BOT_TOKEN" ] || put TELEGRAM_BOT_TOKEN "$TELEGRAM_BOT_TOKEN"
[ -z "$TELEGRAM_BOT_USERNAME" ] || put TELEGRAM_BOT_USERNAME "$TELEGRAM_BOT_USERNAME"

echo ".env tayyor."
