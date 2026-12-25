# EduZone Deployment Guide

## Backend on Render

1. Use `server` as the service root.
2. Install with `npm ci`.
3. Start with `npm start`.
4. Use Node.js 20 or a supported version within `>=20 <25`.
5. Set `NODE_ENV=production`, `DB_CONFIGURATION`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `CLIENT_URL`, and `BASE_URL`.
6. Use different long random values for the access and refresh secrets.
7. Set `BASE_URL` to the Render origin and `CLIENT_URL` to the exact Vercel origin.
8. Configure `/health` as the health check.
9. For uploads, attach persistent storage and set `UPLOADS_DIR`.

## Frontend on Vercel

1. Use `client` as the project root.
2. Install with `npm ci`.
3. Build with `npm run build`.
4. Publish `dist`.
5. Keep `VITE_BASE_URL` unset when Vercel rewrites should proxy same-origin API requests.
6. Set `VITE_BASE_URL` only when direct browser requests to the Render API origin are intended.
7. Update `client/vercel.json` if the Render hostname changes.

## Pre-launch verification

- Confirm MongoDB Atlas network access and database credentials.
- Confirm CORS includes the final production frontend origin.
- Confirm cookies are HTTPS-compatible and cross-origin settings match the deployment.
- Verify uploaded media from a persistent disk or object storage.
- Smoke-test registration, login, refresh, logout, course discovery, and protected role routes.
- Do not store production credentials in tracked files.
