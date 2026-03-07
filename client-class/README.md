# Social Media Management Platform — Frontend

React + Vite client for managing multi-platform social media publishing. Connects to the backend API at `http://localhost:5000` by default.

---

## Quick Start

```bash
npm install
cp .env.example .env   # fill in your credentials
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

```
src/
├── core/                     # App entry, routing, Firebase config
├── modules/
│   └── social/
│       ├── api/              # Centralised API call functions per domain
│       ├── features/
│       │   ├── accounts/     # Connect & manage social accounts
│       │   ├── posts/        # Post composer, scheduler, bulk
│       │   ├── planner/      # Calendar / content planner
│       │   ├── library/      # Media library
│       │   ├── insights/     # Analytics dashboard
│       │   ├── approval/     # Post approval workflow
│       │   └── auth/         # OAuth callbacks (FB, Google, TikTok)
│       └── pages/            # Top-level route pages
└── shared/
    └── components/           # Reusable UI: badges, modals, feedback, layout
```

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

