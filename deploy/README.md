# Tuylar.uz — VPS'ga joylash (Contabo, Ubuntu 22.04/24.04)

Qanday ishlaydi: `main` ga o'zgarish tushsa, GitHub Actions avval testlarni o'tkazadi, keyin kodni serverga
(`/opt/tuylar`) ko'chiradi va `deploy/deploy.sh` ni ishga tushiradi. U Docker image'larni quradi, xizmatlarni yangilaydi
(migratsiyalar avtomatik), API tayyorligini kutadi va Telegram webhook'ini o'rnatadi.

Serverda ishlaydigan xizmatlar (`docker-compose.yml`): `caddy` (HTTPS), `web` (sayt), `api`, `worker`, `postgres`, `redis`,
`s3` (rasmlar va musiqa uchun fayl ombori — SeaweedFS).

Maxfiy sozlamalar faqat serverdagi `/opt/tuylar/.env` faylida turadi. GitHub'ga faqat SSH ulanish ma'lumotlari qo'yiladi.

---

## Qisqa yo'l: serverga kirmasdan, faqat GitHub orqali

Kompyuterdan SSH qilib bo'lmasa shu yo'l yetarli (telefondan ham bo'ladi). Pastdagi 2- va 3-bo'limlar kerak emas.
Server: Ubuntu 22.04/24.04, `root` paroli bilan SSH ochiq, 80 va 443-portlar bo'sh.

1. Domenda uchta A yozuv (pastdagi 1-bo'lim).
2. GitHub: **Settings → Secrets and variables → Actions**.

   | Nomi | Qiymati | Bo'lim |
   |---|---|---|
   | `SSH_HOST` | server IP | Secrets |
   | `SSH_PASSWORD` | server `root` paroli | Secrets |
   | `TELEGRAM_BOT_TOKEN` | @BotFather bergan token | Secrets |
   | `DOMAIN` | masalan `tuylar.uz` (`https://` siz) | Variables |
   | `TELEGRAM_BOT_USERNAME` | bot nomi, `@` siz | Variables |
   | `ACME_EMAIL` | emailingiz | Variables |

3. **Actions → Deploy → Run workflow** (`main` tarmog'ida).

Deploy o'zi: portlarni tekshiradi (band bo'lsa hech narsaga tegmay to'xtaydi), Docker o'rnatadi, kodni ko'chiradi,
`.env` ni yaratadi (maxfiy kalitlar serverda tasodifiy yaratiladi) va xizmatlarni ishga tushiradi.
Keyingi deploylarda maxfiy kalitlar o'zgarmaydi. Serverda firewall (ufw) sozlanmaydi; baza va Redis tashqariga ochilmaydi.

Sayt ishlagach **root parolini almashtiring** (va `SSH_PASSWORD` secret'ini yangilang) yoki SSH kalitga o'ting
(`SSH_PRIVATE_KEY` berilsa parol ishlatilmaydi).

---

## 1. Domen (DNS)

Domen sozlamalarida uchta **A** yozuv qo'shing, hammasi Contabo serveringiz IP manziliga:

| Nom | Turi | Qiymat |
|---|---|---|
| `@` (masalan `tuylar.uz`) | A | server IP |
| `api` | A | server IP |
| `files` | A | server IP |

Tekshirish (bir necha daqiqa–soat ketishi mumkin): `ping api.tuylar.uz` server IP'sini ko'rsatsin.

## 2. Serverni tayyorlash (bir marta)

Serverga o'z kompyuteringizdan kiring: `ssh root@SERVER_IP`, so'ng:

```bash
# Tizimni yangilash va Docker o'rnatish
apt update && apt upgrade -y
curl -fsSL https://get.docker.com | sh

# Faqat kerakli portlar ochiq: SSH, HTTP, HTTPS
apt install -y ufw rsync
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable

# Deploy uchun alohida foydalanuvchi (root emas)
adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy
mkdir -p /opt/tuylar /opt/tuylar-backups && chown deploy:deploy /opt/tuylar /opt/tuylar-backups
```

### GitHub Actions uchun SSH kalit

Serverda (root sifatida) yangi kalit yarating — u faqat GitHub uchun:

```bash
su - deploy -c 'mkdir -p ~/.ssh && chmod 700 ~/.ssh && ssh-keygen -t ed25519 -N "" -C github-deploy -f ~/.ssh/github_deploy'
su - deploy -c 'cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys'

# Maxfiy kalit — keyingi qadamda GitHub'ga SSH_PRIVATE_KEY sifatida qo'yasiz (boshqa hech qayerga emas):
cat /home/deploy/.ssh/github_deploy
```

`SSH_KNOWN_HOSTS` uchun **o'z kompyuteringizda** `ssh-keyscan SERVER_IP` buyrug'ini ishga tushiring va natijani oling.

### Sozlamalar fayli

```bash
su - deploy
cd /opt/tuylar
nano .env
```

Ichiga loyihadagi [`.env.example`](../.env.example) mazmunini qo'yib, qiymatlarni to'ldiring:

- `SITE_URL`, `API_URL`, `FILES_URL` — 1-qadamdagi domenlar (`https://` bilan).
- `ACME_EMAIL` — emailingiz (HTTPS sertifikati uchun).
- `SECRET_KEY`, `POSTGRES_PASSWORD`, `S3_SECRET_KEY`, `TELEGRAM_WEBHOOK_SECRET` — har biriga alohida `openssl rand -hex 32` natijasi.
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` — @BotFather'dan.

So'ng: `chmod 600 .env`. **Bu faylni hech kimga yubormang va git'ga qo'shmang.**
`POSTGRES_PASSWORD` ni birinchi ishga tushirishdan keyin o'zgartirmang (baza eski parol bilan yaratilgan bo'ladi).

## 3. GitHub sozlamalari

Repozitoriy → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Qiymat |
|---|---|
| `SSH_HOST` | server IP manzili |
| `SSH_USER` | `deploy` |
| `SSH_PRIVATE_KEY` | `/home/deploy/.ssh/github_deploy` fayl mazmuni (`-----BEGIN` dan `END-----` gacha, to'liq) |
| `SSH_KNOWN_HOSTS` | `ssh-keyscan SERVER_IP` natijasi (tavsiya etiladi; bo'lmasa birinchi ulanishda qabul qilinadi) |
| `SSH_PORT` | faqat SSH porti 22 bo'lmasa |

Ixtiyoriy: **Variables** bo'limida `APP_DIR` (standart `/opt/tuylar`).

## 4. Birinchi deploy

`main` ga birlashtirish (PR merge) avtomatik deploy qiladi. Yoki: **Actions → Deploy → Run workflow**.
Birinchi marta 5–10 daqiqa ketadi (image'lar quriladi). Natija Actions sahifasida ko'rinadi.

Tekshirish: `https://tuylar.uz` ochilsin, `https://api.tuylar.uz/ready` → `{"status":"ready"}`.

## 5. Deploydan keyin (bir marta)

```bash
su - deploy && cd /opt/tuylar

# Birinchi admin: avval saytga Telegram orqali kiring, so'ng Telegram ID'ingiz bilan
docker compose exec api python -m app.cli set-role tg:SIZNING_TELEGRAM_ID admin
```

Telegram ID'ingizni bilish uchun @userinfobot ga yozing.
@BotFather → botingiz → **Bot Settings → Menu Button** avtomatik o'rnatiladi (deploy skripti qiladi).
Mini App'ni alohida ro'yxatdan o'tkazish shart emas.

## 6. Zaxira nusxa (tavsiya etiladi)

```bash
su - deploy
crontab -e
# Qo'shing — har kuni 03:30 da baza va fayllar /opt/tuylar-backups ga, 14 kundan eskilari o'chiriladi:
30 3 * * * /opt/tuylar/deploy/backup.sh >> /opt/tuylar-backups/backup.log 2>&1
```

Zaxira shu serverning o'zida turadi — muhim ma'lumot bo'lsa, vaqti-vaqti bilan boshqa joyga ham ko'chiring
(masalan, o'z kompyuteringizga: `scp -r deploy@SERVER_IP:/opt/tuylar-backups ./`).

Bazani tiklash: `docker compose exec -T postgres pg_restore -U tuylar -d tuylar --clean < /opt/tuylar-backups/SANA/db.dump`

## Foydali buyruqlar (`/opt/tuylar` ichida)

```bash
docker compose ps                    # holat
docker compose logs -f api           # API loglari (worker, web, caddy ham shunday)
bash deploy/deploy.sh                # qo'lda qayta deploy
docker compose restart api worker    # qayta ishga tushirish
```
