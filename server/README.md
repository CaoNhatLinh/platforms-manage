
# Social Media Management Platform — Backend API

Node.js + Express + TypeScript API server. Handles OAuth authentication, multi-platform content publishing, media processing, bulk scheduling, and real-time progress via Socket.IO.

---

## Quick Start

```bash
npm install
cp .env.example .env   # add your credentials
npm run dev            # http://localhost:5000
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default: 5000) |
| `NODE_ENV` | `development` or `production` |
| `SERVER_URL` | Public server URL |
| `CLIENT_URL` | Frontend URL (CORS allowlist) |
| `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` | Meta app credentials |
| `FACEBOOK_REDIRECT_URI` | Facebook OAuth callback |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth |
| `GOOGLE_REDIRECT_URI` | Google OAuth callback |
| `TIKTOK_CLIENT_KEY` / `TIKTOK_CLIENT_SECRET` | TikTok OAuth |
| `TIKTOK_REDIRECT_URI` | TikTok OAuth callback |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Media storage |
| `REDIS_URL` / `REDIS_PASSWORD` / `REDIS_ENABLED` | Optional distributed locking |
| `GEMINI_API_KEY` | AI caption generation |
| `GEMINI_WORKER_URL` / `GEMINI_WORKER_SECRET` | Cloudflare Gemini worker proxy |
| `STABILITY_API_KEY` | Image generation |
| `MAX_SIMPLE_UPLOAD_SIZE` | Max single upload bytes |
| `RESUMABLE_CHUNK_SIZE` | Resumable upload chunk bytes |

---

## API Routes

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `GET` | `/api/accounts` | List connected accounts |
| `GET/DELETE` | `/api/accounts/:id` | Get or disconnect an account |
| `GET` | `/api/accounts/auth/:platform` | Initiate OAuth |
| `GET` | `/api/accounts/auth/:platform/callback` | OAuth callback |
| `GET/POST` | `/api/posts` | List or create a post |
| `PUT/DELETE` | `/api/posts/:id` | Update or delete a post |
| `POST` | `/api/posts/bulk` | Bulk create posts |
| `GET` | `/api/posts/bulk/:bulkId/status` | Bulk job progress |
| `GET/POST/DELETE` | `/api/library` | Media library CRUD |
| `GET` | `/api/insights/:accountId` | Platform analytics |
| `GET/PUT` | `/api/approval/:id` | Approval workflow actions |

Full reference: [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md)

---

## Project Structure

```
src/
├── config/               # Firebase init, app config
├── controllers/          # Express route handlers
├── services/             # Business logic per platform
│   ├── facebook/         # Posts, reels, stories, insights
│   ├── instagram/        # Media, stories, insights
│   ├── tiktok/           # Video publishing
│   └── google/           # Google Business posts
├── handlers/             # Orchestration (bulk pipeline, SAGA)
├── middlewares/          # Auth guard, rate limiter, error handler
├── models/               # Firestore data models
├── routes/               # Express router definitions
├── mappers/              # DTO / response transformers
└── utils/                # Media helpers, distributed lock, socket
```

---

## Key Behaviours

**Bulk publishing** — SAGA transaction pattern; partial failures rollback only failed items. Orphaned Cloudinary files are automatically cleaned up.

**Idempotency** — media uploads and platform API calls are idempotent; `firstCommentPosted` flag prevents duplicate first-comments.

**Rate limiting** — sliding-window in-memory limiter per platform/account:
- Facebook / Instagram: 200 req/h, 60 req/min, 25 posts/day
- TikTok: 100 req/h, 30 req/min, 10 posts/day
- Google: 100 req/h, 20 req/min, 10 posts/day

**Distributed locking** — set `REDIS_ENABLED=true` to use Redis locks across instances (`post:{id}`, `account:{id}`, `bulk:{id}`, TTL 5 min).

**Real-time** — Socket.IO emits throttled progress updates (every 5% change) during bulk jobs.

---

## Scripts

```bash
npm run dev       # nodemon watch mode
npm run build     # compile TypeScript
npm start         # run compiled output
npm test          # run tests
```

---

## Further Reading

- [System Architecture](./docs/ARCHITECTURE.md)
- [Bulk Create System](./docs/BULK_CREATE_README.md)
- [Media Processing Flow](./docs/MEDIA_PROCESSING_FLOW.md)
- [Approval Workflow](./docs/CLIENT_APPROVAL.md)
- [Redis Setup](./docs/REDIS_SETUP_GUIDE.md)
- [API Documentation](./docs/API_DOCUMENTATION.md)
