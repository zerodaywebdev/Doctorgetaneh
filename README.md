# Doctor Getaneh Tutoring — Full‑Stack App

A modern, professional full‑stack website for **Doctor Getaneh Tutoring** (Grades 9–12) with an online registration system, admin dashboard, and SQLite database.

## Features
- Beautiful landing page (Tailwind CDN) with responsive design
- Online registration form (AJAX) that stores submissions in SQLite
- Simple admin dashboard to view, search, export CSV, and delete registrations
- Environment‑based admin token (no password stored in code)
- Security: Helmet, rate limiting, basic validation, CORS off by default
- Dockerfile for one‑command deployment and Procfile for PaaS
- Zero external build steps: just `node server.js`

## Tech
- Node.js + Express
- better‑sqlite3 (embedded DB file: `data/app.db`)
- Tailwind via CDN (no build pipeline)

## Quick Start (Local)
1. **Install Node 18+**.
2. Copy `.env.example` to `.env` and set a strong `ADMIN_TOKEN`.
3. Run:
   ```bash
   npm install
   node server.js
   ```
4. Open http://localhost:3000

The database file will be created at `data/app.db` on first run.

## Admin Dashboard
- Navigate to: `http://localhost:3000/admin.html`
- You will be prompted for the **Admin Token** (from `.env`). The token is stored in memory per tab only.

## API
- `POST /api/register` — Create a registration
- `GET /api/registrations` — List registrations (admin token required)
- `GET /api/export.csv` — Export CSV (admin token required)
- `DELETE /api/registrations/:id` — Delete a record (admin token required)
- `GET /api/health` — Health check

## Docker
```bash
docker build -t doctor-getaneh-tutoring .
docker run -p 3000:3000 --env-file .env -v $(pwd)/data:/app/data doctor-getaneh-tutoring
```
> The volume keeps your SQLite DB persistent.

## Deploy
- **Any Node host** (Render, Fly.io, Railway, etc.): run `node server.js`.
- **Heroku‑like PaaS**: uses `Procfile` (`web: node server.js`).
- **Docker**: use the Docker commands above.

## Customization
- Branding, copy, and sections are in `public/index.html`.
- Colors/styles use Tailwind utility classes (via CDN).

---

© 2025 Doctor Getaneh Tutoring. All rights reserved.
