# System Architecture — Backend

## Overview

The backend follows **Clean Architecture** with four layers: domain, application, infrastructure, and controllers.

Request handling (top-down):
1. **Middlewares** — auth guard, rate limiter, error handler, request logger
2. **Controllers** — parse request, call application use-cases, return response
3. **Application use-cases** — orchestrate domain logic (bulk pipeline, SAGA compensation)
4. **Infrastructure adapters** — Facebook, Instagram, TikTok, Google platform API calls
5. **Persistence** — Firestore (data), Cloudinary (media), Redis (distributed locking, optional)

---

## Directory Map

| Path | Responsibility |
|---|---|
| `src/config/` | Firebase Admin SDK init, app-level settings |
| `src/domain/` | Entities, ports, value-objects, domain services |
| `src/application/` | Use-cases and application services per domain |
| `src/infrastructure/adapters/platforms/` | FB, IG, TikTok, Google API integrations |
| `src/infrastructure/repositories/` | Firestore data access layer |
| `src/infrastructure/cache/` | Redis / in-memory cache |
| `src/infrastructure/queue/` | Job queue for scheduled publishing |
| `src/infrastructure/di/` | Dependency injection container |
| `src/controllers/` | Express route handlers |
| `src/middlewares/` | Auth guard, rate limiter, error handler |
| `src/routes/` | Express router declarations |
| `src/utils/` | Media helpers, socket emitter, distributed lock |

---

## Bulk Publishing Pipeline (SAGA)

A `POST /api/bulk` request executes these steps:
1. Validate all items in the batch
2. Upload media assets to Cloudinary in parallel; orphaned files are cleaned on partial failure
3. Persist post records to Firestore
4. For each item: acquire distributed lock → call platform API → update post status → emit Socket.IO progress at 5% intervals → release lock
5. On failure: SAGA compensation rolls back only the failed item, not the entire batch

---

## Authentication Flow

1. Client calls `GET /api/auth/:platform` — server returns a platform OAuth redirect URL
2. User authorises on the platform OAuth page
3. Platform redirects to `GET /api/auth/:platform/callback` with auth code
4. Server exchanges the code for access + refresh tokens
5. Tokens are encrypted and stored in Firestore
6. Server redirects the browser to the client callback page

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
