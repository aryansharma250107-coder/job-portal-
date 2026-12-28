# SmartHire — Django REST Framework + MySQL Backend

This folder contains the complete Python/Django/MySQL backend blueprint for **SmartHire – AI-Powered Job Portal & Recruitment Management System**.

## Why is there also a live Node/Express server?
The hosted AI Studio preview environment runs Node.js + Vite. Because Python/Django and MySQL daemons are not running in that preview container, the live preview executes against an Express REST API mirroring these exact routes, RBAC roles, and normalized models.

## Local Setup (Python + MySQL)

1. Create a MySQL database:
   ```sql
   CREATE DATABASE smarthire_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'smarthire_user'@'localhost' IDENTIFIED BY 'YOUR_STRONG_PASSWORD';
   GRANT ALL PRIVILEGES ON smarthire_db.* TO 'smarthire_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
2. Install dependencies:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
3. Configure environment variables (`DJANGO_SECRET_KEY`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_HOST`, `MYSQL_PORT`, optional `GEMINI_API_KEY`).
4. Generate and apply migrations:
   ```bash
   python manage.py makemigrations core
   python manage.py migrate
   python manage.py createsuperuser
   python manage.py runserver
   ```
