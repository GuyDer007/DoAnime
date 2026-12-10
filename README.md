# DoAnime — Verified Seasonal Anime Schedule (1963 – Present)

เว็บแอปพลิเคชันตารางออกอากาศอนิเมะรายซีซั่นสไตล์ **LiveChart.me Dark Mode** (`#121212`, `#141414`, `#1c1c1c`, `#1e1e1e`, `#3db4f2`) เชื่อมต่อฐานข้อมูลรับรองระดับสากลจาก **Jikan API v4 (MyAnimeList)** และ **AniList GraphQL API** พร้อมระบบ Background Auto-Sync ทุกชั่วโมง (APScheduler) และไม่มีส่วน AI พยากรณ์

## โครงสร้างโปรเจกต์
- `database/schema.sql`: สคีมา PostgreSQL (Supabase) ได้แก่ `anime`, `streaming_links`, `headlines`, `user_watchlist`
- `backend/`: Python FastAPI + `VerifiedAnimeFetcher` (Jikan v4 + AniList GraphQL) + `APScheduler` Cron Job อัปเดตอัตโนมัติทุกชั่วโมง
- `frontend/`: Next.js (App Router) + TypeScript + Tailwind CSS สไตล์ LiveChart.me (Browse ยุค 1963–ปัจจุบัน, Schedule จันทร์–อาทิตย์, Headlines, My List, Live Countdown, Legal Streaming Links)

## การเริ่มต้นรัน
```powershell
# 1. Backend (FastAPI + Hourly APScheduler)
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 2. Frontend (Next.js)
cd frontend
npm install
npm run dev
```
