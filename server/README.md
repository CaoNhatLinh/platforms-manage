
# Social Media Management Platform — Backend API

Node.js/Express backend for managing multi-platform social media publishing (Facebook, Instagram, TikTok, Google Business). Supports bulk scheduling, media processing, real-time progress via Socket.IO, and OAuth authentication.

---

## Quick Start

```bash
npm install
cp .env.example .env   # fill in your credentials
npm run dev
```

Server starts at `http://localhost:5000`.

---

## Environment Variables

Copy `.env.example` to `.env` and fill in:

| Variable | Description |
|---|---|
| `PORT` | Server port (default: 5000) |
| `NODE_ENV` | `development` or `production` |
| `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` | Meta app credentials |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth |
| `TIKTOK_CLIENT_KEY` / `TIKTOK_CLIENT_SECRET` | TikTok OAuth |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Media storage |
| `REDIS_URL` / `REDIS_ENABLED` | Optional distributed locking |
| `GEMINI_API_KEY` | AI caption generation |
| `STABILITY_API_KEY` | Image generation |

---

## API Overview

| Route prefix | Description |
|---|---|
| `POST /api/accounts/auth/:platform/callback` | OAuth callbacks (Facebook, Google, TikTok) |
| `GET /api/accounts` | List connected social accounts |
| `POST /api/posts` | Create / schedule a post |
| `POST /api/posts/bulk` | Bulk create posts across accounts |
| `GET /api/posts` | List posts with filters |
| `GET /api/library` | Media library management |
| `GET /api/insights` | Platform analytics & insights |
| `GET /health` | Health check |

Full reference: [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md)

---

## Project Structure

```
server/
├── src/
│   ├── controllers/      # Route handlers
│   ├── services/         # Business logic per platform
│   │   ├── facebook/     # FB posts, reels, stories, insights
│   │   ├── instagram/    # IG media, stories, insights
│   │   ├── tiktok/       # TikTok videos
│   │   └── google/       # Google Business posts
│   ├── handlers/         # Orchestration (bulk, scheduling)
│   ├── middlewares/      # Auth, rate-limiting, error handling
│   ├── models/           # Firebase Firestore data models
│   ├── routes/           # Express route definitions
│   ├── mappers/          # DTO / response transformers
│   ├── utils/            # Helpers (media, lock, socket)
│   └── config/           # App config, Firebase init
├── docs/                 # Technical documentation & flow diagrams
├── uploads/              # Temporary upload buffer
├── .env.example
└── package.json
```

---

## Key Features

- **Multi-platform OAuth** — Facebook (Meta), Google, TikTok
- **Bulk Scheduling** — Create 100s of posts across multiple accounts in one request
- **Media Processing** — Cloudinary upload with parallel processing (2–3× faster bulk)
- **Distributed Locking** — Optional Redis locks prevent race conditions in multi-instance deploys
- **SAGA Transaction Pattern** — Partial failure rollback for bulk operations
- **Real-time Progress** — Socket.IO pushes live status updates during bulk publishing
- **Rate Limiting** — Sliding-window per-platform, per-account limits
- **AI Captions** — Gemini AI integration for smart caption generation

---

## Scripts

```bash
npm run dev       # Start with nodemon (watch mode)
npm run build     # Compile TypeScript
npm start         # Run compiled output
npm test          # Run tests
```

---

## Further Reading

- [Bulk Create System](./docs/BULK_CREATE_README.md)
- [Media Processing Flow](./docs/MEDIA_PROCESSING_FLOW.md)
- [Approval Workflow](./docs/CLIENT_APPROVAL.md)
- [Redis Setup](./docs/REDIS_SETUP_GUIDE.md)
