# Social Media Management Platform — Frontend

React + Vite client for the Social Media Management Platform. Allows users to connect social accounts, create/schedule posts, manage media library, view analytics, and handle approval workflows.

---

## Quick Start

```bash
npm install
cp .env.example .env   # fill in your credentials
npm run dev
```

App runs at `http://localhost:5173`.

---

## Environment Variables

Copy `.env.example` to `.env` and fill in:

| Variable | Description |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase project API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender |
| `VITE_FIREBASE_APP_ID` | Firebase app ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Firebase Analytics measurement ID |
| `VITE_API_URL` | Backend API base URL (default: `http://localhost:5000`) |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for media uploads |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Cloudinary unsigned upload preset |

---

## Project Structure

```
client-class/
├── src/
│   ├── core/              # App entry, Firebase config, routing
│   ├── modules/
│   │   └── social/
│   │       ├── features/  # Feature-driven modules
│   │       │   ├── accounts/    # Connect & manage social accounts
│   │       │   ├── posts/       # Post composer & scheduler
│   │       │   ├── planner/     # Calendar / content planner
│   │       │   ├── library/     # Media library
│   │       │   ├── insights/    # Analytics dashboard
│   │       │   ├── approval/    # Post approval workflow
│   │       │   └── auth/        # OAuth callbacks
│   │       └── pages/           # Top-level page components
│   └── shared/
│       └── components/          # Reusable UI components
├── public/
├── .env.example
├── vite.config.js
└── package.json
```

---

## Key Features

- **Multi-platform Composer** — Create posts for Facebook, Instagram, TikTok, Google Business simultaneously
- **Bulk Scheduling** — Upload & schedule hundreds of posts via CSV/form
- **Media Library** — Cloudinary-backed asset management with folders, tags, and caption templates
- **Content Planner** — Calendar view of all scheduled posts
- **Analytics Dashboard** — Insights & engagement metrics per account and platform
- **Approval Workflow** — Review, comment, approve/reject posts before publishing
- **AI Caption Generator** — Gemini AI-powered smart caption suggestions

---

## Scripts

```bash
npm run dev       # Start development server
npm run build     # Production build
npm run preview   # Preview production build
npm test          # Run tests
```
