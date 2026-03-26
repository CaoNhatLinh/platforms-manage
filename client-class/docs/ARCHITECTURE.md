# Frontend Architecture — Client

## Overview

The client is a **React + Vite** app organised by **feature modules**. Each feature owns its components, API calls, handlers, and utilities. Shared UI primitives live in `src/shared/`.

---

## Directory Structure

```
src/
├── core/
│   ├── App.jsx              # Root component, route layout
│   ├── firebase.js          # Firebase SDK init (auth + analytics)
│   └── main.jsx             # Vite entry point
│
├── modules/social/
│   ├── api/                 # All HTTP calls, separated by domain
│   │   ├── apiConfig.js     # Axios instance with interceptors
│   │   ├── apiPath.js       # Centralised URL constants
│   │   ├── accountsApi.js
│   │   ├── postsApi.js
│   │   ├── bulkApi.js
│   │   ├── insightsApi.js
│   │   ├── approvalApi.js
│   │   ├── contentApi.js    # Caption templates, hashtags
│   │   ├── calendarApi.js
│   │   └── aiApi.js
│   │
│   ├── features/
│   │   ├── accounts/        # Connect, list, manage social accounts
│   │   ├── posts/           # Composer, scheduler, bulk upload
│   │   ├── planner/         # Calendar / content planner view
│   │   ├── library/         # Media library (Cloudinary assets)
│   │   ├── insights/        # Analytics & engagement metrics
│   │   ├── approval/        # Review, comment, approve/reject posts
│   │   └── auth/            # OAuth callback pages (FB, Google, TikTok)
│   │
│   └── pages/               # Top-level route pages (one file per route)
│       ├── Login.jsx
│       ├── Accounts.jsx
│       ├── PostManagement.jsx
│       ├── Library.jsx
│       ├── Insights.jsx
│       ├── Approval.jsx
│       └── Settings.jsx
│
└── shared/
    └── components/
        ├── badges/          # AccountHealthBadge, PlatformBadge, etc.
        ├── feedback/        # ErrorBoundary, PostsQueueNotification
        ├── layout/          # MainLayout, sidebar
        ├── modals/          # Confirm, discard, lightbox
        ├── post/            # BasePreview, PostHeader, PostStatusBadge
        └── ui/              # Generic: Button, Card, Badge, Table, ...
```

---

## Feature Module Pattern

Each feature folder follows the same structure:

```
features/<name>/
├── components/      # UI components scoped to this feature
│   ├── <Feature>Root.jsx   # Main panel / container
│   ├── toolbar/
│   ├── modals/
│   ├── items/
│   └── utils/
├── handlers/        # Business-logic handlers
├── services/        # Feature-specific API wrappers (if needed)
├── utils/           # Pure helpers
└── context/         # React context / reducer (if needed)
```

---

## Page → Feature Map

| Page | Main Features Used |
|---|---|
| `PostManagement` | `posts`, `planner`, `feedback` |
| `Library` | `library` |
| `Accounts` | `accounts` |
| `Insights` | `insights`, `planner` (PostDetailModal) |
| `Approval` | `approval`, `posts` |
| `Settings` | AI settings component |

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
