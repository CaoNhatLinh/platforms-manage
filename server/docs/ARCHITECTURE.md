# System Architecture — Backend

## Overview

The backend follows a **layered architecture** with clear separation between controllers, services, handlers, and infrastructure.

```
HTTP Request
     │
     ▼
┌──────────────┐
│ Middlewares  │  Auth guard, rate limiter, error handler, request logger
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Controllers  │  Parse request, delegate to handlers/services, return response
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  Handlers /  │  Orchestrate use-cases (bulk pipeline, SAGA compensation)
│  Services    │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Platform   │  Facebook, Instagram, TikTok, Google — platform API calls
│   Adapters   │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  Firestore   │  Persistent data models for posts, accounts, library, approvals
│  Cloudinary  │  Media asset storage
│  Redis       │  Distributed locking (optional)
└──────────────┘
```

---

## Directory Map

| Path | Responsibility |
|---|---|
| `src/config/` | Firebase Admin SDK init, app-level config |
| `src/controllers/` | Route handler functions |
| `src/services/facebook/` | FB posts, reels, stories, insights |
| `src/services/instagram/` | IG media, stories, carousels, insights |
| `src/services/tiktok/` | TikTok video publishing |
| `src/services/google/` | Google Business profile posts |
| `src/handlers/` | BulkPublishHandler (SAGA), ScheduleHandler |
| `src/middlewares/` | `authGuard`, `rateLimiter`, `errorHandler` |
| `src/models/` | Firestore document schemas |
| `src/routes/` | Express router declarations |
| `src/mappers/` | Platform response → internal DTO |
| `src/utils/` | `distributedLock`, `socketEmitter`, `mediaProcessor` |

---

## Bulk Publishing Pipeline (SAGA)

```
Client POST /api/posts/bulk
        │
        ▼
BulkPublishHandler.execute()
        │
        ├── 1. Validate all items
        ├── 2. Upload media in parallel (Cloudinary)  ← cleanup on partial fail
        ├── 3. Persist post records to Firestore
        └── 4. For each item:
                ├── Acquire distributed lock (Redis or in-memory)
                ├── Call platform API
                ├── Update post status in Firestore
                ├── Emit Socket.IO progress (throttled 5%)
                └── Release lock
                    ↕ on failure → SAGA compensation (rollback that item only)
```

---

## Authentication Flow

```
Browser → GET /api/accounts/auth/:platform
                │
                ▼
         Redirect to platform OAuth page
                │
                ▼
Browser → GET /api/accounts/auth/:platform/callback
                │
                ▼
         Exchange code → access token + refresh token
                │
                ▼
         Store tokens in Firestore (encrypted)
                │
                ▼
         Redirect to client /callback page
```

---

## Rate Limiting

Sliding-window algorithm enforced per `accountId` + `platform`:

| Platform | Req / hour | Req / min | Posts / day |
|---|---|---|---|
| Facebook / Instagram | 200 | 60 | 25 |
| TikTok | 100 | 30 | 10 |
| Google | 100 | 20 | 10 |

---

## Data Models (Firestore Collections)

| Collection | Description |
|---|---|
| `accounts` | Connected social accounts + tokens |
| `posts` | Individual post records with status |
| `bulkJobs` | Bulk operation metadata and progress |
| `library` | Media assets (images, videos, captions) |
| `approvals` | Approval requests linked to posts |
| `scheduleGroups` | Groups of posts sharing a schedule slot |
