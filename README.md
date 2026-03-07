# Social Media Management Platform

A full-stack platform for managing multi-channel social media publishing. Connect Facebook, Instagram, TikTok, and Google Business accounts, then create, schedule, and track posts — individually or in bulk — from a single dashboard.

---

## Repository Layout

```
.
├── client-class/     React + Vite frontend
└── server/           Node.js + Express + TypeScript backend API
```

---

## Quick Start

### Backend
```bash
cd server
npm install
cp .env.example .env    # add your credentials
npm run dev             # http://localhost:5000
```

### Frontend
```bash
cd client-class
npm install
cp .env.example .env    # add your credentials
npm run dev             # http://localhost:5173
```

---

## Platform Support

| Platform | Posts | Reels / Videos | Stories | Analytics |
|---|:---:|:---:|:---:|:---:|
| Facebook | ✅ | ✅ | ✅ | ✅ |
| Instagram | ✅ | ✅ | ✅ | ✅ |
| TikTok | — | ✅ | — | — |
| Google Business | ✅ | — | — | — |

---

## Features

- **Multi-platform composer** — write once, publish to multiple accounts simultaneously
- **Bulk scheduling** — upload hundreds of posts in a single request with CSV/form input
- **Media library** — Cloudinary-backed asset storage with folders, tags, and caption templates
- **Content calendar** — visual calendar view for scheduling and rescheduling
- **Analytics dashboard** — engagement metrics and platform insights per account
- **Approval workflow** — internal review/comment/approve cycle before publishing
- **AI captions** — Gemini AI-powered smart caption suggestions
- **Real-time progress** — Socket.IO live updates during bulk publishing jobs
- **Rate limiting** — per-platform, per-account sliding-window limits
- **Distributed locking** — optional Redis locks for multi-instance deployments

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, Firebase Auth, Cloudinary |
| Backend | Node.js, Express, TypeScript, Firebase Firestore/Storage |
| Real-time | Socket.IO |
| Media | Cloudinary, Stability AI |
| AI | Google Gemini |
| Cache / Lock | Redis (optional) |
| Auth | Firebase + Meta OAuth, Google OAuth, TikTok OAuth |

---

## Documentation

| Topic | Link |
|---|---|
| Backend setup & API overview | [server/README.md](./server/README.md) |
| Frontend setup & feature map | [client-class/README.md](./client-class/README.md) |
| Full API reference | [server/docs/API_DOCUMENTATION.md](./server/docs/API_DOCUMENTATION.md) |
| System architecture | [server/docs/ARCHITECTURE.md](./server/docs/ARCHITECTURE.md) |
| Bulk publishing system | [server/docs/BULK_CREATE_README.md](./server/docs/BULK_CREATE_README.md) |
| Approval workflow | [server/docs/CLIENT_APPROVAL.md](./server/docs/CLIENT_APPROVAL.md) |
| Redis setup | [server/docs/REDIS_SETUP_GUIDE.md](./server/docs/REDIS_SETUP_GUIDE.md) |
| Frontend architecture | [client-class/docs/ARCHITECTURE.md](./client-class/docs/ARCHITECTURE.md) |

