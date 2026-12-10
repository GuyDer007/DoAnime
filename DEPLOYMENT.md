# คู่มือการ Deploy ระบบ DoAnime ขึ้นออนไลน์ (Deployment Guide)
> **Architecture:** Supabase (PostgreSQL) + Render (FastAPI + APScheduler Auto-Sync) + Vercel (Next.js Frontend)

```mermaid
flowchart LR
    User["ผู้ใช้งาน (Browser)"] --> Vercel["Vercel (DoAnime Next.js)\nNEXT_PUBLIC_API_URL"]
    Vercel -->|HTTPS REST API| Render["Render Web Service\n(FastAPI + APScheduler Cron)"]
    Render -->|AsyncPG / SSL| Supabase[("Supabase\nPostgreSQL Database")]
    Render <--> APIs["Jikan API v4 (MAL) &\nAniList GraphQL API"]
```

---

## ขั้นตอนที่ 0: Push โค้ดขึ้น GitHub

```powershell
cd C:\Users\ASUS\.gemini\antigravity\scratch\doanime
git init
git add .
git commit -m "feat: DoAnime verified seasonal schedule & deployment configs"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/doanime.git
git push -u origin main
```

---

## ขั้นตอนที่ 1: ตั้งค่าฐานข้อมูลบน Supabase (PostgreSQL)

1. สร้างโปรเจกต์ใหม่ที่ [https://supabase.com](https://supabase.com) (แนะนำ Region: Singapore)
2. ไปที่ **SQL Editor → New query** แล้วรันสคริปต์ทั้งหมดใน [`database/schema.sql`](database/schema.sql) เพื่อสร้างตาราง:
   - `anime` (รองรับปี 1963 – ปัจจุบัน, `mal_id`, `anilist_id`, `next_airing_at`)
   - `streaming_links`
   - `headlines`
   - `user_watchlist`
3. คัดลอก **Session Pooler URI** จาก **Connect / Database Settings** แล้วเปลี่ยนคำนำหน้าเป็น `postgresql+asyncpg://`:
   ```text
   postgresql+asyncpg://postgres.<PROJECT_REF>:<YOUR_DB_PASSWORD>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
   ```

---

## ขั้นตอนที่ 2: Deploy Backend (FastAPI + APScheduler) บน Render

1. ไปที่ [https://render.com](https://render.com) → **New + → Web Service** → เลือก Repository `doanime` (หรือใช้ Blueprint จาก [`render.yaml`](render.yaml))
2. ตั้งค่า Service:
   - **Name:** `doanime-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Docker` (ใช้ [`backend/Dockerfile`](backend/Dockerfile)) หรือ `Python 3`
     - **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
     - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
3. เพิ่ม **Environment Variables** (ดูเพิ่มเติมใน [`backend/.env.example`](backend/.env.example)):

| Key | ตัวอย่างค่า (Value) |
| :--- | :--- |
| `DATABASE_URL` | `postgresql+asyncpg://postgres.<REF>:<PASS>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres` |
| `BACKEND_CORS_ORIGINS` | `http://localhost:3000,https://<YOUR_DOANIME>.vercel.app` |
| `JIKAN_API_BASE_URL` | `https://api.jikan.moe/v4` |
| `ANILIST_GRAPHQL_URL` | `https://graphql.anilist.co` |
| `SYNC_INTERVAL_HOURS` | `1` |

4. กด **Create Web Service** และตรวจสอบ `https://doanime-api.onrender.com/api/health` → ต้องแสดง `"scheduler_running": true`

---

## ขั้นตอนที่ 3: Deploy Frontend (Next.js) บน Vercel

1. ไปที่ [https://vercel.com](https://vercel.com) → **Add New... → Project** → เลือก Repository `doanime`
2. ตั้งค่า:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** **`frontend`**
3. เพิ่ม **Environment Variable** (ดู [`frontend/.env.example`](frontend/.env.example)):

| Key | ตัวอย่างค่า (Value) |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `https://doanime-api.onrender.com` |

4. กด **Deploy** แล้วนำ URL ของ Vercel ที่ได้ไปอัปเดตใน `BACKEND_CORS_ORIGINS` บน Render

---

## ขั้นตอนที่ 4: ทดสอบหลัง Deploy

- [ ] เปิดเว็บ DoAnime บน Vercel แล้วกดปุ่ม **Sync Live API** เพื่อทดสอบการซิงค์ข้อมูลจาก Render Backend + Jikan v4 + AniList GraphQL
- [ ] ทดสอบเลือกซีซั่นย้อนหลังไปถึงปี **1963 (Tetsuwan Atom Era)** และแท็บ `TV`, `Movies`, `OVAs`, `All`, `Streams`, `Static`
- [ ] ตรวจสอบ `https://doanime-api.onrender.com/api/health` เพื่อยืนยันว่าระบบ APScheduler ตั้งเวลาอัปเดตรายชั่วโมงทำงานปกติ
