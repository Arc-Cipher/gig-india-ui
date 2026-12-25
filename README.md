# GigIndia Frontend (React + TypeScript + Vite)

Web client for the GigIndia freelance marketplace.

## Prerequisites
- Node.js 20+ and npm

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Environment variables:**
   Copy `.env.example` to `.env.local` (leave `VITE_API_BASE_URL` empty locally so Vite proxies `/api` and `/ws` to `http://localhost:8080`):
   ```bash
   cp .env.example .env.local
   ```

3. **Start the dev server:**
   ```bash
   npm run dev
   ```

4. **Production build:**
   ```bash
   npm run build
   ```

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Deployed backend origin (no trailing slash). Leave empty locally. | `https://gigindia-api.onrender.com` |

## Deployment (Vercel or Netlify)

SPA route rewrites are already configured in `vercel.json` (Vercel) and `public/_redirects` (Netlify).

1. Import this repository in **Vercel** or **Netlify**.
2. Set build command to `npm run build` and output directory to `dist`.
3. Add `VITE_API_BASE_URL=https://<your-backend-host>` in the host's environment variables.
4. Make sure your deployed frontend URL is added to `CORS_ALLOWED_ORIGINS` and `WS_ALLOWED_ORIGINS` on the backend.
