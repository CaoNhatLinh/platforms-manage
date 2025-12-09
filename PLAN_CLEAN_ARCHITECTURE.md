# Clean Architecture Plan - Backend Restructure

## Mục Lục
1. [Phân Tích Chi Tiết Files Hiện Tại](#phân-tích-chi-tiết-files-hiện-tại)
2. [Vấn Đề Nhận Diện](#vấn-đề-nhận-diện)
3. [Kiến Trúc Đề Xuất](#kiến-trúc-đề-xuất)
4. [Kế Hoạch Triển Khai](#kế-hoạch-triển-khai)

---

## Phân Tích Chi Tiết Files Hiện Tại

### Ma Trận Functions Theo Platform

#### Facebook Services (Đã tách tốt [Icon: CheckCircle])
| File | Lines | Functions | Chức năng |
|------|-------|-----------|-----------|
| `common.ts` | 64 | `handleFacebookError`, `detectFacebookErrorType` | Error handling, BASE_URL |
| `pages.service.ts` | 59 | `getPages`, `getInsights` | Page management |
| `posts.service.ts` | 386 | `getPosts`, `getPost`, `createPost`, `publishFacebookPost`, `updatePost`, `deletePost`, `getPostInsights`, `getVideoInsights`, `getPostWithInsights`, ... | **QUÁ LỚN** - Cần tách thêm |
| `media.service.ts` | 242 | `publishPhotoStory`, `publishVideoStory`, `uploadPhoto`, `publishVideoFromUrl`, `publishFacebookReel`, `getPageStories` | Media upload & stories |
| `reels.service.ts` | 66 | `initializeUpload`, `uploadVideo`, `publishReel` | Reel upload (chunked) |
| `index.ts` | 10 | Spread exports | Re-export all services |

**Vấn đề:** `posts.service.ts` quá lớn (386 lines), cần tách `insights` ra file riêng.

#### Instagram Service (Chưa tách [Icon: X])
| File | Lines | Functions | Chức năng |
|------|-------|-----------|-----------|
| `instagram.service.ts` | 454 | `fetchInstagramPosts`, `waitForContainer`, `getInstagramMedia`, `getInstagramPost`, `publishToInstagram`, `publishInstagramCarousel`, `publishInstagramPost`, `publishInstagramStory`, `getInstagramStories`, `getMediaInsights`, `getStoryWithInsights` | **TẤT CẢ trong 1 file** |

**Vấn đề nghiêm trọng:** Tất cả logic IG trong 1 file. Cần tách thành nhiều files như Facebook.

#### Google Service
| File | Lines | Functions | Chức năng |
|------|-------|-----------|-----------|
| `google.service.ts` | 111 | `createPost`, `getLocations`, `getPosts`, `getPost` | Đơn giản, OK |

#### Orchestrators (Logic chung [Icon: CheckCircle])
| File | Lines | Functions | Vai trò |
|------|-------|-----------|---------|
| `postsAggregator.service.ts` | 289 | `getAggregatedPosts`, `fetchAccountPosts`, `fetchFacebookPosts`, `fetchGooglePosts`, `filterByDateRange`, `getPostsByDate`, `getScheduledPosts` | Gom posts từ tất cả platforms |
| `publisher.service.ts` | 343 | `findPageForPlatform`, `validatePlatformContent`, `publishToPlatform`, `processSocialAccount`, `processPost` | Đăng bài đa nền tảng |

**Nhận xét:** 2 files này design tốt - là orchestrators điều phối các platform services.

#### SocialAccounts Service
| File | Lines | Functions | Chức năng |
|------|-------|-----------|-----------|
| `socialAccounts.service.ts` | 310 | `connectFacebookAccountWithCode`, `connectFacebookAccount`, `connectGoogleAccountWithCode`, `fetchAndSaveGoogleAccounts`, `refreshGoogleToken`, `ensureValidGoogleToken`, `getUserSocialAccounts`, `disconnectSocialAccount` | OAuth & token management |

**Nhận xét:** Có thể tách thành `meta.auth.ts` và `google.auth.ts`.

---

### Phân Tích Controllers Chi Tiết

#### Tổng quan Controllers Hiện Tại
```
controllers/
├── ai.controller.ts              # 8KB - AI features
├── auth.controller.ts            # 1KB - Authentication (Nhỏ, OK)
├── calendar.controller.ts        # 12KB - Calendar events (QUÁ LỚN)
├── facebook.controller.ts        # 10KB - FB API (Xử lý cả IG?!)
├── socialAccounts.controller.ts  # 13KB - OAuth, accounts
├── sounds.controller.ts          # 0.5KB - Sound/music
├── stories.controller.ts         # 11KB - FB + IG stories
├── user.controller.ts            # 9KB - User profile, stats
└── posts/                        # Thư mục con
    ├── posts.controller.ts       # 20KB - CRUD posts (QUÁ LỚN!)
    ├── drafts.controller.ts      # 5KB - Drafts CRUD
    ├── scheduledPosts.controller.ts # 6KB - Scheduled posts
    ├── bulkReels.controller.ts   # 11KB - Bulk import reels
    ├── facebook.posts.controller.ts # 5KB - FB-specific?
    └── index.ts
```

#### Ma Trận Functions Trong Controllers

| Controller | File | Functions | Vấn đề |
|------------|------|-----------|--------|
| **posts.controller** | 472 lines | `createPost`, `getPosts`, `getPostById`, `updatePostSchedule`, `getPostComments`, `getPostEngagement` | Business logic phức tạp trong `getPostById` và `getPostEngagement` - switch FB/IG/scheduled |
| **calendar.controller** | 245 lines | `getCalendarEvents` | 1 function 200+ lines - quá dài, logic mapping phức tạp |
| **facebook.controller** | 246 lines | `getPages`, `getPosts`, `createPost`, `getInsights`, `uploadPhoto`, `publishToInstagram` | `publishToInstagram` không nên ở đây! |
| **socialAccounts.controller** | 403 lines | `initiateFacebookAuth`, `handleFacebookCallback`, `connectFacebook`, `initiateGoogleAuth`, `handleGoogleCallback`, `connectGoogle`, `refreshGoogleToken`, `getAccounts`, `disconnectAccount`, `checkAllAccountsHealth`, `checkAccountHealth`, `validateAccount` | Quá nhiều methods, nên tách FB/Google auth |
| **stories.controller** | 281 lines | `publishStories`, `getScheduledStories`, `updateStorySchedule`, `deleteScheduledStory` | Xử lý cả FB + IG trong cùng functions |
| **user.controller** | 260 lines | `getProfile`, `updateProfile`, `getStats`, `deleteAccount`, `getCurrentUser` | OK nhưng `getStats` phức tạp |
| **drafts.controller** | 142 lines | `getDrafts`, `createDraft`, `updateDraft`, `deleteDraft` | [Icon: CheckCircle] Tốt, đơn giản |
| **scheduledPosts.controller** | 168 lines | `getScheduledPosts`, `updateScheduledPost`, `deleteScheduledPost` | [Icon: CheckCircle] OK |
| **bulkReels.controller** | 298 lines | `processReelForPlatform`, `processReel`, `bulkImportReels` | Logic phức tạp nhưng hợp lý |

#### Vấn Đề Chính Với Controllers

**1. posts.controller.ts - QUÁ LỚN (472 lines)**
```typescript
// Hiện tại: Logic switch platform trong controller
getPostById: async (req, res) => {
    if (id.startsWith('fb_')) {
        // 50+ lines xử lý Facebook
    } else if (id.startsWith('ig_')) {
        // 30+ lines xử lý Instagram
    } else {
        // Xử lý scheduled/draft
    }
}
```
**Nên:** Move platform switching logic vào Handler layer.

**2. facebook.controller.ts - SAI VỊ TRÍ**
```typescript
// publishToInstagram() nằm trong facebook.controller.ts?!
publishToInstagram: async (req, res) => {
    // Gọi instagramService từ facebook controller
    await instagramService.publishToInstagram(...)
}
```
**Nên:** Tạo instagram.controller.ts hoặc xử lý qua handler.

**3. calendar.controller.ts - 1 FUNCTION QUÁ DÀI**
```typescript
getCalendarEvents: async (req, res) => {
    // 200+ lines trong 1 function
    // Fetch posts, stories, scheduled, merge, map...
}
```
**Nên:** Tách thành helper functions hoặc dùng orchestrator.

**4. socialAccounts.controller.ts - THIẾU TÁCH BIỆT**
```typescript
// Xử lý cả Facebook + Google trong cùng controller
// Nên tách auth flows theo platform
```

---
### Đề Xuất Restructure Controllers

#### [Icon: CheckCircle] QUYẾT ĐỊNH: Hybrid Approach

**Feature-first cho Controllers** (user-facing API)
**Platform-first cho Services** (internal implementation)

#### Nguyên Tắc Thiết Kế

| Layer | Tổ chức theo | Lý do |
|-------|-------------|-------|
| **Routes** | Feature | `/api/posts`, `/api/stories` - đơn giản cho client |
| **Controllers** | Feature | User thao tác theo feature, không quan tâm platform |
| **Handlers** | Bridge | Parse request, route tới đúng platform |
| **Services** | Platform | Mỗi platform có API riêng (Graph API, Google API) |

---

#### Cấu Trúc Mới - Feature-first Controllers

```
controllers/
│
├── common/                              # [COMMON] Shared utilities
│   ├── base.controller.ts              # Base class với error handling
│   ├── response.utils.ts               # Chuẩn hóa response format
│   ├── auth.middleware.ts              # Auth check helpers
│   └── index.ts
│
├── features/                            # [FEATURE] User-facing controllers
│   │
│   ├── posts/                          # Posts feature
│   │   ├── posts.controller.ts         # GET/POST /api/posts
│   │   ├── posts.types.ts              # Request/Response types
│   │   └── index.ts
│   │
│   ├── reels/                          # Reels feature
│   │   ├── reels.controller.ts         # GET/POST /api/reels
│   │   ├── bulk-import.controller.ts   # POST /api/reels/bulk
│   │   └── index.ts
│   │
│   ├── stories/                        # Stories feature
│   │   ├── stories.controller.ts       # GET/POST /api/stories
│   │   └── index.ts
│   │
│   ├── drafts/                         # Drafts feature
│   │   ├── drafts.controller.ts        # CRUD drafts
│   │   └── index.ts
│   │
│   ├── scheduled/                      # Scheduled posts
│   │   ├── scheduled.controller.ts     # Manage scheduled
│   │   └── index.ts
│   │
│   ├── calendar/                       # Calendar view
│   │   ├── calendar.controller.ts      # GET /api/calendar
│   │   └── index.ts
│   │
│   ├── insights/                       # Analytics
│   │   ├── insights.controller.ts      # GET /api/insights
│   │   └── index.ts
│   │
│   ├── accounts/                       # Account management
│   │   ├── accounts.controller.ts      # GET /api/accounts
│   │   ├── connect.controller.ts       # OAuth flows
│   │   └── index.ts
│   │
│   ├── user/                           # User profile
│   │   ├── user.controller.ts          # Profile, preferences
│   │   └── index.ts
│   │
│   └── ai/                             # AI features
│       ├── ai.controller.ts            # Content generation
│       └── index.ts
│
├── handlers/                            # [HANDLERS] Platform routing
│   ├── posts.handler.ts                # Route posts to FB/IG/Google
│   ├── stories.handler.ts              # Route stories
│   ├── insights.handler.ts             # Route insights
│   ├── accounts.handler.ts             # Route auth flows
│   └── index.ts
│
└── index.ts                             # Main export
```

---

#### Cấu Trúc Services - Platform-first

```
services/
├── platforms/                           # [PLATFORM] API implementations
│   │
│   ├── meta/                           # Meta (Facebook + Instagram)
│   │   ├── common/                     # Shared Meta logic
│   │   │   ├── meta.api.ts             # Graph API caller utility
│   │   │   ├── meta.error.ts           # Error handling
│   │   │   ├── meta.auth.ts            # Token management
│   │   │   └── index.ts
│   │   │
│   │   ├── facebook/                   # Facebook-specific
│   │   │   ├── fb.posts.ts             # Posts API
│   │   │   ├── fb.reels.ts             # Reels API
│   │   │   ├── fb.stories.ts           # Stories API
│   │   │   ├── fb.media.ts             # Media upload
│   │   │   ├── fb.insights.ts          # Insights API
│   │   │   ├── fb.pages.ts             # Pages API
│   │   │   └── index.ts
│   │   │
│   │   ├── instagram/                  # Instagram-specific
│   │   │   ├── ig.posts.ts             # Posts/Media API
│   │   │   ├── ig.reels.ts             # Reels API
│   │   │   ├── ig.stories.ts           # Stories API
│   │   │   ├── ig.media.ts             # Media upload
│   │   │   ├── ig.insights.ts          # Insights API
│   │   │   └── index.ts
│   │   │
│   │   └── index.ts                    # Export MetaService
│   │
│   ├── google/                         # Google Business
│   │   ├── google.posts.ts             # Local Posts API
│   │   ├── google.locations.ts         # Locations API
│   │   ├── google.auth.ts              # OAuth
│   │   └── index.ts
│   │
│   └── index.ts                        # Export all platform services
│
├── orchestrators/                       # [ORCHESTRATORS] Cross-platform
│   ├── publisher.orchestrator.ts       # Publish to multiple platforms
│   ├── aggregator.orchestrator.ts      # Aggregate posts from all
│   ├── scheduler.orchestrator.ts       # Schedule management
│   └── index.ts
│
├── core/                                # [CORE] Business services
│   ├── accounts.service.ts             # Account management
│   └── index.ts
│
└── index.ts
```

---

#### Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT REQUEST                            │
│                    GET /api/posts/fb_123456                      │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│  ROUTE: routes/posts.routes.ts                                   │
│  router.get('/:id', postsController.getPostById)                │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│  CONTROLLER: controllers/features/posts/posts.controller.ts     │
│  - Validate request (auth, params)                              │
│  - Call handler                                                 │
│  - Format response                                              │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│  HANDLER: controllers/handlers/posts.handler.ts                 │
│  - Parse postId: "fb_123456" → platform: "facebook"             │
│  - Find account with matching platform                          │
│  - Route to correct service                                     │
└─────────────────────────────────────────────────────────────────┘
                               │
          ┌────────────────────┼────────────────────┐
          │                    │                    │
          ▼                    ▼                    ▼
   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
   │ FB Service   │    │ IG Service   │    │ Google Svc   │
   │ fb.posts.ts  │    │ ig.posts.ts  │    │ google.posts │
   └──────────────┘    └──────────────┘    └──────────────┘
          │                    │                    │
          ▼                    ▼                    ▼
   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
   │ Graph API    │    │ Graph API    │    │ Google API   │
   │ /123456      │    │ /media/xxx   │    │ /localPosts  │
   └──────────────┘    └──────────────┘    └──────────────┘
```

---

#### So Sánh Trước và Sau

| Aspect | HIỆN TẠI | SAU RESTRUCTURE |
|--------|----------|-----------------|
| **Tìm code posts FB** | `controllers/posts.controller.ts` (472 lines, mixed) | `services/platforms/meta/facebook/fb.posts.ts` |
| **Thêm TikTok** | Sửa nhiều files | Tạo `services/platforms/tiktok/` + update handler |
| **Debug calendar** | `calendar.controller.ts` (245 lines, mixed logic) | `controllers/features/calendar/` (thin) + `orchestrators/aggregator.ts` |
| **Sửa IG Insights** | Tìm trong `instagram.service.ts` (454 lines) | `services/platforms/meta/instagram/ig.insights.ts` |
| **Tìm OAuth flow** | `socialAccounts.controller.ts` (cả FB+Google) | `controllers/features/accounts/connect.controller.ts` → handler → platform service |

#### Ví Dụ Flow Request

```
[Request: GET /api/posts/:id]
        │
        ▼
┌──────────────────────────────┐
│  features/content/           │
│  posts.controller.ts         │  ← Thin controller, validate input
│  getPostById()               │
└──────────────────────────────┘
        │
        ▼
┌──────────────────────────────┐
│  handlers/                   │
│  posts.handler.ts            │  ← Parse postId, route to platform
│  getPost()                   │
└──────────────────────────────┘
        │
        ├── fb_xxx → platforms/meta/facebook/fb.posts.controller.ts
        │
        ├── ig_xxx → platforms/meta/instagram/ig.posts.controller.ts
        │
        └── google_xxx → platforms/google/google.posts.controller.ts
```

#### So Sánh Cấu Trúc

| Hiện Tại | Đề Xuất | Lợi Ích |
|----------|---------|---------|
| `facebook.controller.ts` (chứa cả IG) | `platforms/meta/facebook/` + `platforms/meta/instagram/` | Tách biệt rõ ràng |
| `posts.controller.ts` (472 lines) | `features/content/posts.controller.ts` (thin) + `handlers/` | Giảm complexity |
| `socialAccounts.controller.ts` (cả FB+Google) | `platforms/meta/common/meta.auth.controller.ts` + `platforms/google/google.auth.controller.ts` | OAuth tách theo platform |
| Không có common | `common/base.controller.ts` | Reuse error handling |

#### Code Example: Platform Controller vs Feature Controller

```typescript
// ============================================
// platforms/meta/facebook/fb.posts.controller.ts
// Platform-specific: CHỈ xử lý Facebook API
// ============================================
import { facebookPostService } from '@services/platforms/meta/facebook';

export const fbPostsController = {
    // Trực tiếp gọi Facebook Graph API
    getPost: async (postId: string, accessToken: string) => {
        return await facebookPostService.getPost(postId, accessToken);
    },
    
    createPost: async (pageId: string, data: any, accessToken: string) => {
        return await facebookPostService.createPost(pageId, data, accessToken);
    },
    
    deletePost: async (postId: string, accessToken: string) => {
        return await facebookPostService.deletePost(postId, accessToken);
    }
};

// ============================================
// features/content/posts.controller.ts  
// Feature controller: Thin, gọi handler để route
// ============================================
import { postsHandler } from '@handlers/posts.handler';

export const postsController = {
    // Không biết platform nào - delegate cho handler
    getPostById: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) return res.status(401).json({ success: false });
            
            const { id } = req.params;
            
            // Handler sẽ parse ID và route tới platform controller phù hợp
            const result = await postsHandler.getPostById(id, userId);
            
            return res.json({ success: true, data: result });
        } catch (error: any) {
            return res.status(500).json({ success: false, error: error.message });
        }
    },
    
    // Aggregated posts từ tất cả platforms
    getPosts: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            const options = req.query;
            
            // Handler gọi tất cả platform controllers và merge
            const result = await postsHandler.getAggregatedPosts(userId, options);
            
            return res.json({ success: true, data: result });
        } catch (error: any) {
            return res.status(500).json({ success: false, error: error.message });
        }
    }
};

// ============================================
// handlers/posts.handler.ts
// Handler: Route request tới đúng platform
// ============================================
import { fbPostsController } from '@controllers/platforms/meta/facebook';
import { igPostsController } from '@controllers/platforms/meta/instagram';
import { googlePostsController } from '@controllers/platforms/google';

export class PostsHandler {
    async getPostById(postId: string, userId: string) {
        const { platform, realId } = this.parsePostId(postId);
        const account = await this.findAccount(userId, platform);
        
        switch (platform) {
            case 'facebook':
                return fbPostsController.getPost(realId, account.accessToken);
            case 'instagram':
                return igPostsController.getPost(realId, account.accessToken);
            case 'google':
                return googlePostsController.getPost(realId, account.accessToken);
            default:
                throw new Error(`Unknown platform: ${platform}`);
        }
    }
    
    parsePostId(postId: string) {
        if (postId.startsWith('fb_')) return { platform: 'facebook', realId: postId.slice(3) };
        if (postId.startsWith('ig_')) return { platform: 'instagram', realId: postId.slice(3) };
        if (postId.startsWith('google_')) return { platform: 'google', realId: postId.slice(7) };
        throw new Error('Invalid post ID format');
    }
}
```

#### Khi Thêm Platform Mới (VD: TikTok)

```
1. Tạo platforms/tiktok/
   ├── tiktok.auth.controller.ts
   ├── tiktok.posts.controller.ts
   ├── tiktok.videos.controller.ts
   └── index.ts

2. Update handlers/posts.handler.ts:
   case 'tiktok':
       return tiktokPostsController.getPost(realId, account.accessToken);

3. KHÔNG cần sửa features/content/posts.controller.ts
   → Vẫn chạy bình thường!
```

#### Thin Controller Pattern
```typescript
// BEFORE: Fat controller with business logic
getPostById: async (req, res) => {
    const { id } = req.params;
    const accounts = await socialAccountsService.getUserSocialAccounts(userId);
    
    if (id.startsWith('fb_')) {
        // 50 lines of Facebook logic
    } else if (id.startsWith('ig_')) {
        // 30 lines of Instagram logic
    }
    // ... more logic
}

// AFTER: Thin controller calling handler
getPostById: async (req, res) => {
    try {
        const userId = req.user?.uid;
        if (!userId) return res.status(401).json({ success: false });
        
        const { id } = req.params;
        const result = await postsHandler.getPostById(id, userId);
        
        return res.json({ success: true, data: result });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
}
```

**Vấn đề chính:**
1. Controllers chứa quá nhiều business logic
2. `facebook.controller.ts` xử lý cả Instagram (sai vị trí)
3. Không có handler layer giữa controller và service

---

### Ma Trận Dependencies

```
┌─────────────────┐     ┌───────────────────────┐     ┌──────────────────┐
│   Controllers   │────▶│   Orchestrators       │────▶│ Platform Services│
│                 │     │                       │     │                  │
│ posts.ctrl      │     │ postsAggregator       │     │ facebook/        │
│ calendar.ctrl   │────▶│ publisher             │────▶│ instagram/       │
│ stories.ctrl    │     │                       │     │ google/          │
│ facebook.ctrl   │     └───────────────────────┘     └──────────────────┘
└─────────────────┘              │                            │
         │                       │                            │
         │                       ▼                            ▼
         │              ┌───────────────────────┐     ┌──────────────────┐
         └─────────────▶│    Repositories       │     │    External APIs │
                        │                       │     │                  │
                        │ posts.repository      │     │ Meta Graph API   │
                        │ socialAccounts.repo   │     │ Google API       │
                        │ stories.repository    │     │                  │
                        └───────────────────────┘     └──────────────────┘
```

---

### Điểm Tốt Hiện Tại [Icon: CheckCircle]

1. **Facebook đã tách theo chức năng** - model tốt để follow
2. **Orchestrators pattern** - `postsAggregator` và `publisher` design tốt
3. **Error handling** - `common.ts` có error handling thống nhất
4. **Repository pattern** - tách biệt data access

### Điểm Cần Cải Thiện [Icon: AlertTriangle]

1. **Instagram chưa tách** - 1 file 454 lines
2. **posts.service.ts quá lớn** - 386 lines, cần tách insights
3. **Controllers có business logic** - nên thin hơn
4. **Types rời rạc** - khó tìm và maintain
5. **Thiếu Handler layer** - controller gọi thẳng service
6. **[NEW] Hàm ở sai file** - Xem phân tích chi tiết bên dưới

---

## [Icon: AlertTriangle] Phân Tích Chi Tiết: Hàm Ở Sai Vị Trí

### Nguyên Tắc: Mỗi file CHỈ chứa hàm đúng với chức năng tên file

---

### Facebook Services - Phân Tích

#### `media.service.ts` - HIỆN TẠI

| Hàm | Chức năng thực tế | Nên ở file |
|-----|-------------------|------------|
| `publishPhotoStory` | **STORY** (dùng `/photo_stories`) | [Icon: X] `fb.stories.ts` |
| `publishVideoStory` | **STORY** (dùng `/video_stories`) | [Icon: X] `fb.stories.ts` |
| `uploadPhoto` | Upload photo đã publish | [Icon: CheckCircle] `fb.media.ts` OK |
| `uploadUnpublishedPhoto` | Upload photo chưa publish | [Icon: CheckCircle] `fb.media.ts` OK |
| `initVideoUpload` | Init video upload session | [Icon: CheckCircle] `fb.media.ts` OK |
| `uploadVideoChunk` | Upload video chunk | [Icon: CheckCircle] `fb.media.ts` OK |
| `finishVideoUpload` | Finish video upload | [Icon: CheckCircle] `fb.media.ts` OK |
| `publishVideoFromUrl` | Publish video từ URL | [Icon: X] Có thể ở `fb.posts.ts` hoặc `fb.videos.ts` |
| `publishFacebookReel` | **REEL** (dùng `/video_reels`) | [Icon: X] `fb.reels.ts` |
| `getPageStories` | Get stories | [Icon: X] `fb.stories.ts` |

**Vấn đề:** File `media.service.ts` đang chứa:
- 2 hàm STORY → nên ở `stories`
- 1 hàm REEL → nên ở `reels` 
- 1 hàm GET stories → nên ở `stories`

---

#### `posts.service.ts` - HIỆN TẠI (386 lines)

| Hàm | Chức năng thực tế | Nên ở file |
|-----|-------------------|------------|
| `getPosts` | Get posts từ page | [Icon: CheckCircle] `fb.posts.ts` OK |
| `getPost` | Get single post | [Icon: CheckCircle] `fb.posts.ts` OK |
| `getPostEngagement` | Get engagement metrics | [Icon: X] `fb.insights.ts` |
| `createPost` | Create new post | [Icon: CheckCircle] `fb.posts.ts` OK |
| `publishFacebookPost` | Publish post (image/video/reel) | [Icon: AlertTriangle] Logic quá phức tạp, nên tách |
| `updateScheduledPost` | Update scheduled time | [Icon: CheckCircle] `fb.posts.ts` OK |
| `updatePost` | Update post content | [Icon: CheckCircle] `fb.posts.ts` OK |
| `deletePost` | Delete post | [Icon: CheckCircle] `fb.posts.ts` OK |
| `getPostInsights` | Get post insights | [Icon: X] `fb.insights.ts` |
| `getPostComments` | Get comments | [Icon: X] `fb.engagement.ts` hoặc `fb.insights.ts` |
| `getPostReactions` | Get reactions | [Icon: X] `fb.engagement.ts` hoặc `fb.insights.ts` |
| `getVideoInsights` | Get video insights | [Icon: X] `fb.insights.ts` |
| `getPostWithInsights` | (convenience method) | [Icon: X] `fb.insights.ts` |

**Vấn đề:** 5 hàm insights/engagement nên ở file riêng.

---

#### `reels.service.ts` - HIỆN TẠI (66 lines)

| Hàm | Chức năng thực tế | Nên ở file |
|-----|-------------------|------------|
| `initializeUpload` | Init reel upload | [Icon: CheckCircle] OK nhưng trùng với media? |
| `uploadVideo` | Upload reel video | [Icon: CheckCircle] OK |
| `publishReel` | Publish reel | [Icon: CheckCircle] OK |

**Nhưng:** `publishFacebookReel` trong `media.service.ts` cũng làm việc tương tự!
→ **DUPLICATE LOGIC** cần merge vào 1 chỗ.

---

### Instagram Service - Phân Tích (454 lines trong 1 file!)

| Hàm | Chức năng thực tế | Nên ở file |
|-----|-------------------|------------|
| `fetchInstagramPosts` | Fetch và map posts | [Icon: X] `ig.posts.ts` |
| `waitForContainer` | Wait for container ready | [Icon: X] `ig.common.ts` (utility) |
| `getInstagramMedia` | Get media list | [Icon: X] `ig.media.ts` |
| `getInstagramPost` | Get single post | [Icon: X] `ig.posts.ts` |
| `publishToInstagram` | Publish single media | [Icon: X] `ig.posts.ts` hoặc `ig.publish.ts` |
| `publishInstagramCarousel` | Publish carousel | [Icon: X] `ig.posts.ts` |
| `publishInstagramPost` | Unified publish | [Icon: X] `ig.posts.ts` |
| `publishInstagramStory` | **STORY** | [Icon: X] `ig.stories.ts` |
| `getInstagramStories` | Get stories | [Icon: X] `ig.stories.ts` |
| `getMediaInsights` | Get insights | [Icon: X] `ig.insights.ts` |
| `getStoryWithInsights` | Story + insights | [Icon: X] `ig.insights.ts` hoặc `ig.stories.ts` |

---

## Đề Xuất Refactor Services

### Facebook Services - SAU REFACTOR

```
services/platforms/meta/facebook/
├── fb.common.ts          # BASE_URL, handleFacebookError, utilities
├── fb.posts.ts           # CRUD posts: getPosts, getPost, createPost, updatePost, deletePost
├── fb.reels.ts           # Tất cả reels: initUpload, upload, publishReel, publishFacebookReel
├── fb.stories.ts         # Tất cả stories: publishPhotoStory, publishVideoStory, getPageStories
├── fb.media.ts           # Upload only: uploadPhoto, uploadUnpublishedPhoto, initVideoUpload, uploadVideoChunk, finishVideoUpload
├── fb.insights.ts        # Tất cả insights: getPostInsights, getVideoInsights, getPostWithInsights, getPostEngagement
├── fb.pages.ts           # Pages: getPages, getInsights
└── index.ts
```

### Instagram Services - SAU REFACTOR

```
services/platforms/meta/instagram/
├── ig.common.ts          # delay, waitForContainer, isLikelyIgUserId
├── ig.posts.ts           # Posts: fetchInstagramPosts, getInstagramPost, publishToInstagram, publishInstagramPost, publishInstagramCarousel
├── ig.stories.ts         # Stories: publishInstagramStory, getInstagramStories
├── ig.media.ts           # Media: getInstagramMedia
├── ig.insights.ts        # Insights: getMediaInsights, getStoryWithInsights
└── index.ts
```

---

## Ma Trận Di Chuyển Hàm

### Facebook: media.service.ts → Tách

| Hàm | Từ | Đến |
|-----|-----|-----|
| `publishPhotoStory` | media.service.ts | **fb.stories.ts** |
| `publishVideoStory` | media.service.ts | **fb.stories.ts** |
| `publishFacebookReel` | media.service.ts | **fb.reels.ts** |
| `getPageStories` | media.service.ts | **fb.stories.ts** |
| `publishVideoFromUrl` | media.service.ts | **fb.posts.ts** (video post) |

### Facebook: posts.service.ts → Tách

| Hàm | Từ | Đến |
|-----|-----|-----|
| `getPostEngagement` | posts.service.ts | **fb.insights.ts** |
| `getPostInsights` | posts.service.ts | **fb.insights.ts** |
| `getPostComments` | posts.service.ts | **fb.insights.ts** |
| `getPostReactions` | posts.service.ts | **fb.insights.ts** |
| `getVideoInsights` | posts.service.ts | **fb.insights.ts** |
| `getPostWithInsights` | posts.service.ts | **fb.insights.ts** |

### Instagram: Tách hoàn toàn

| Hàm | Từ | Đến |
|-----|-----|-----|
| `waitForContainer` | instagram.service.ts | **ig.common.ts** |
| `fetchInstagramPosts` | instagram.service.ts | **ig.posts.ts** |
| `getInstagramMedia` | instagram.service.ts | **ig.media.ts** |
| `getInstagramPost` | instagram.service.ts | **ig.posts.ts** |
| `publishToInstagram` | instagram.service.ts | **ig.posts.ts** |
| `publishInstagramCarousel` | instagram.service.ts | **ig.posts.ts** |
| `publishInstagramPost` | instagram.service.ts | **ig.posts.ts** |
| `publishInstagramStory` | instagram.service.ts | **ig.stories.ts** |
| `getInstagramStories` | instagram.service.ts | **ig.stories.ts** |
| `getMediaInsights` | instagram.service.ts | **ig.insights.ts** |
| `getStoryWithInsights` | instagram.service.ts | **ig.insights.ts** |

---

## Dependency giữa các files

```
fb.stories.ts
  └── imports fb.media.ts (uploadUnpublishedPhoto để lấy photoId cho story)

fb.posts.ts
  └── imports fb.media.ts (uploadUnpublishedPhoto cho carousel posts)

fb.reels.ts
  └── standalone (upload trực tiếp qua resumable upload)

ig.posts.ts
  └── imports ig.common.ts (waitForContainer)

ig.stories.ts
  └── imports ig.common.ts (waitForContainer)
```

### Ví dụ: fb.stories.ts sau refactor

```typescript
// fb.stories.ts
import { BASE_URL, handleFacebookError } from './fb.common';
import { facebookMediaService } from './fb.media';

export const facebookStoriesService = {
    // Dùng media service để upload photo, sau đó publish story
    publishPhotoStory: async (pageId: string, url: string, accessToken: string) => {
        // Step 1: Upload ảnh (gọi media service)
        const photoId = await facebookMediaService.uploadUnpublishedPhoto(pageId, undefined, url, accessToken);
        
        // Step 2: Publish story (logic riêng của stories)
        const storyResponse = await axios.post(`${BASE_URL}/${pageId}/photo_stories`, {
            photo_id: photoId,
            access_token: accessToken
        });
        return storyResponse.data;
    },
    
    publishVideoStory: async (...) => { ... },
    
    getPageStories: async (...) => { ... }
};
```

## Phân Tích Kiến Trúc Hiện Tại

#### 2. Thư mục `services/platforms/` - Không nhất quán
```
platforms/
├── facebook/              # 6 files - Đã tách theo chức năng [Icon: CheckCircle]
│   ├── posts.service.ts   # 15KB - QUÁ LỚN, chứa quá nhiều hàm
│   ├── media.service.ts
│   ├── pages.service.ts
│   ├── reels.service.ts
│   ├── common.ts
│   └── index.ts
├── instagram/             # CHỈ 1 file - CHƯA TÁCH [Icon: X]
│   └── instagram.service.ts  # 14KB - QUÁ LỚN, chứa mọi thứ
├── google/                # CHỈ 1 file
│   └── google.service.ts
├── postsAggregator.service.ts  # Orchestrator OK
└── publisher.service.ts        # Orchestrator OK
```
**Vấn đề:** Instagram service quá lớn, chưa tách theo chức năng như Facebook.

#### 3. Thư mục `controllers/` - Rời rạc, logic phức tạp
```
controllers/
├── facebook.controller.ts      # 10KB - Xử lý cả IG trong đây
├── posts/                      # Đã tách [Icon: CheckCircle]
│   ├── posts.controller.ts     # 20KB - QUÁ LỚN
│   ├── drafts.controller.ts
│   ├── facebook.posts.controller.ts
│   └── ...
├── stories.controller.ts       # Xử lý cả FB + IG stories
└── ...
```
**Vấn đề:** Logic business phức tạp trong controller, nên ở service layer.

#### 4. Thiếu layer trung gian (Handlers/Orchestrators)
- Không có nơi quyết định route request tới service nào
- Logic routing bị phân tán trong controllers
- Khó thêm platform mới

---

## Kiến Trúc Đề Xuất - Clean Architecture

### [Icon: FolderTree] Cấu Trúc Mới

```
server/src/
├── types/                          # Layer 1: Type Definitions
│   ├── common/                     # Shared types
│   │   ├── api.types.ts           # ApiResponse, Pagination
│   │   ├── auth.types.ts          # AuthenticatedRequest, User
│   │   └── index.ts
│   ├── entities/                   # Domain entities
│   │   ├── account.types.ts       # SocialAccount
│   │   ├── post.types.ts          # Post, PostStatus
│   │   ├── media.types.ts         # MediaItem, MediaType
│   │   └── index.ts
│   ├── dtos/                       # Data Transfer Objects
│   │   ├── post.dto.ts            # PostDTO, PostEngagementDTO
│   │   ├── account.dto.ts         # AccountDTO, AccountHealthDTO
│   │   ├── user.dto.ts            # UserProfileDTO
│   │   ├── insights.dto.ts        # InsightsDTO cho từng platform
│   │   └── index.ts
│   ├── platform/                   # Platform-specific types
│   │   ├── meta.types.ts          # FB + IG shared types
│   │   ├── facebook.types.ts      # FB-only types
│   │   ├── instagram.types.ts     # IG-only types
│   │   ├── google.types.ts        # Google-only types
│   │   └── index.ts
│   └── index.ts                    # Re-export all
│
├── constants/                      # Layer 2: Constants
│   ├── http.constants.ts          # HTTP_STATUS, ERROR_MESSAGES
│   ├── api.constants.ts           # API URLs, Versions
│   ├── platform.constants.ts      # Platform names, limits
│   ├── validation.constants.ts    # Validation rules
│   └── index.ts
│
├── utils/                          # Layer 3: Pure Utilities
│   ├── date.utils.ts              # Date formatting
│   ├── string.utils.ts            # String manipulation
│   ├── url.utils.ts               # URL parsing, validation
│   ├── media.utils.ts             # Media type detection
│   └── index.ts
│
├── mappers/                        # Layer 4: Data Mappers
│   ├── post.mapper.ts             # RawPost -> PostDTO
│   ├── account.mapper.ts          # Raw -> AccountDTO
│   ├── engagement.mapper.ts       # Raw -> EngagementDTO
│   ├── insights.mapper.ts         # Platform insights -> unified
│   └── index.ts
│
├── services/                       # Layer 5: Services
│   ├── platforms/                  # Platform implementations
│   │   ├── meta/                  # [NEW] FB + IG Unified
│   │   │   ├── common/            # Shared Meta logic
│   │   │   │   ├── meta.base.ts   # Base class/interface
│   │   │   │   ├── meta.auth.ts   # Token management
│   │   │   │   ├── meta.api.ts    # API caller utility
│   │   │   │   └── index.ts
│   │   │   ├── facebook/          # Facebook-specific
│   │   │   │   ├── fb.posts.ts
│   │   │   │   ├── fb.reels.ts
│   │   │   │   ├── fb.stories.ts
│   │   │   │   ├── fb.media.ts
│   │   │   │   ├── fb.insights.ts
│   │   │   │   ├── fb.pages.ts
│   │   │   │   └── index.ts
│   │   │   ├── instagram/         # Instagram-specific
│   │   │   │   ├── ig.posts.ts
│   │   │   │   ├── ig.reels.ts
│   │   │   │   ├── ig.stories.ts
│   │   │   │   ├── ig.media.ts
│   │   │   │   ├── ig.insights.ts
│   │   │   │   └── index.ts
│   │   │   └── index.ts           # Export unified MetaService
│   │   │
│   │   ├── google/                # Google-specific
│   │   │   ├── google.posts.ts
│   │   │   ├── google.media.ts
│   │   │   ├── google.insights.ts
│   │   │   └── index.ts
│   │   │
│   │   └── index.ts               # Export all platforms
│   │
│   ├── handlers/                   # [NEW] Request Handlers
│   │   ├── posts.handler.ts       # Route to correct platform
│   │   ├── stories.handler.ts
│   │   ├── insights.handler.ts
│   │   ├── media.handler.ts
│   │   └── index.ts
│   │
│   ├── orchestrators/              # Cross-platform logic
│   │   ├── publisher.orchestrator.ts   # Publish to multiple platforms
│   │   ├── aggregator.orchestrator.ts  # Aggregate from platforms
│   │   ├── scheduler.orchestrator.ts   # Schedule management
│   │   └── index.ts
│   │
│   ├── core/                       # Core business services
│   │   ├── accounts.service.ts
│   │   ├── auth.service.ts
│   │   └── index.ts
│   │
│   └── index.ts
│
├── controllers/                    # Layer 6: Controllers (Thin)
│   ├── posts.controller.ts        # Route -> Handler -> Response
│   ├── stories.controller.ts
│   ├── accounts.controller.ts
│   ├── insights.controller.ts
│   ├── calendar.controller.ts
│   ├── auth.controller.ts
│   └── index.ts
│
├── routes/                         # Layer 7: Routes
├── middlewares/                    # Middleware
├── repositories/                   # Data access
└── config/                         # Configuration
```

---

## Nguyên Tắc Thiết Kế

### 1. Single Responsibility
Mỗi file CHỈ làm MỘT việc:
- `fb.posts.ts` - CHỈ xử lý Facebook posts
- `fb.reels.ts` - CHỉ xử lý Facebook reels
- `post.dto.ts` - CHỉ chứa Post DTOs

### 2. Platform Grouping
```
Meta (Facebook + Instagram)
├── Shared: Token format, API base URL, Error handling
├── Facebook-specific: Pages, Page Posts, Page Stories
└── Instagram-specific: IG Business Account, IG Media

Google
├── Google Business Profile
├── Local Posts
```

### 3. Handler Pattern
```typescript
// handlers/posts.handler.ts
export class PostsHandler {
  async getPost(postId: string, accounts: SocialAccount[]) {
    const { platform, realId } = this.parsePostId(postId);
    
    switch (platform) {
      case 'facebook':
        return this.metaService.facebook.posts.getPost(realId, token);
      case 'instagram':
        return this.metaService.instagram.posts.getPost(realId, token);
      case 'google':
        return this.googleService.posts.getPost(realId, token);
      default:
        throw new Error('Unknown platform');
    }
  }
  
  // Trả về unified PostDTO
  async getPostWithInsights(postId: string, accounts: SocialAccount[]): Promise<PostDTO> {
    const rawPost = await this.getPost(postId, accounts);
    const insights = await this.insightsHandler.getInsights(postId, accounts);
    return this.postMapper.toDTO(rawPost, insights);
  }
}
```

### 4. Interface Contracts
```typescript
// types/platform/meta.types.ts
export interface IPlatformPostsService {
  getPost(id: string, token: string): Promise<RawPlatformPost>;
  getPosts(accountId: string, token: string): Promise<RawPlatformPost[]>;
  createPost(data: CreatePostPayload, token: string): Promise<CreateResult>;
  deletePost(id: string, token: string): Promise<void>;
}

export interface IPlatformInsightsService {
  getPostInsights(id: string, token: string): Promise<RawInsights>;
  getAccountInsights(id: string, token: string): Promise<RawInsights>;
}
```

---

## Kế Hoạch Triển Khai Từng Bước

### Phase 1: Types Restructure
**Mục tiêu:** Tách types thành files rõ ràng theo domain

```
Step 1.1: Tạo thư mục types/common/
Step 1.2: Tạo thư mục types/entities/
Step 1.3: Tạo thư mục types/dtos/
Step 1.4: Tạo thư mục types/platform/
Step 1.5: Di chuyển và tách interfaces
Step 1.6: Update imports trong toàn bộ codebase
```

### Phase 2: Utils & Mappers
**Mục tiêu:** Tổ chức utilities và mappers

```
Step 2.1: Tạo các utility files mới
Step 2.2: Tách mappers theo domain
Step 2.3: Update imports
```

### Phase 3: Instagram Service Restructure
**Mục tiêu:** Tách instagram.service.ts như Facebook

```
Step 3.1: Tạo ig.posts.ts
Step 3.2: Tạo ig.reels.ts  
Step 3.3: Tạo ig.stories.ts
Step 3.4: Tạo ig.media.ts
Step 3.5: Tạo ig.insights.ts
Step 3.6: Tạo index.ts exports
Step 3.7: Update imports
```

### Phase 4: Meta Common Layer
**Mục tiêu:** Extract shared FB + IG logic

```
Step 4.1: Tạo meta/common/meta.base.ts
Step 4.2: Tạo meta/common/meta.api.ts
Step 4.3: Tạo meta/common/meta.auth.ts
Step 4.4: Di chuyển FB và IG vào meta/
Step 4.5: Update imports
```

### Phase 5: Handlers Layer
**Mục tiêu:** Tạo request handlers

```
Step 5.1: Tạo handlers/posts.handler.ts
Step 5.2: Tạo handlers/stories.handler.ts
Step 5.3: Tạo handlers/insights.handler.ts
Step 5.4: Update controllers để dùng handlers
```

### Phase 6: Controllers Cleanup
**Mục tiêu:** Thin controllers

```
Step 6.1: Remove business logic từ controllers
Step 6.2: Controllers chỉ: validate -> call handler -> respond
Step 6.3: Merge overlapping controllers
```

---

## [Icon: Shield] CHECKLIST TRIỂN KHAI AN TOÀN

### Nguyên Tắc Vàng
1. **1 file tại 1 thời điểm** - Không sửa nhiều files cùng lúc
2. **Tạo mới trước, xóa sau** - Keep old code until new code works
3. **Test sau mỗi step** - Chạy server sau mỗi thay đổi
4. **Commit thường xuyên** - Backup trước mỗi phase

---

## PHASE 0: CHUẨN BỊ [Độ rủi ro: Thấp]

### Step 0.1: Backup & Git
```bash
[ ] git add -A && git commit -m "backup before clean architecture refactor"
[ ] git checkout -b refactor/clean-architecture
```

### Step 0.2: Chạy server kiểm tra baseline
```bash
[ ] cd server && npm run dev
[ ] Đảm bảo server chạy không lỗi
[ ] Test 1 API endpoint (GET /api/posts)
```

---

## PHASE 3A: FACEBOOK SERVICES REFACTOR [Độ rủi ro: TRUNG BÌNH]

**Lý do làm trước Phase 1-2:** Services là phần quan trọng nhất, và FB đã có cấu trúc tốt để cải thiện.

### Step 3A.1: Tạo fb.insights.ts (CHỈ TẠO MỚI)
**Rủi ro: Thấp** - Chỉ tạo file mới, không sửa file cũ

```
[ ] Tạo file: services/platforms/facebook/insights.service.ts
[ ] Copy 6 hàm insights từ posts.service.ts vào file mới:
    - getPostEngagement
    - getPostInsights  
    - getPostComments
    - getPostReactions
    - getVideoInsights
    - getPostWithInsights
[ ] Export: export const facebookInsightsService = { ... }
[ ] KHÔNG xóa hàm cũ trong posts.service.ts (giữ cả 2 bản)
```

### Step 3A.2: Update index.ts để export insights
**Rủi ro: Thấp**

```
[ ] Edit services/platforms/facebook/index.ts
[ ] Thêm: import { facebookInsightsService } from './insights.service';
[ ] Thêm vào spread export
```

### Step 3A.3: Test insights service mới
**[Icon: Shield] CHECKPOINT**

```
[ ] npm run dev - Server chạy không lỗi
[ ] Gọi thử API insight để verify
[ ] git commit -m "feat: add fb.insights.ts (parallel with old)"
```

### Step 3A.4: Update callers từ posts.service sang insights.service
**Rủi ro: Trung bình** - Sửa imports

```
[ ] Tìm tất cả files import getPostInsights từ posts.service
    - grep -r "facebookPostService.getPostInsights" server/src/
    - grep -r "facebookPostService.getPostEngagement" server/src/
[ ] Từng file một, đổi sang import từ insights.service
[ ] Test sau mỗi file đổi
```

### Step 3A.5: Xóa hàm cũ trong posts.service.ts
**Rủi ro: Trung bình** - Chỉ làm sau khi Step 3A.4 pass

```
[ ] Xóa 6 hàm đã chuyển sang insights.service.ts
[ ] npm run dev - Kiểm tra không lỗi
[ ] git commit -m "refactor: move insights functions to fb.insights.ts"
```

---

### Step 3A.6: Tạo fb.stories.ts (CHỈ TẠO MỚI)
**Rủi ro: Thấp**

```
[ ] Tạo file: services/platforms/facebook/stories.service.ts
[ ] Copy 3 hàm từ media.service.ts:
    - publishPhotoStory
    - publishVideoStory
    - getPageStories
[ ] Export: export const facebookStoriesService = { ... }
[ ] KHÔNG xóa hàm cũ trong media.service.ts
```

### Step 3A.7: Update index.ts
```
[ ] Thêm export cho facebookStoriesService
```

### Step 3A.8: Test stories service mới
**[Icon: Shield] CHECKPOINT**

```
[ ] npm run dev
[ ] git commit -m "feat: add fb.stories.ts (parallel with old)"
```

### Step 3A.9: Update callers sang stories.service
```
[ ] Tìm: grep -r "facebookMediaService.publishPhotoStory" server/src/
[ ] Tìm: grep -r "facebookMediaService.publishVideoStory" server/src/
[ ] Tìm: grep -r "facebookMediaService.getPageStories" server/src/
[ ] Từng file đổi import
[ ] Test sau mỗi file
```

### Step 3A.10: Xóa hàm cũ trong media.service.ts
```
[ ] Xóa 3 hàm đã chuyển
[ ] npm run dev
[ ] git commit -m "refactor: move story functions to fb.stories.ts"
```

---

### Step 3A.11: Di chuyển publishFacebookReel từ media.service.ts sang reels.service.ts
**Rủi ro: Trung bình** - Có thể duplicate logic

```
[ ] Xem reels.service.ts có hàm tương tự không
[ ] Nếu có: Merge logic, giữ version tốt hơn
[ ] Nếu không: Copy hàm sang reels.service.ts
[ ] Update callers
[ ] Xóa hàm cũ trong media.service.ts
[ ] git commit -m "refactor: consolidate reel functions in fb.reels.ts"
```

---

## PHASE 3B: INSTAGRAM SERVICE SPLIT [Độ rủi ro: CAO]

**Đây là phase phức tạp nhất vì tách 1 file 454 lines thành 5 files**

### Step 3B.0: Backup instagram.service.ts
```
[ ] cp instagram.service.ts instagram.service.ts.backup
```

### Step 3B.1: Tạo ig.common.ts
**Rủi ro: Thấp** - Utility functions

```
[ ] Tạo file: services/platforms/instagram/ig.common.ts
[ ] Chuyển:
    - const delay = ...
    - const waitForContainer = ...
    - Import INSTAGRAM_PATTERNS từ constants
[ ] Export functions
[ ] KHÔNG xóa từ file gốc
```

### Step 3B.2: Tạo ig.media.ts
**Rủi ro: Thấp**

```
[ ] Tạo file: services/platforms/instagram/ig.media.ts
[ ] Chuyển: getInstagramMedia
[ ] Import ig.common.ts nếu cần
[ ] KHÔNG xóa từ file gốc
```

### Step 3B.3: Tạo ig.insights.ts
**Rủi ro: Thấp**

```
[ ] Tạo file: services/platforms/instagram/ig.insights.ts
[ ] Chuyển: 
    - getMediaInsights
    - getStoryWithInsights
[ ] KHÔNG xóa từ file gốc
```

### Step 3B.4: Tạo ig.stories.ts
**Rủi ro: Trung bình** - Có dependencies

```
[ ] Tạo file: services/platforms/instagram/ig.stories.ts
[ ] Chuyển:
    - publishInstagramStory
    - getInstagramStories
[ ] Import waitForContainer từ ig.common.ts
[ ] KHÔNG xóa từ file gốc
```

### Step 3B.5: Tạo ig.posts.ts
**Rủi ro: Trung bình** - File lớn nhất

```
[ ] Tạo file: services/platforms/instagram/ig.posts.ts
[ ] Chuyển:
    - fetchInstagramPosts
    - getInstagramPost
    - publishToInstagram
    - publishInstagramCarousel
    - publishInstagramPost
[ ] Import waitForContainer từ ig.common.ts
[ ] KHÔNG xóa từ file gốc
```

### Step 3B.6: Tạo index.ts exports
```
[ ] Tạo/update: services/platforms/instagram/index.ts
[ ] Import và re-export tất cả services mới
[ ] Export cả instagramService cũ (backward compatibility)
```

### Step 3B.7: Test tất cả IG services
**[Icon: Shield] CHECKPOINT QUAN TRỌNG**

```
[ ] npm run dev
[ ] Test publish post IG
[ ] Test publish story IG
[ ] Test get insights
[ ] git commit -m "feat: split instagram.service.ts into modules (parallel)"
```

### Step 3B.8: Update callers (TỪNG FILE MỘT) ✅ HOÀN THÀNH
**Rủi ro: Cao** - Nhiều files depend on instagram.service

```
[x] Tìm tất cả: grep -r "instagramService\." server/src/
[x] Liệt kê các files cần update
[x] Update TỪNG FILE MỘT, test sau mỗi file
[x] List files:
    - [x] postsAggregator.service.ts → instagramPostsService
    - [x] publisher.service.ts → instagramPostsService
    - [x] singlePostFetcher.ts → instagramPostsService
    - [x] accountHealth.service.ts → instagramMediaService
    - [x] scheduler.service.ts → instagramPostsService
    - [x] user.controller.ts → instagramMediaService
    - [x] stories.controller.ts → instagramStoriesService
    - [x] facebook.controller.ts → instagramMediaService + instagramPostsService
    - [x] calendar.controller.ts → instagramStoriesService
    - [x] posts.controller.ts → instagramPostsService (dynamic import)
[x] Server chạy thành công không lỗi
```

### Step 3B.9: Xóa code cũ từ instagram.service.ts ✅ HOÀN THÀNH
**Rủi ro: Cao** - Chỉ làm sau khi TẤT CẢ callers đã update

```
[x] Xóa tất cả functions đã chuyển
[x] Giữ lại file với comment: // This file is deprecated, use individual modules (User request: Deleted file completely)
[x] Hoặc xóa hoàn toàn file nếu tự tin
[x] npm run dev
[x] Test lại tất cả IG features
[ ] git commit -m "refactor: complete instagram service split"
```

---

## PHASE 4: META COMMON LAYER [Độ rủi ro: TRUNG BÌNH]

**Chỉ làm sau khi Phase 3A và 3B hoàn thành**

### Step 4.1: Tạo thư mục meta/common/ ✅ HOÀN THÀNH
```
[x] mkdir -p services/platforms/meta/common
```

### Step 4.2: Extract shared logic ✅ HOÀN THÀNH
```
[x] Tạo meta/common/meta.api.ts - Graph API caller
[x] Tạo meta/common/meta.error.ts - Error handling (từ facebook/common.ts)
[x] Export tất cả
```

### Step 4.3: Di chuyển facebook/ vào meta/ ✅ HOÀN THÀNH
```
[x] mv services/platforms/facebook services/platforms/meta/facebook
[x] Update tất cả imports (sẽ có compilation errors)
[x] Fix từng file (Imports, Routes, Helpers)
[x] Test (Server chạy thành công)
```

### Step 4.4: Di chuyển instagram/ vào meta/ ✅ HOÀN THÀNH
```
[x] mv services/platforms/instagram services/platforms/meta/instagram
[x] Update imports (Internal & External)
[x] Test (Server compile OK)
```

### Step 4.5: Final test ✅ HOÀN THÀNH
**[Icon: Shield] CHECKPOINT**

```
[x] npm run dev (Running)
[x] Test compile: Success
[x] Created meta/index.ts facade
[ ] git commit -m "refactor: organize FB and IG under meta/" (Pending User Action)
```

---

## TIMELINE ƯỚC TÍNH

| Phase | Công việc | Thời gian | Độ rủi ro |
|-------|-----------|-----------|-----------|
| 0 | Chuẩn bị, backup | 15 phút | Thấp |
| 3A | Facebook services | 2-3 giờ | Trung bình |
| 3B | Instagram split | 3-4 giờ | **Cao** |
| 4 | Meta common | 1-2 giờ | Trung bình |
| 5 | Handlers layer | 2-3 giờ | Trung bình |
| 6 | Controllers cleanup | 2-3 giờ | Trung bình |
| 1-2 | Types & Utils | 1-2 giờ | Thấp |

**Tổng: ~15-20 giờ làm việc, chia thành nhiều sessions**

---

## THỨ TỰ TRIỂN KHAI THỰ TẾ

```
Session 1 (2-3h): Phase 0 + Phase 3A.1-3A.5 (FB Insights)
Session 2 (2h):   Phase 3A.6-3A.11 (FB Stories + Reels cleanup)
Session 3 (3-4h): Phase 3B.1-3B.7 (IG Split - tạo files mới)
Session 4 (2-3h): Phase 3B.8-3B.9 (IG Split - update callers)
Session 5 (2h):   Phase 4 (Meta common layer)
Session 6 (3h):   Phase 5 (Handlers)
Session 7 (2h):   Phase 6 (Controllers cleanup)
Session 8 (2h):   Phase 1-2 (Types & Utils - optional, có thể làm riêng)
```

---

## ROLLBACK PLAN

Nếu gặp lỗi nghiêm trọng:

```bash
# Rollback về commit trước
git stash
git checkout main
git branch -D refactor/clean-architecture

# Hoặc rollback 1 commit
git reset --hard HEAD~1
```

---

## Chi Tiết Phase 1: Types Restructure

### 1.1 File: `types/common/api.types.ts`
```typescript
// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: PaginationMeta;
  message?: string;
}
```

### 1.2 File: `types/common/auth.types.ts`
```typescript
import { Request } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';

declare global {
  namespace Express {
    interface User extends DecodedIdToken {
      accessToken?: string;
    }
  }
}

export interface AuthenticatedRequest extends Request {
  user?: Express.User;
}
```

### 1.3 File: `types/entities/account.types.ts`
```typescript
export type PlatformProvider = 
  | 'facebook_page' 
  | 'instagram_business' 
  | 'google_business';

export interface SocialAccount {
  id?: string;
  userId: string;
  provider: PlatformProvider;
  providerId: string;
  name: string;
  accessToken: string;
  refreshToken?: string;
  avatar?: string;
  expiresAt?: Date;
  connectedInstagram?: {
    instagramId: string;
    username: string;
  };
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}
```

### 1.4 File: `types/entities/post.types.ts`
```typescript
export type PostStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED';
export type PlatformType = 'facebook' | 'instagram' | 'google';
export type MediaType = 'video' | 'image' | 'carousel' | 'text';

export interface Post {
  id?: string;
  userId: string;
  content: string;
  mediaUrl?: string;
  mediaUrls?: string[];
  link?: string;
  scheduledTime?: Date;
  status: PostStatus;
  platform: PlatformType;
  socialAccountIds?: string[];
  platformSpecific?: Record<string, any>;
  publishingResults?: any[];
  isReel?: boolean;
  reelTitle?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
```

### 1.5 File: `types/dtos/post.dto.ts`
```typescript
import { MediaType, PlatformType, PostStatus } from '../entities/post.types';

export interface PostEngagementDTO {
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
}

export interface PostAccountDTO {
  id: string;
  name: string;
  avatarUrl?: string;
  providerId?: string;
}

export interface PostDTO {
  id: string;
  userId: string;
  content: string;
  platform: PlatformType;
  accountId: string;
  accountName: string;
  account?: PostAccountDTO;
  status: PostStatus;
  visibility: string;
  mediaType: MediaType;
  mediaUrls?: string[];
  thumbnailUrl?: string;
  link?: string;
  isReel?: boolean;
  reelTitle?: string;
  scheduledTime?: Date;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  engagement?: PostEngagementDTO;
  socialAccountIds?: string[];
}
```

### 1.6 File: `types/platform/meta.types.ts`
```typescript
// Shared types between Facebook and Instagram (Meta platforms)

export interface MetaApiError {
  code: number;
  message: string;
  type: string;
  fbtrace_id?: string;
}

export interface MetaMediaItem {
  id: string;
  media_url?: string;
  thumbnail_url?: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  permalink?: string;
  caption?: string;
  timestamp?: string;
}

export interface MetaInsightsValue {
  value: number | Record<string, number>;
  end_time?: string;
}

export interface MetaInsightsItem {
  name: string;
  period?: string;
  values: MetaInsightsValue[];
  title?: string;
  description?: string;
}

// Token info
export interface MetaTokenInfo {
  accessToken: string;
  expiresAt?: Date;
  isValid: boolean;
}
```

---

## Chi Tiết Phase 3: Instagram Service Split

### Hiện tại: `instagram.service.ts` (14KB, ~450 lines)

**Sẽ tách thành:**

| File mới | Functions di chuyển |
|----------|---------------------|
| `ig.posts.ts` | `fetchInstagramPosts`, `getInstagramMedia`, `getInstagramPost`, `publishInstagramPost` |
| `ig.reels.ts` | Logic reels từ `publishInstagramPost` khi mediaType='REELS' |
| `ig.stories.ts` | `publishInstagramStory`, `getInstagramStories`, `getStoryWithInsights` |
| `ig.media.ts` | `waitForContainer`, media upload helpers |
| `ig.insights.ts` | `getMediaInsights` |
| `ig.common.ts` | Shared: `delay`, patterns, error handling |

---

## Chi Tiết Phase 5: Handlers

### File: `handlers/posts.handler.ts`
```typescript
import { metaService } from '../platforms/meta';
import { googleService } from '../platforms/google';
import { postMapper } from '../../mappers/post.mapper';
import { SocialAccount } from '../../types/entities/account.types';
import { PostDTO } from '../../types/dtos/post.dto';

export class PostsHandler {
  /**
   * Parse post ID để xác định platform
   * Format: fb_{pageId}_{postId}, ig_{mediaId}, google_{postId}
   */
  parsePostId(postId: string): { platform: string; realId: string } {
    if (postId.startsWith('fb_')) {
      return { platform: 'facebook', realId: postId.replace('fb_', '') };
    }
    if (postId.startsWith('ig_')) {
      return { platform: 'instagram', realId: postId.replace('ig_', '') };
    }
    if (postId.startsWith('google_')) {
      return { platform: 'google', realId: postId.replace('google_', '') };
    }
    throw new Error(`Unknown post ID format: ${postId}`);
  }

  /**
   * Get post từ bất kỳ platform nào
   */
  async getPost(postId: string, accounts: SocialAccount[]): Promise<PostDTO | null> {
    const { platform, realId } = this.parsePostId(postId);
    const account = this.findAccountForPlatform(platform, accounts);
    
    if (!account) return null;

    let rawPost;
    switch (platform) {
      case 'facebook':
        rawPost = await metaService.facebook.posts.getPost(realId, account.accessToken);
        break;
      case 'instagram':
        rawPost = await metaService.instagram.posts.getPost(realId, account.accessToken);
        break;
      case 'google':
        rawPost = await googleService.posts.getPost(realId, account.accessToken);
        break;
    }

    return rawPost ? postMapper.toDTO(rawPost, platform, account) : null;
  }

  /**
   * Get posts từ tất cả platforms của user
   */
  async getAggregatedPosts(accounts: SocialAccount[], options: any): Promise<PostDTO[]> {
    const results: PostDTO[] = [];

    for (const account of accounts) {
      const platform = this.getPlatformFromProvider(account.provider);
      let posts;

      switch (platform) {
        case 'facebook':
          posts = await metaService.facebook.posts.getPosts(account.providerId, account.accessToken);
          break;
        case 'instagram':
          posts = await metaService.instagram.posts.getPosts(account.providerId, account.accessToken);
          break;
        case 'google':
          posts = await googleService.posts.getPosts(account.providerId, account.accessToken);
          break;
      }

      if (posts) {
        results.push(...posts.map(p => postMapper.toDTO(p, platform, account)));
      }
    }

    return results;
  }

  private findAccountForPlatform(platform: string, accounts: SocialAccount[]) {
    const providerMap: Record<string, string> = {
      'facebook': 'facebook_page',
      'instagram': 'instagram_business',
      'google': 'google_business'
    };
    return accounts.find(a => a.provider === providerMap[platform]);
  }

  private getPlatformFromProvider(provider: string): string {
    if (provider.startsWith('facebook')) return 'facebook';
    if (provider.startsWith('instagram')) return 'instagram';
    if (provider.startsWith('google')) return 'google';
    return 'unknown';
  }
}

export const postsHandler = new PostsHandler();
```

---

## Checklist Triển Khai

### Phase 1: Types [Estimated: 2-3 hours]
- [ ] 1.1 Tạo `types/common/api.types.ts`
- [ ] 1.2 Tạo `types/common/auth.types.ts`
- [ ] 1.3 Tạo `types/entities/account.types.ts`
- [ ] 1.4 Tạo `types/entities/post.types.ts`
- [ ] 1.5 Tạo `types/entities/media.types.ts`
- [ ] 1.6 Tạo `types/dtos/post.dto.ts`
- [ ] 1.7 Tạo `types/dtos/account.dto.ts`
- [ ] 1.8 Tạo `types/dtos/insights.dto.ts`
- [ ] 1.9 Tạo `types/platform/meta.types.ts`
- [ ] 1.10 Tạo `types/platform/google.types.ts`
- [ ] 1.11 Update tất cả imports
- [ ] 1.12 Delete old files

### Phase 2: Utils [Estimated: 1 hour] ✅ HOÀN THÀNH
- [x] 2.1 Tạo `utils/date.utils.ts`
- [x] 2.2 Tạo `utils/media.utils.ts`
- [x] 2.3 Tạo `utils/url.utils.ts`
- [x] 2.4 Update imports (tạo utils/index.ts)

### Phase 3: Instagram Split [Estimated: 3-4 hours] ✅ HOÀN THÀNH
- [x] 3.1 Tạo `instagram/ig.common.ts`
- [x] 3.2 Tạo `instagram/ig.posts.ts`
- [x] 3.3 Tạo `instagram/ig.reels.ts`
- [x] 3.4 Tạo `instagram/ig.stories.ts`
- [x] 3.5 Tạo `instagram/ig.media.ts`
- [x] 3.6 Tạo `instagram/ig.insights.ts`
- [x] 3.7 Tạo `instagram/index.ts`
- [x] 3.8 Update imports
- [x] 3.9 Delete old instagram.service.ts

### Phase 4: Meta Common [Estimated: 2 hours] ✅ HOÀN THÀNH
- [x] 4.1 Tạo `meta/common/meta.base.ts`
- [x] 4.2 Tạo `meta/common/meta.api.ts`
- [x] 4.3 Move facebook/ và instagram/ vào meta/
- [x] 4.4 Update imports

### Phase 5: Handlers [Estimated: 3-4 hours] ✅ HOÀN THÀNH
- [x] 5.1 Tạo `handlers/posts.handler.ts` (Full orchestration với PostMapper)
- [x] 5.2 Tạo `handlers/stories.handler.ts` (Full orchestration với StoryDTO)
- [x] 5.3 Tạo `handlers/insights.handler.ts` (Full orchestration với InsightsDTO)
- [x] 5.4 Tạo `handlers/media.handler.ts` (Full orchestration với upload logic)
- [x] 5.5 Tạo `src/mappers/` (post.mapper.ts, instagram.mapper.ts, index.ts)
- [ ] 5.6 Update controllers (Pending - Phase 6)

### Phase 6: Controllers Cleanup [Estimated: 2 hours] ✅ HOÀN THÀNH
- [x] 6.1 Simplify stories.controller.ts (sử dụng storiesHandler)
- [x] 6.2 Simplify facebook.controller.ts (sử dụng metaService)
- [x] 6.3 Remove duplicate mappers folder (giữ services/mappers)
- [x] 6.4 Build & Test thành công

---

## Lợi Ích Sau Khi Hoàn Thành

### 1. Thêm Platform Mới Dễ Dàng
```
Để thêm TikTok:
1. Tạo types/platform/tiktok.types.ts
2. Tạo services/platforms/tiktok/ với cùng cấu trúc
3. Update handlers để route tới tiktok service
4. KHÔNG cần sửa controllers
```

### 2. Tìm Code Nhanh Hơn
```
Cần sửa Instagram Reels?
→ services/platforms/meta/instagram/ig.reels.ts

Cần thêm DTO mới cho Post?
→ types/dtos/post.dto.ts
```

### 3. Test Dễ Hơn
```
Mock một platform service
→ Chỉ cần mock interface IPlatformPostsService
→ Test handler independently
```

### 4. Giảm File Size
```
Trước: instagram.service.ts = 14KB (450+ lines)
Sau: 6 files x ~2KB mỗi file = Dễ đọc, dễ review
```

---

*Kế hoạch được tạo: 2025-12-09*
*Ưu tiên: Phase 1 → Phase 3 → Phase 5 (core changes)*
