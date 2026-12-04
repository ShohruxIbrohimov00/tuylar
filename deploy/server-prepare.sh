#!/usr/bin/env bash
# Serverni deployga tayyorlaydi. GitHub Actions uni SSH orqali uzatib ishga tushiradi (bash -s -- APP_DIR).
# Qayta ishga tushirish xavfsiz: bor narsani qayta o'rnatmaydi.
# Muvofiq kelmaydigan holatda HECH NARSA O'ZGARTIRMASDAN to'xtaydi.
set -euo pipefail

APP_DIR="${1:-/opt/tuylar}"

fail() { echo "XATO: $*" >&2; exit 1; }

# ── 1. Tekshiruvlar (hali hech narsa o'zgartirilmaydi) ──

# Papkada begona fayllar bo'lsa to'xtaymiz: kodni ko'chirishda (rsync --delete) ular o'chib ketardi
if [ -d "$APP_DIR" ] && [ -n "$(ls -A "$APP_DIR")" ] && [ ! -f "$APP_DIR/.env" ] && [ ! -f "$APP_DIR/docker-compose.yml" ]; then
  fail "$APP_DIR bo'sh emas va Tuylar loyihasiga o'xshamaydi. APP_DIR o'zgaruvchisiga boshqa papka bering."
fi

# 80/443 band bo'lsa va bu bizning Caddy bo'lmasa — serverda boshqa sayt bor
ours=""
if command -v docker >/dev/null 2>&1; then
  ours=$(docker ps -q --filter "label=com.docker.compose.project.working_dir=$APP_DIR" \
                      --filter "label=com.docker.compose.service=caddy")
fi
if [ -z "$ours" ]; then
  busy=$(ss -H -tlnp '( sport = :80 or sport = :443 )')
  if [ -n "$busy" ]; then
    echo "$busy" >&2
    fail "80 yoki 443-port band: serverda boshqa veb-server ishlayapti. Hech narsa o'zgartirilmadi."
  fi
fi

# ── 2. Kerakli dasturlar ──

need_install=""
command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1 || need_install="docker"
command -v rsync >/dev/null 2>&1 || need_install="$need_install rsync"
command -v openssl >/dev/null 2>&1 || need_install="$need_install openssl"

if [ -n "$need_install" ]; then
  [ "$(id -u)" = 0 ] || fail "O'rnatish kerak ($need_install), buning uchun root foydalanuvchi kerak."
  command -v apt-get >/dev/null 2>&1 || fail "Faqat Ubuntu/Debian qo'llab-quvvatlanadi."
  export DEBIAN_FRONTEND=noninteractive
  echo "==> O'rnatilmoqda: $need_install"
  apt-get update -qq
  apt-get install -y -qq curl ca-certificates rsync openssl >/dev/null
  if ! { command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; }; then
    curl -fsSL https://get.docker.com | sh
  fi
fi

docker info >/dev/null 2>&1 || fail "Docker ishlamayapti yoki bu foydalanuvchida ruxsat yo'q."

mkdir -p "$APP_DIR"
echo "Server tayyor."
