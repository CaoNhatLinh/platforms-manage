# Social Media Management Platform — Frontend

React + Vite client for managing multi-platform social media publishing. Connects to the backend API at `http://localhost:5000` by default.

---

## Quick Start

```bash
npm install
cp .env.example .env   # add your credentials
npm run dev            # http://localhost:5173
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase project API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender |
| `VITE_FIREBASE_APP_ID` | Firebase app ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Firebase Analytics measurement ID |
| `VITE_API_URL` | Backend base URL (default: `http://localhost:5000`) |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Cloudinary unsigned upload preset |

---

## Project Structure

| Path | Responsibility |
|---|---|
| `src/core/` | App entry, routing, Firebase SDK init |
| `src/modules/social/api/` | HTTP client and domain-scoped API functions |
| `src/modules/social/features/accounts/` | Connect and manage social accounts |
| `src/modules/social/features/posts/` | Post composer, scheduler, bulk upload |
| `src/modules/social/features/content/` | Caption templates and hashtags |
| `src/modules/social/features/library/` | Media library |
| `src/modules/social/features/insights/` | Analytics and engagement |
| `src/modules/social/features/settings/` | App settings |
| `src/modules/social/features/shared/` | Shared feature components |
| `src/modules/social/pages/` | Top-level route pages |

---

## Features

- **Multi-platform composer** — Facebook, Instagram, TikTok, Google Business
- **Bulk scheduling** — create/schedule hundreds of posts at once
- **Media library** — upload, tag, organise assets; caption templates
- **Content calendar** — visualise and reschedule posts
- **Analytics** — per-account engagement metrics
- **Approval workflow** — review, comment, approve/reject before publishing
- **AI captions** — Gemini AI suggestions inside the composer
- **Real-time feedback** — Socket.IO live progress for bulk jobs

---

## Scripts

```bash
npm run dev       # Development server with HMR
npm run build     # Production build
npm run preview   # Preview production build locally
npm test          # Run unit tests
```

---

## Further Reading

- [Architecture & feature map](./docs/ARCHITECTURE.md)
- [Placeholder system](./docs/PLACEHOLDER_ARCHITECTURE.md)
- [Backend–frontend integration](./docs/PLACEHOLDER_BACKEND_FRONTEND_INTEGRATION.md)

