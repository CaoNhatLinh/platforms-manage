# Hashtag Manager - Technical Documentation

> **Version**: 2.1  
> **Updated**: 2026-01-15  
> **Status**: Implemented + Enhancement Roadmap

---

## 1. Overview

Hashtag Manager cho phép người dùng lưu trữ và quản lý các bộ thẻ (hashtag groups) để tái sử dụng khi viết bài.

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                              │
│  ┌───────────────┐    ┌──────────────┐    ┌───────────────┐ │
│  │ BaseEditor    │───▶│HashtagManager│◀───│hashtagService │ │
│  │ (activeTab)   │    │   (popup)    │    │   (API)       │ │
│  └───────────────┘    └──────────────┘    └───────────────┘ │
└────────────────────────────────────────────────────────────┬┘
                                 │ HTTP
┌────────────────────────────────▼────────────────────────────┐
│                        BACKEND                               │
│  ┌───────────────┐    ┌──────────────┐    ┌───────────────┐ │
│  │HashtagController───▶HashtagRepo   │───▶│   Firebase    │ │
│  │  /api/hashtags│    │   (CRUD)     │    │  (Firestore)  │ │
│  └───────────────┘    └──────────────┘    └───────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 3. Data Model (Firestore)

| Field       | Type      | Description                           |
|-------------|-----------|---------------------------------------|
| id          | string    | Auto-generated ID                     |
| userId      | string    | Owner user ID                         |
| name        | string    | Display name (e.g. "Summer Campaign") |
| tags        | string[]  | Array of hashtags                     |
| platform    | string?   | "facebook", "instagram", "tiktok", null |
| createdAt   | timestamp | Creation time                         |

## 4. API Endpoints

| Method | Endpoint              | Description          |
|--------|-----------------------|----------------------|
| GET    | /api/hashtags         | List user's groups   |
| GET    | /api/hashtags?platform=facebook | Filter by platform |
| POST   | /api/hashtags         | Create new group     |
| PUT    | /api/hashtags/:id     | Update group         |
| DELETE | /api/hashtags/:id     | Delete group         |

---

## 5. So sánh với SocialPilot

| Tính năng | Mô tả | Trạng thái |
|-----------|-------|------------|
| **Cloud Storage** | Lưu trữ sync mọi thiết bị | ✅ Đã có |
| **Platform Filter** | Lọc theo nền tảng hiện tại | ✅ Đã có |
| **AI Generation** | Gợi ý hashtag từ nội dung | ✅ Đã có |
| **Hashtag Clusters** | Nhóm hashtag theo chủ đề | ✅ Đã có |
| **Save from AI** | Lưu kết quả AI thành group | 🔄 Đang triển khai |
| **Trending Discovery** | Tìm hashtag đang hot | ❌ Chưa có |
| **Performance Analytics** | Đo lường hiệu quả hashtag | ❌ Chưa có |

---

## 6. Enhancement Roadmap

### Phase 1: Save from AI [CURRENT]
Khi AI generate hashtags → Thêm nút "Lưu thành bộ thẻ mới"

```
┌─────────────────────────────────────┐
│ AI Generated: #tech #coding #ai    │
│                                     │
│ [Insert] [Try Again] [Save Group]  │ ← NEW
└─────────────────────────────────────┘
```

### Phase 2: Trending Discovery
- Integrate API bên thứ 3 (RiteTag, Hashtagify)
- Hiển thị tab "Trending" trong Hashtag Manager
- Filter theo: Platform, Industry/Niche

### Phase 3: Performance Analytics
- Track hashtag usage trong các bài đã đăng
- Ghi nhận engagement (likes, comments, reach)
- Dashboard: Top performing hashtags

---

## 7. User Flow

```mermaid
flowchart TD
    A[User opens Editor] --> B[Click # button]
    B --> C{HashtagManager popup}
    C --> D{Action?}
    D -->|Select saved| E[List groups filtered by platform]
    D -->|Create new| F[Manual input form]
    D -->|AI Generate| G[Call AI API]
    
    E --> H[Insert tags to editor]
    F --> I[Save to Firebase]
    G --> J{Preview result}
    J -->|Insert| H
    J -->|Save Group| I
    
    I --> E
```

---

## 8. Files Reference

### Backend
- [FirebaseHashtagRepository.ts](file:///e:/WORKSPACE/Reactjs/learnReact/api%20facebook/server/src-v2/infrastructure/repositories/FirebaseHashtagRepository.ts)
- [hashtag.controller.ts](file:///e:/WORKSPACE/Reactjs/learnReact/api%20facebook/server/src-v2/controllers/features/hashtags/hashtag.controller.ts)
- [hashtags.routes.ts](file:///e:/WORKSPACE/Reactjs/learnReact/api%20facebook/server/src-v2/routes/hashtags.routes.ts)

### Frontend
- [hashtagService.js](file:///e:/WORKSPACE/Reactjs/learnReact/api%20facebook/client-class/src/shared/services/hashtagService.js)
- [HashtagManager.jsx](file:///e:/WORKSPACE/Reactjs/learnReact/api%20facebook/client-class/src/modules/social/features/posts/components/editor/HashtagManager.jsx)
- [BaseEditor.jsx](file:///e:/WORKSPACE/Reactjs/learnReact/api%20facebook/client-class/src/modules/social/features/posts/components/editor/BaseEditor.jsx)
