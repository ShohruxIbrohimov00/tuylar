"""Lokal ishga tushirish: backend 8100-portda, frontend 3100-portda.

    .venv\\Scripts\\python dev.py

Bu yerdagi qiymatlar `.env` dan ustun turadi, `.env` fayli oʻzgartirilmaydi.
Terminalda oldindan berilgan muhit oʻzgaruvchilari esa bulardan ustun.
8000 va 3000-portlar bu kompyuterda boshqa loyiha tomonidan band.
"""

import os
from pathlib import Path

import uvicorn

BACKEND_DIR = Path(__file__).resolve().parent
API_PORT = 8100
SITE_URL = "http://localhost:3100"

DEFAULTS = {
    "PYTHONUTF8": "1",  # Windows konsoli cp1251: log xatolarining oldini oladi
    "API_PUBLIC_URL": f"http://localhost:{API_PORT}",
    "PUBLIC_SITE_URL": SITE_URL,
    "CORS_ORIGINS": f'["{SITE_URL}"]',
    # Development'da haqiqiy raqamlarga SMS ketmaydi, kod server logiga chiqadi
    "SMS_ENABLED": "false",
}

if __name__ == "__main__":
    for key, value in DEFAULTS.items():
        os.environ.setdefault(key, value)
    uvicorn.run(
        "app.main:app",
        port=API_PORT,
        app_dir=str(BACKEND_DIR),
        reload=True,
        reload_dirs=[str(BACKEND_DIR / "app")],
    )
