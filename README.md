# Social Media Management Platform

A full-stack social media management system that enables businesses to connect multiple social accounts, schedule and publish content in bulk across platforms (Facebook, Instagram, TikTok, Google Business), manage media assets, review approvals, and view analytics — all from a single dashboard.

---

## Repository Structure

```
api facebook/
├── client-class/     # React + Vite frontend
├── server/           # Node.js + Express + TypeScript backend
└── package.json      # Root workspace config
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- A Firebase project (Firestore + Auth + Storage)
- Cloudinary account (media uploads)
- OAuth apps on Facebook/Meta, Google, TikTok

### Setup

**Backend:**
```bash
cd server
npm install
cp .env.example .env    # fill in credentials
npm run dev
```

**Frontend:**
```bash
cd client-class
npm install
cp .env.example .env    # fill in credentials
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

---

## Supported Platforms

| Platform | Posts | Reels/Videos | Stories | Insights |
|---|---|---|---|---|
| Facebook | ✅ | ✅ | ✅ | ✅ |
| Instagram | ✅ | ✅ | ✅ | ✅ |
| TikTok | — | ✅ | — | — |
| Google Business | ✅ | — | — | — |

---

## Core Features

- **Bulk Publishing** — Schedule hundreds of posts across accounts in a single operation
- **Media Library** — Centralised asset management with folders, tags, and templates
- **Content Planner** — Calendar view for scheduling and rescheduling
- **Analytics** — Engagement metrics and platform insights
- **Approval Workflow** — Internal review and approval before publishing
- **AI Captions** — Gemini AI-powered caption suggestions
- **Real-time Progress** — Socket.IO live updates during bulk publishing

---

## Documentation

| Topic | File |
|---|---|
| Backend API reference | [server/docs/API_DOCUMENTATION.md](./server/docs/API_DOCUMENTATION.md) |
| Bulk create system | [server/docs/BULK_CREATE_README.md](./server/docs/BULK_CREATE_README.md) |
| Media processing flow | [server/docs/MEDIA_PROCESSING_FLOW.md](./server/docs/MEDIA_PROCESSING_FLOW.md) |
| Approval workflow | [server/docs/CLIENT_APPROVAL.md](./server/docs/CLIENT_APPROVAL.md) |
| Redis setup | [server/docs/REDIS_SETUP_GUIDE.md](./server/docs/REDIS_SETUP_GUIDE.md) |
| Backend setup | [server/README.md](./server/README.md) |
| Frontend setup | [client-class/README.md](./client-class/README.md) |

---

## Tech Stack

**Frontend:** React 18, Vite, Firebase Auth, Cloudinary  
**Backend:** Node.js, Express, TypeScript, Firebase Firestore/Storage, Socket.IO, Redis (optional), Cloudinary  
**AI:** Google Gemini (captions), Stability AI (image generation)  
**Auth:** Firebase + Meta OAuth, Google OAuth, TikTok OAuth
