# Frontend Architecture — Client

## Overview

The client is a **React + Vite** app organised by **feature modules**. Each feature owns its components, API calls, handlers, and utilities. Shared UI primitives live in `src/shared/`.

---

## Directory Structure

| Path | Responsibility |
|---|---|
| `src/core/` | App entry, routing, Firebase SDK init |
| `src/modules/social/api/` | HTTP client, Axios interceptors, API functions per domain |
| `src/modules/social/features/accounts/` | Connect and manage social accounts |
| `src/modules/social/features/posts/` | Post composer, scheduler, bulk upload |
| `src/modules/social/features/content/` | Caption templates and hashtags |
| `src/modules/social/features/library/` | Media library |
| `src/modules/social/features/insights/` | Analytics and engagement |
| `src/modules/social/features/settings/` | App settings |
| `src/modules/social/features/shared/` | Shared feature components |
| `src/modules/social/pages/` | Top-level route pages (Accounts, PostManagement, Library, Insights, Approval, SocialCalendar, Settings) |

---

## Feature Module Pattern

Each feature folder contains:
- `components/` — UI components scoped to this feature
- `handlers/` — business-logic handlers
- `utils/` — pure helper functions
- `context/` — React context / reducer (if the feature has shared state)
- `services/` — feature-specific API wrappers (when needed beyond the shared API layer)

---

## Page → Feature Map

| Page | Primary Features |
|---|---|
| `PostManagement` | `posts`, `shared` |
| `SocialCalendar` | `posts` (calendar view) |
| `Library` | `library` |
| `Accounts` | `accounts` |
| `Insights` | `insights` |
| `Approval` | `posts`, `shared` |
| `Settings` | `settings` |
| `FacebookCallback`, `GoogleCallback`, `TikTokCallback` | OAuth callbacks |

---

## API Layer

All server communication is centralised in `modules/social/api/`:

- `apiConfig.js` — Axios instance, base URL from `VITE_API_URL`, request/response interceptors
- `apiPath.js` — All endpoint strings in one place (no hardcoded URLs in components)
- Individual `*Api.js` files export typed async functions consumed directly by components or handlers

---

## Real-time (Socket.IO)

A singleton socket client connects on login. Bulk job progress events are received and forwarded to `PostsQueueContext`, which feeds live status indicators in the UI.

---

## State Management

No global state library. State is managed by:
1. **React local state** — for UI interactions
2. **React Context** — for cross-component shared state (`PostsQueueContext`, `MediaLibraryContext`)
3. **Direct API calls** — data is fetched on mount / on demand; no persistent client-side cache
