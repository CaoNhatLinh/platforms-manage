# COMPREHENSIVE FEATURE DOCUMENTATION - SOCIAL MEDIA MANAGEMENT SYSTEM V2

**Last Updated:** January 14, 2026
**Version:** 2.0
**Architecture:** Clean Architecture (Domain-Driven Design)

---

## TABLE OF CONTENTS

1. [System Architecture Overview](#i-system-architecture-overview)
2. [Core Features by Flow](#ii-core-features-by-flow)
3. [Platform-Specific Capabilities](#iii-platform-specific-capabilities)
4. [ID Structure &amp; Conventions](#iv-id-structure--conventions)
5. [Error Handling &amp; Recovery](#v-error-handling--recovery)
6. [Database &amp; Persistence](#vi-database--persistence)

---

## I. SYSTEM ARCHITECTURE OVERVIEW

### Architecture Layers

```
┌─────────────────────────────────────────────────────────┐
│                    CONTROLLERS                          │
│  (HTTP Request Handlers - Express Routes)               │
└─────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│                  APPLICATION LAYER                      │
│  (Use Cases - Business Logic Orchestration)             │
│  - CreatePostUseCase                                    │
│  - BulkCreateUseCase                                    │
│  - GetPostsUseCase                                      │
│  - DeletePostUseCase                                    │
│  - InsightsUseCase                                      │
│  - AccountsUseCase                                      │
└─────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│                    DOMAIN LAYER                         │
│  (Entities, Value Objects, Domain Services)             │
│  - Post, SocialAccount, Media                           │
│  - Platform, PostContent, ScheduledTime                 │
│  - PlatformCapabilitiesFactory                          │
└─────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│               INFRASTRUCTURE LAYER                      │
│  (External Services, Repositories, Adapters)            │
│  - FacebookAdapter, InstagramAdapter                    │
│  - FirestorePostRepository                              │
│  - CloudStorageService                                  │
└─────────────────────────────────────────────────────────┘
```

### Supported Platforms

| Platform                  | Post ID Prefix | Native Scheduling                 | Stories | Max Content  | Max Media |
| ------------------------- | -------------- | --------------------------------- | ------- | ------------ | --------- |
| **Facebook**        | `fb_`        | Configurable (currently disabled) | ✅ Yes  | 63,206 chars | 10        |
| **Instagram**       | `ig_`        | ❌ No (cron only)                 | ✅ Yes  | 2,200 chars  | 10        |
| **TikTok**          | `tiktok_`    | ❌ No (cron only)                 | ❌ No   | 2,200 chars  | 1 video   |
| **Google Business** | `google_`    | ❌ No (cron only)                 | ❌ No   | 1,500 chars  | 10        |
| **Local Scheduled** | `post_`      | N/A (server-side)                 | N/A     | Varies       | Varies    |

### Key Technologies

- **Backend:** Node.js + TypeScript + Express
- **Database:** Firestore (Google Cloud)
- **Cache:** Redis (for task tracking)
- **Storage:** Cloud Storage (for media)
- **Authentication:** Firebase Auth + OAuth 2.0
- **APIs:** Facebook Graph API v24.0, Instagram Graph API, TikTok API, Google Business Profile API

---

## II. CORE FEATURES BY FLOW

### 1. AUTHENTICATION & ACCOUNT MANAGEMENT

#### 1.1 OAuth Flow

**Endpoints:**

- `POST /api/v2/auth/oauth/facebook` - Facebook OAuth
- `POST /api/v2/auth/oauth/instagram` - Instagram OAuth
- `POST /api/v2/auth/oauth/tiktok` - TikTok OAuth
- `POST /api/v2/auth/oauth/google` - Google Business OAuth

**Flow:**

```
User clicks "Connect Account" 
  → Frontend redirects to platform OAuth URL
  → User authorizes app
  → Platform redirects back with authorization code
  → Backend exchanges code for access token
  → Token stored in Firestore with account metadata
  → Account linked to user profile
```

**Use Case:** `AuthUseCase.handleOAuthCallback()`

**Features:**

- ✅ Access token encryption
- ✅ Refresh token storage
- ✅ Token expiration tracking
- ✅ Multi-account support (same platform)
- ✅ Account metadata (providerId, username, avatar)

#### 1.2 Token Refresh

**Endpoint:** `POST /api/v2/accounts/:accountId/refresh`

**Use Case:** `AccountsUseCase.refreshToken()`

**Flow:**

```
Token expires during API call
  → DomainError thrown (TOKEN_EXPIRED)
  → Automatic refresh attempt
  → New access token obtained
  → Original request retried
  → Success or error response
```

**Platform-Specific:**

- **Facebook/Instagram:** Long-lived tokens (60 days), can be refreshed
- **TikTok:** Short-lived tokens, requires special handling for avatar URL refresh
- **Google:** OAuth 2.0 refresh token flow

#### 1.3 Account Management

**Endpoints:**

- `GET /api/v2/accounts` - List all connected accounts
- `GET /api/v2/accounts/:id` - Get account details
- `GET /api/v2/accounts/:id/profile` - Get platform profile (name, avatar, followers)
- `DELETE /api/v2/accounts/:id` - Disconnect account

**Use Cases:**

- `AccountsUseCase.getAccounts()`
- `GetAccountProfileUseCase.execute()`

---

### 2. POST CREATION & PUBLISHING

#### 2.1 Single Post Creation (Immediate Publish)

**Endpoint:** `POST /api/v2/posts`

**Request Body:**

```json
{
  "content": "My awesome post!",
  "mediaUrls": ["https://storage.com/image1.jpg"],
  "accountIds": ["account123", "account456"],
  "scheduledAt": null
}
```

**Use Case:** `CreatePostUseCase.createPost()`

**Flow:**

```
1. Validate Request
   - Content length per platform
   - Media type compatibility
   - Account ownership
   - Media count limits

2. For Each Account:
   - Get platform adapter (FacebookAdapter, InstagramAdapter, etc.)
   - Validate content against platform rules
   - Determine post strategy (PostStrategy, ReelStrategy, CarouselStrategy)
   - Publish to platform API
   - Store platformPostId

3. Save to Firestore
   - Post entity with status=PUBLISHED
   - Link to platformIds Map<accountId, platformPostId>
   - Store engagement metadata

4. Return Results
   - Success/failure per account
   - Platform post IDs
   - Error messages (if any)
```

**Content Validation:**

- Max length check (PlatformCapabilities.getMaxContentLength())
- Media type validation (images, videos, carousel)
- Media count validation (max 10 for FB/IG, 1 for TikTok)
- Cannot mix video and images (TikTok)

#### 2.2 Multi-Platform Publishing Strategies

**Strategy Pattern Implementation:**

| Strategy             | Use Case              | Platforms      | Media Requirements |
| -------------------- | --------------------- | -------------- | ------------------ |
| `PostStrategy`     | Text + images/videos  | FB, IG, Google | 0-10 items         |
| `ReelStrategy`     | Short-form video      | FB, IG, TikTok | 1 video            |
| `CarouselStrategy` | Multiple images       | FB, IG         | 2-10 images        |
| `StoryStrategy`    | 24h ephemeral content | FB, IG         | 1 image/video      |

**Selection Logic:**

```typescript
if (media.length === 1 && media[0].isVideo() && duration < 90s) {
  return ReelStrategy; // Short video
} else if (media.length >= 2 && allImages) {
  return CarouselStrategy; // Multiple images
} else {
  return PostStrategy; // Default
}
```

#### 2.3 Scheduled Post Creation

**Request Body:**

```json
{
  "content": "Future post",
  "mediaUrls": ["https://storage.com/image.jpg"],
  "accountIds": ["fbAccount1", "igAccount2"],
  "scheduledAt": "2026-01-20T10:00:00Z"
}
```

**Hybrid Scheduling Flow:**

```
┌─────────────────────────────────────────────────────────┐
│           SCHEDULED POST CREATION REQUEST               │
└─────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│     Check PlatformCapabilities.supportsNativeScheduling │
│            for each target account                      │
└─────────────────────────────────────────────────────────┘
                         ↓
              ┌──────────┴──────────┐
              ↓                     ↓
┌──────────────────────┐  ┌──────────────────────┐
│ NATIVE SCHEDULING    │  │ SERVER-SIDE CRON     │
│ (supportsNative=true)│  │ (supportsNative=false│
└──────────────────────┘  └──────────────────────┘
         ↓                           ↓
┌──────────────────────┐  ┌──────────────────────┐
│ Call Platform API    │  │ Save to Firestore    │
│ with scheduledTime   │  │ status=SCHEDULED     │
│                      │  │                      │
│ POST /page/feed      │  │ CronScheduler picks  │
│   ?scheduled_publish │  │ up and publishes     │
│   _time=1234567890   │  │ at scheduled time    │
└──────────────────────┘  └──────────────────────┘
         ↓                           ↓
┌──────────────────────┐  ┌──────────────────────┐
│ Return ID: fb_123_456│  │ Return ID: post_789  │
│ (native platform ID) │  │ (local DB ID)        │
└──────────────────────┘  └──────────────────────┘
```

**Use Case:** `CreatePostUseCase.createPost()` (lines 80-217)

**Key Code:**

```typescript
if (scheduledTime) {
  // Split accounts by capability
  const nativeSchedulingAccounts = accounts.filter(acc => 
    PlatformCapabilitiesFactory.supportsNativeScheduling(acc.provider)
  );
  const serverSchedulingAccounts = accounts.filter(acc => 
    !PlatformCapabilitiesFactory.supportsNativeScheduling(acc.provider)
  );

  // 1. NATIVE: Call platform API with scheduledTime
  for (const account of nativeSchedulingAccounts) {
    const result = await contentPublishingService.publish(account, content, media, {
      scheduledTime: scheduledTime.value // Pass to platform
    });
    nativeResults.push({
      platformPostId: result.id // e.g. fb_123_456
    });
  }

  // 2. SERVER: Save to DB for cron
  if (serverSchedulingAccounts.length > 0) {
    const postId = this.generateId(); // e.g. post_1234567_abc
    const post = Post.create({
      id: { value: postId },
      scheduledTime,
      status: PostStatus.SCHEDULED
    });
    await postRepository.save(post);
    serverResults.push({
      platformPostId: postId // Return local ID
    });
  }
}
```

**Benefits of Hybrid Approach:**

- ✅ No duplicate posts (each account scheduled once, either native OR cron)
- ✅ Leverages native platform features when available
- ✅ Fallback to cron for platforms without native support
- ✅ Clean separation of concerns
- ✅ Easy to enable/disable per platform

---

### 3. BULK POST CREATION

#### 3.1 Excel/CSV Upload Flow

**Endpoint:** `POST /api/v2/bulk/upload`

**Request:** Multipart form with Excel file

**Use Case:** `BulkCreateUseCase.processUpload()`

**Complete Flow:**

```
1. File Upload & Validation
   - Accept .xlsx, .xls, .csv
   - Max file size: 10MB
   - Parse with xlsx library
   
2. Data Extraction
   - Read rows (skip header)
   - Map columns: content, mediaUrls, platforms, scheduledAt
   - Validate row format
   
3. Task Creation
   - Generate unique taskId
   - Save to Redis cache (task_realtime:{taskId})
   - Initial status: PENDING
   
4. Background Processing
   - For each row:
     a. Validate content per platform
     b. Download/validate media
     c. Create post entity
     d. Publish or schedule
     e. Update task progress
   
5. Task Tracking
   - WebSocket updates (optional)
   - Progress: {current}/{total}
   - Errors collection
   - Final status: COMPLETED or FAILED
```

**Excel Format:**

```
| Content         | Media URLs                      | Platforms        | Scheduled At        |
|-----------------|---------------------------------|------------------|---------------------|
| Post content 1  | https://url1.jpg,https://url2  | facebook,instagram| 2026-01-20 10:00   |
| Post content 2  | https://url3.mp4                | tiktok           | 2026-01-21 14:30   |
```

#### 3.2 Progress Monitoring

**Endpoint:** `GET /api/v2/bulk/tasks/:taskId/status`

**Response:**

```json
{
  "taskId": "task_abc123",
  "status": "PROCESSING",
  "progress": {
    "current": 15,
    "total": 50,
    "percentage": 30
  },
  "results": {
    "successful": 12,
    "failed": 3,
    "pending": 35
  },
  "errors": [
    {
      "row": 3,
      "message": "Content exceeds limit for Instagram"
    },
    {
      "row": 7,
      "message": "Invalid media URL"
    }
  ],
  "startedAt": "2026-01-14T10:00:00Z",
  "estimatedCompletion": "2026-01-14T10:15:00Z"
}
```

**Repository:** `HybridTaskRepository` (Redis cache + Firestore fallback)

#### 3.3 Error Handling

**Validation Errors:**

- Content length exceeds platform limit → Skip row + log error
- Invalid media URL → Skip row + log error
- Missing required fields → Skip row + log error
- Account not found → Skip row + log error

**Publishing Errors:**

- Token expired → Refresh token + retry
- Rate limit → Exponential backoff + retry
- Platform API error → Log + mark as failed
- Network timeout → Retry up to 3 times

**Partial Success:**

- Some posts succeed, some fail
- Task status = COMPLETED_WITH_ERRORS
- Download error report

---

### 4. POST RETRIEVAL & PAGINATION

#### 4.1 Cursor-Based Pagination (Facebook, Instagram)

**Endpoint:** `GET /api/v2/posts?page=1&limit=10&cursor=abc123`

**Use Case:** `GetPostsUseCase.execute()`

**Flow:**

```
1. Determine Data Sources
   - Local DB: Scheduled, Draft, Failed posts
   - Platform API: Published, Scheduled (native) posts
   
2. Fetch Local Posts (if page=1 and no cursor)
   - Query Firestore by userId
   - Filter by status, accountId, dateRange
   
3. Fetch Platform Posts
   - For each connected account:
     a. Get adapter (Facebook, Instagram, etc.)
     b. Call adapter.getPosts(providerId, token, { cursor, limit })
     c. Extract posts + nextCursor from response
   
4. Deduplication (if page=1 only)
   - Skip if cursor exists (preserve API pagination)
   - Build localPlatformIds Set from local posts
   - Filter platform posts:
     * Remove if platformId exists in local DB
     * Remove if scheduledTime matches within 2 minutes (fuzzy match)
   
5. Merge & Sort
   - Combine local + platform posts
   - Sort by createdAt DESC
   - Slice for pagination (if not using cursor)
   
6. Return Response
   - data: Post[]
   - meta: { total, page, limit, nextCursor }
```

**Cursor Handling:**

```typescript
// FacebookAdapter extracts cursor
const response = await facebookAPI.get(pageId/posts);
const nextCursor = response.paging?.next || response.paging?.cursors?.after;

// Backend returns cursor
return {
  posts: [...],
  nextCursor: nextCursor // Full URL or token
};

// Client sends cursor for next page
fetch('/api/posts?cursor=FULL_URL_OR_TOKEN&page=2')
```

**Why Cursor-Based?**

- ✅ Prevents duplicate items during real-time updates
- ✅ Preserves API pagination order
- ✅ Handles offset drift (new posts added between requests)
- ✅ Better performance for large datasets

#### 4.2 Filter Options

**Query Parameters:**

```
GET /api/v2/posts?accountId=acc123&status=scheduled&startDate=2026-01-01&endDate=2026-01-31&page=1&limit=20
```

| Parameter     | Type     | Description                | Example                                             |
| ------------- | -------- | -------------------------- | --------------------------------------------------- |
| `accountId` | string   | Filter by specific account | `acc123`                                          |
| `status`    | enum     | Filter by status           | `published`, `scheduled`, `draft`, `failed` |
| `startDate` | ISO date | Filter posts after date    | `2026-01-01T00:00:00Z`                            |
| `endDate`   | ISO date | Filter posts before date   | `2026-01-31T23:59:59Z`                            |
| `page`      | number   | Page number (1-based)      | `1`                                               |
| `limit`     | number   | Items per page             | `20`                                              |
| `cursor`    | string   | Cursor for next page       | `fb_cursor_token`                                 |

#### 4.3 Mixed Source Response

**Example Response:**

```json
{
  "data": [
    {
      "id": "fb_123_456",
      "content": "Published post from Facebook API",
      "status": "published",
      "platform": "facebook",
      "accountId": "fbAccount1",
      "publishedAt": "2026-01-14T09:00:00Z",
      "engagement": { "likes": 42, "comments": 5, "shares": 3 },
      "source": "platform_api"
    },
    {
      "id": "post_1234567_abc",
      "content": "Scheduled post from local DB",
      "status": "scheduled",
      "platform": "instagram",
      "accountId": "igAccount2",
      "scheduledTime": "2026-01-20T10:00:00Z",
      "source": "firestore_db"
    }
  ],
  "meta": {
    "total": 150,
    "page": 1,
    "limit": 10,
    "totalPages": 15,
    "nextCursor": "fb_cursor_abc123"
  }
}
```

---

### 5. POST DELETION (SMART DETECTION)

#### 5.1 ID-Based Routing

**Endpoint:** `DELETE /api/v2/posts/scheduled/:id`

**Use Case:** `DeletePostUseCase.deleteLocalPost()`

**Smart Detection Algorithm:**

```typescript
/**
 * ID Format Detection:
 * - Native Platform Posts: fb_xxx, ig_xxx, tiktok_xxx, google_xxx
 * - Local Scheduled Posts: post_xxx
 */

if (postId.startsWith('fb_')) {
  → deleteNativeScheduledPost(userId, postId, 'fb_', 'facebook');
} else if (postId.startsWith('ig_')) {
  → deleteNativeScheduledPost(userId, postId, 'ig_', 'instagram');
} else if (postId.startsWith('tiktok_')) {
  → deleteNativeScheduledPost(userId, postId, 'tiktok_', 'tiktok');
} else if (postId.startsWith('google_')) {
  → deleteNativeScheduledPost(userId, postId, 'google_', 'google');
} else if (postId.startsWith('post_')) {
  → deleteLocalScheduledPost(userId, postId);
} else {
  → throw new Error('Unknown post ID format');
}
```

#### 5.2 Native Post Deletion

**Flow:**

```
1. Extract Platform & Post ID
   - postId: fb_123_456
   - platform: facebook
   - realId: 123_456
   
2. Find User Account
   - For Facebook: Extract pageId from realId (123_456 → pageId=123)
   - Find account where providerId = pageId
   
3. Delete from Platform API
   - Get adapter (FacebookAdapter)
   - Call adapter.deletePost(realId, accessToken)
   - DELETE https://graph.facebook.com/123_456
   
4. Log Success
   - source: platform_api
   - nativePostId: 123_456
```

**Key Code:**

```typescript
private async deleteNativeScheduledPost(
  userId: string,
  postId: string,
  prefix: string,
  platformName: string
): Promise<void> {
  const realId = postId.replace(prefix, ''); // fb_123_456 → 123_456
  const accounts = await this.accountRepository.findByUserId(userId);

  // For Facebook: Extract pageId from composite ID
  if (platformName === 'facebook' && realId.includes('_')) {
    const [pageId] = realId.split('_'); // 123_456 → pageId=123
    const account = accounts.find(acc => acc.providerId === pageId);
  
    if (account) {
      const platform = Platform.fromString('facebook');
      const adapter = this.adapterFactory.getAdapter(platform);
      await adapter.deletePost(realId, account.accessToken);
      // Success!
    }
  }
  
  // For other platforms: Match by provider
  const account = accounts.find(acc => 
    toPlatformName(acc.provider) === platformName
  );
  
  if (account) {
    const adapter = this.adapterFactory.getAdapter(platform);
    await adapter.deletePost(realId, account.accessToken);
  }
}
```

#### 5.3 Local Post Deletion (with Orphan Cleanup)

**Flow:**

```
1. Find Post in Firestore
   - Query by postId: post_1234567_abc
   - Verify userId ownership
   
2. Check for Linked Platform Posts
   - If post.platformIds Map exists:
     * For each (accountId, platformPostId):
       - Find account
       - Call adapter.deletePost(platformPostId, token)
       - Log success/failure (orphan cleanup)
     
3. Delete from Firestore
   - await postRepository.delete(post.id)
   
4. Log Success
   - source: firestore_db
   - orphans cleaned: count
```

**Key Code:**

```typescript
private async deleteLocalScheduledPost(
  userId: string,
  postId: string
): Promise<void> {
  const post = await this.postRepository.findById({ value: postId });
  
  if (!post) throw new Error('Post not found');
  if (post.userId.value !== userId) throw new Error('Access denied');
  
  // Cleanup linked native posts (orphan scenario)
  if (post.status === PostStatus.SCHEDULED && post.platformIds) {
    for (const [platformKey, platformPostId] of post.platformIds) {
      try {
        const account = accounts.find(acc => acc.id === platformKey);
        if (account) {
          const adapter = this.adapterFactory.getAdapter(platform);
          await adapter.deletePost(platformPostId, account.accessToken);
          // Orphan cleaned up ✅
        }
      } catch (error) {
        // Continue even if external fails
        logger.warn('Failed to delete linked post', { error });
      }
    }
  }
  
  // Delete local record
  await this.postRepository.delete(post.id);
}
```

#### 5.4 Mixed UI Scenario

**User sees both types in the same list:**

```
Scheduled Posts:
┌────────────────────────────────────────────────────┐
│ fb_123_456                                         │
│ "My Facebook post"                                 │
│ Scheduled: Jan 20, 10:00 AM                        │
│ [Delete] ← Calls DELETE /posts/scheduled/fb_123_456
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ post_1234567_abc                                   │
│ "My Instagram post"                                │
│ Scheduled: Jan 21, 2:00 PM                         │
│ [Delete] ← Calls DELETE /posts/scheduled/post_1234567_abc
└────────────────────────────────────────────────────┘
```

**Backend automatically detects and routes correctly!**

---

### 6. INSIGHTS & ANALYTICS

#### 6.1 Post Insights

**Endpoint:** `GET /api/v2/posts/:postId/insights`

**Use Case:** `PostInsightsUseCase.execute()`

**Metrics:**

```json
{
  "postId": "fb_123_456",
  "platform": "facebook",
  "insights": {
    "impressions": 5420,
    "reach": 3210,
    "engagement": {
      "likes": 342,
      "comments": 45,
      "shares": 23,
      "clicks": 156
    },
    "video": {
      "views": 1230,
      "avgWatchTime": 15.5,
      "completionRate": 0.65
    }
  },
  "period": {
    "start": "2026-01-14T00:00:00Z",
    "end": "2026-01-14T23:59:59Z"
  }
}
```

**Platform-Specific Metrics:**

- **Facebook:** `post_impressions_unique`, `post_engaged_users`, `post_clicks`, `post_media_view`
- **Instagram:** `impressions`, `reach`, `saved`, `profile_visits`
- **TikTok:** `views`, `likes`, `comments`, `shares`, `avg_time_watched`

#### 6.2 Page/Profile Insights

**Endpoint:** `GET /api/v2/insights/page/:accountId`

**Use Case:** `PageInsightsUseCase.execute()`

**Metrics:**

```json
{
  "accountId": "fbAccount123",
  "platform": "facebook",
  "insights": {
    "followers": 12543,
    "followersGrowth": 234,
    "pageViews": 8921,
    "pageEngagement": 1543,
    "demographics": {
      "age": {
        "18-24": 0.23,
        "25-34": 0.45,
        "35-44": 0.21,
        "45+": 0.11
      },
      "gender": {
        "male": 0.52,
        "female": 0.48
      },
      "topLocations": [
        { "country": "US", "percentage": 0.45 },
        { "country": "UK", "percentage": 0.23 }
      ]
    }
  },
  "period": {
    "start": "2026-01-07T00:00:00Z",
    "end": "2026-01-14T23:59:59Z"
  }
}
```

#### 6.3 Content Performance Analytics

**Endpoint:** `GET /api/v2/insights/content`

**Use Case:** `ContentInsightsUseCase.execute()`

**Analysis:**

```json
{
  "period": { "start": "2026-01-01", "end": "2026-01-31" },
  "summary": {
    "totalPosts": 87,
    "totalEngagement": 15432,
    "avgEngagementRate": 0.045,
    "topPerformingPost": {
      "id": "fb_123_456",
      "content": "...",
      "engagementRate": 0.092
    }
  },
  "byPlatform": {
    "facebook": { "posts": 45, "avgEngagement": 234 },
    "instagram": { "posts": 30, "avgEngagement": 189 },
    "tiktok": { "posts": 12, "avgEngagement": 567 }
  },
  "byContentType": {
    "image": { "posts": 52, "avgEngagement": 198 },
    "video": { "posts": 23, "avgEngagement": 432 },
    "carousel": { "posts": 12, "avgEngagement": 256 }
  },
  "recommendations": [
    "Video content performs 2.2x better than images",
    "Best posting time: Tuesday 10-11 AM",
    "Carousel posts have 30% higher engagement on Instagram"
  ]
}
```

---

### 7. STORIES MANAGEMENT

#### 7.1 Story Creation

**Endpoint:** `POST /api/v2/stories`

**Request:**

```json
{
  "mediaUrl": "https://storage.com/story.jpg",
  "accountIds": ["fbAccount1", "igAccount2"],
  "duration": 24
}
```

**Use Case:** `StoriesUseCase.createStory()`

**Flow:**

```
1. Validate Media
   - Must be 1 image or 1 video
   - Image: 1080x1920 (9:16 aspect ratio)
   - Video: < 15 seconds
   
2. Publish to Platforms
   - Facebook: POST /{pageId}/photos?published=false&temporary=true
   - Instagram: POST /{userId}/media?media_type=STORIES
   
3. Story ID Format
   - Facebook: fb_story_123456
   - Instagram: ig_story_789012
   
4. Auto-Expire
   - Stories deleted after 24 hours
   - No storage in local DB (ephemeral)
```

**Platform Support:**

- ✅ Facebook Pages
- ✅ Instagram Business
- ❌ TikTok (no stories API)
- ❌ Google Business (no stories)

#### 7.2 Story Insights

**Endpoint:** `GET /api/v2/stories/:storyId/insights`

**Metrics:**

```json
{
  "storyId": "ig_story_123",
  "platform": "instagram",
  "insights": {
    "impressions": 3421,
    "reach": 2987,
    "replies": 12,
    "exits": 234,
    "tapsForward": 1543,
    "tapsBack": 98,
    "externalLink": {
      "clicks": 45,
      "ctr": 0.013
    }
  },
  "expiresAt": "2026-01-15T10:00:00Z"
}
```

---

### 8. MEDIA MANAGEMENT

#### 8.1 Media Upload

**Endpoint:** `POST /api/v2/media/upload`

**Request:** Multipart form with file

**Use Case:** `MediaUseCase.uploadMedia()`

**Flow:**

```
1. Validate File
   - Image: .jpg, .png, .gif, .webp
   - Video: .mp4, .mov, .avi
   - Max size: 100MB
   
2. Upload to Cloud Storage
   - Google Cloud Storage bucket
   - Path: users/{userId}/media/{timestamp}_{filename}
   - Generate signed URL (expires in 7 days)
   
3. Return Media URL
   - Permanent storage URL
   - Thumbnail URL (for images)
   - Metadata (width, height, duration)
```

**Response:**

```json
{
  "url": "https://storage.googleapis.com/bucket/users/user123/media/1234567890_image.jpg",
  "thumbnailUrl": "https://storage.googleapis.com/bucket/users/user123/media/thumb_1234567890_image.jpg",
  "type": "image",
  "metadata": {
    "width": 1920,
    "height": 1080,
    "size": 2456789,
    "format": "jpeg"
  }
}
```

#### 8.2 Media Validation

**Per Platform:**

```typescript
class FacebookAdapter {
  validateContent(content, media) {
    if (media.length > 10) return { isValid: false, reason: 'Max 10 media' };
    if (media.some(m => m.size > 100MB)) return { isValid: false, reason: 'Max 100MB per file' };
    return { isValid: true };
  }
}

class TikTokAdapter {
  validateContent(content, media) {
    if (media.length !== 1) return { isValid: false, reason: 'Requires exactly 1 video' };
    if (!media[0].isVideo()) return { isValid: false, reason: 'Must be video' };
    if (media[0].duration > 180) return { isValid: false, reason: 'Max 3 minutes' };
    return { isValid: true };
  }
}
```

---

### 9. AI-POWERED FEATURES

#### 9.1 Content Generation

**Endpoint:** `POST /api/v2/ai/generate-content`

**Request:**

```json
{
  "topic": "New product launch",
  "platform": "instagram",
  "tone": "professional",
  "length": "medium",
  "includeHashtags": true
}
```

**Use Case:** `AIUseCase.generateContent()`

**Response:**

```json
{
  "content": "Introducing our latest innovation! 🚀\n\nWe're thrilled to unveil [Product Name], designed to revolutionize your workflow...\n\n#ProductLaunch #Innovation #TechNews",
  "hashtags": ["#ProductLaunch", "#Innovation", "#TechNews"],
  "suggestions": [
    "Consider adding a call-to-action link",
    "Best time to post: Tuesday 10 AM",
    "Include customer testimonial for trust"
  ]
}
```

#### 9.2 Platform-Specific Optimization

**AI Rules from PlatformCapabilities:**

```typescript
class FacebookCapabilities {
  getAIPlatformRules() {
    return `
      - Start with attention-grabbing hook
      - Use bolding for key announcements
      - Focus on storytelling and community engagement
      - Ask engaging questions
      - Keep formatting conversational
    `;
  }
}

class InstagramCapabilities {
  getAIPlatformRules() {
    return `
      - FIRST LINE is CRUCIAL (shows before "more")
      - Use visual and aesthetic language
      - Strategic line breaks for readability
      - Bullet points (•) better than paragraphs
    `;
  }
}
```

**AI applies rules automatically based on target platform!**

---

### 10. CALENDAR & EVENT MANAGEMENT

#### 10.1 Calendar View

**Endpoint:** `GET /api/v2/calendar/events?startDate=2026-01-01&endDate=2026-01-31`

**Use Case:** `GetCalendarEventsUseCase.execute()`

**Response:**

```json
{
  "events": [
    {
      "id": "post_123_abc",
      "type": "scheduled_post",
      "title": "Product announcement",
      "description": "Launching new feature...",
      "startTime": "2026-01-20T10:00:00Z",
      "platforms": ["facebook", "instagram"],
      "status": "scheduled"
    },
    {
      "id": "fb_456_def",
      "type": "published_post",
      "title": "Weekly update",
      "description": "This week's highlights...",
      "startTime": "2026-01-14T14:30:00Z",
      "platforms": ["facebook"],
      "status": "published",
      "engagement": { "likes": 234, "comments": 12 }
    }
  ],
  "summary": {
    "totalEvents": 45,
    "scheduled": 12,
    "published": 33,
    "byPlatform": {
      "facebook": 20,
      "instagram": 15,
      "tiktok": 10
    }
  }
}
```

---

## III. PLATFORM-SPECIFIC CAPABILITIES

### Capability Matrix

| Feature                      | Facebook                             | Instagram   | TikTok               | Google Business |
| ---------------------------- | ------------------------------------ | ----------- | -------------------- | --------------- |
| **Native Scheduling**  | ✅ Configurable (currently disabled) | ❌ No       | ❌ No                | ❌ No           |
| **Stories**            | ✅ Yes                               | ✅ Yes      | ❌ No                | ❌ No           |
| **Reels**              | ✅ Yes                               | ✅ Yes      | ✅ Yes (main format) | ❌ No           |
| **Carousel**           | ✅ Up to 10                          | ✅ Up to 10 | ❌ No                | ❌ No           |
| **Max Content Length** | 63,206 chars                         | 2,200 chars | 2,200 chars          | 1,500 chars     |
| **Max Schedule Days**  | 30 days                              | 75 days     | N/A                  | 365 days        |
| **Max Media Count**    | 10                                   | 10          | 1 (video)            | 10              |
| **Insights API**       | ✅ Advanced                          | ✅ Advanced | ✅ Basic             | ✅ Basic        |

### Platform-Specific Constraints

#### Facebook

- **Post ID Format:** `{pageId}_{postId}` → Prefixed as `fb_{pageId}_{postId}`
- **Scheduled Posts API:** `/{pageId}/scheduled_posts`
- **Story Expiration:** 24 hours
- **Video Upload:** Direct upload or URL (max 4GB)
- **Carousel:** 2-10 items, all must be same type (images or videos)

#### Instagram

- **Post ID Format:** `{mediaId}` → Prefixed as `ig_{mediaId}`
- **Container-Based Publishing:** Create container → Publish container
- **Stories:** Published via `media_type=STORIES` parameter
- **Reels:** Published via `media_type=REELS` parameter
- **Caption Limit:** 2,200 characters (truncated in feed UI)

#### TikTok

- **Post ID Format:** `{videoId}` → Prefixed as `tiktok_{videoId}`
- **Video Only:** No images, no carousel
- **Photo Mode:** 2+ images (carousel-like)
- **Duration:** Max 10 minutes (60s recommended)
- **Token Refresh:** Requires avatar URL update

#### Google Business Profile

- **Post Types:** Update, Event, Offer
- **Image Requirement:** At least 1 image recommended
- **Call-to-Action:** BOOK, ORDER, SHOP, LEARN_MORE, SIGN_UP
- **Expiration:** Posts expire after 7 days (can extend to 1 year for events)

---

## IV. ID STRUCTURE & CONVENTIONS

### ID Format Reference

| ID Prefix   | Type                 | Example                                              | Source        | Deletion Method                              |
| ----------- | -------------------- | ---------------------------------------------------- | ------------- | -------------------------------------------- |
| `post_`   | Local scheduled post | `post_V1StGXR8_Z5jdHi6B-myT`                       | Firestore DB  | Delete from DB + cleanup linked native posts |
| `grp_`    | Schedule Group       | `grp_V1StGXR8_Z5jdHi6B-myT`                       | Firestore DB  | Delete from DB + delete all linked posts     |
| `fb_`     | Facebook post/story  | `fb_123456_789012`                                 | Facebook API  | Delete from Facebook API                     |
| `ig_`     | Instagram post/story | `ig_17890123456_ABC`                               | Instagram API | Delete from Instagram API                    |
| `tiktok_` | TikTok video         | `tiktok_7123456789012345678`                       | TikTok API    | Delete from TikTok API                       |
| `google_` | Google Business post | `google_accounts/123/locations/456/localPosts/789` | Google API    | Delete from Google API                       |

### ID Generation

**Local Posts (Firestore):**

```typescript
private generateId(): string {
  return `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
// Example: post_1705234567_a3f9c2
```

**Platform Posts:**

```typescript
// Facebook
id: `${FB_CONSTANTS.PREFIX}${fbPost.id}` 
// → fb_123456_789012

// Instagram  
id: `${IG_CONSTANTS.PREFIX}${igMedia.id}`
// → ig_17890123456_ABC

// TikTok
id: `${TIKTOK_CONSTANTS.PREFIX}${video.id}`
// → tiktok_7123456789012345678

// Google
id: `${GOOGLE_CONSTANTS.PREFIX}${googlePost.name}`
// → google_accounts/123/locations/456/localPosts/789
```

### Composite ID Parsing

**Facebook Page Posts:**

```
Original: 123456_789012 (pageId_postId)
Prefixed: fb_123456_789012

To delete:
1. Strip prefix: fb_ → 123456_789012
2. Split by underscore: [123456, 789012]
3. pageId = 123456
4. Find account where providerId = 123456
5. DELETE /{123456_789012}
```

---

## V. ERROR HANDLING & RECOVERY

### Centralized Publication Error Handling (Normalized)

The system uses a `PublicationErrorHandler` to transform raw platform errors into user-friendly Vietnamese messages and provide actionable `recoverySuggestion` items.

**Common Suggestions:**

- `RECONNECT_ACCOUNT`: Session expired.
- `RETRY`: Temporary platform glitch.
- `ADJUST_CONTENT`: Content violation (e.g., duplicated content, invalid aspect ratio).

### Error Hierarchy

```
DomainError (Base)
├── TokenError
│   ├── TOKEN_EXPIRED
│   └── TOKEN_INVALID
├── RateLimitError
│   ├── RATE_LIMIT_EXCEEDED
│   └── QUOTA_EXCEEDED
├── PublishingError
│   ├── CONTENT_VALIDATION_FAILED
│   ├── MEDIA_UPLOAD_FAILED
│   └── PLATFORM_API_ERROR
└── ValidationError
    ├── INVALID_INPUT
    └── MISSING_REQUIRED_FIELD
```

### Automatic Recovery Strategies

#### Token Refresh

```typescript
try {
  await adapter.getPosts(providerId, accessToken);
} catch (error) {
  if (isTokenError(error)) {
    // 1. Refresh token
    await accountsUseCase.refreshToken(accountId);
  
    // 2. Get new token
    const refreshedAccount = await accountRepository.findById(accountId);
  
    // 3. Retry with new token
    return await adapter.getPosts(providerId, refreshedAccount.accessToken);
  }
  throw error;
}
```

#### Rate Limit Handling

```typescript
async function retryWithBackoff(fn, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof RateLimitError && i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 1000; // Exponential: 1s, 2s, 4s
        await sleep(delay);
        continue;
      }
      throw error;
    }
  }
}
```

#### Network Timeout

```typescript
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 30000); // 30s

try {
  const response = await fetch(url, { 
    signal: controller.signal,
    // ... other options
  });
  return response;
} catch (error) {
  if (error.name === 'AbortError') {
    throw new DomainError({
      code: ErrorCode.NETWORK_TIMEOUT,
      message: 'Request timeout after 30s'
    });
  }
  throw error;
} finally {
  clearTimeout(timeout);
}
```

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "TOKEN_EXPIRED",
    "message": "Access token has expired",
    "severity": "RECOVERABLE",
    "details": {
      "accountId": "acc123",
      "platform": "facebook",
      "expiresAt": "2026-01-14T10:00:00Z"
    },
    "recovery": {
      "action": "TOKEN_REFRESH_INITIATED",
      "retryAfter": 5
    }
  },
  "requestId": "req_abc123xyz"
}
```

## VI. SYSTEM OPERATIONS & MONITORING

### Health Monitoring

**Endpoint:** `GET /health/system`

Provides real-time visibility into circuit breakers and request cache status. Returns `503 Service Unavailable` if critical platform circuits are open.

### Circuit Breaker Pattern

All platform adapters are wrapped in circuit breakers to isolate failures. Circuit stats are exposed via the health endpoint.

---

## VII. DATABASE & PERSISTENCE

### Firestore Collections

#### `users`

```
users/{userId}
  - uid: string
  - email: string
  - displayName: string
  - createdAt: timestamp
  - updatedAt: timestamp
```

#### `social_accounts`

```
social_accounts/{accountId}
  - userId: string (reference)
  - provider: 'facebook' | 'instagram' | 'tiktok' | 'google'
  - providerId: string (platform user/page ID)
  - accessToken: string (encrypted)
  - refreshToken?: string (encrypted)
  - expiresAt: timestamp
  - username: string
  - avatarUrl: string
  - metadata: object
  - createdAt: timestamp
  - updatedAt: timestamp
```

#### `posts`

```
posts/{postId}
  - id: string (post_xxx)
  - userId: string (reference)
  - content: string
  - media: Media[]
  - targetAccounts: AccountId[]
  - scheduledTime?: timestamp
  - status: 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed'
  - platformIds?: Map<accountId, platformPostId>
  - engagement?: {
      likes: number
      comments: number
      shares: number
      views: number
    }
  - createdAt: timestamp
  - updatedAt: timestamp
  - publishedAt?: timestamp
  - idempotencyKey?: string
  - publishAttempts: number
  - lastPublishAttempt?: timestamp
  - originalPayload?: object (for retry)
```

### Redis Cache

#### Task Tracking

```
task_realtime:{taskId}
  - taskId: string
  - status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  - progress: { current: number, total: number }
  - results: { successful: number, failed: number }
  - errors: Array<{ row: number, message: string }>
  - startedAt: timestamp
  - completedAt?: timestamp
  - ttl: 24 hours
```

### Post State Transitions

```
DRAFT
  ↓ (Schedule)
SCHEDULED
  ↓ (Cron picks up OR Native schedule time reached)
PUBLISHING
  ↓ (Success)
PUBLISHED
  
  ↓ (Failure)
FAILED
  ↓ (Retry)
PUBLISHING
```

### Indexes

**Firestore Composite Indexes:**

```
posts
  - userId ASC, status ASC, createdAt DESC
  - userId ASC, targetAccounts ASC, createdAt DESC
  - userId ASC, scheduledTime ASC, status ASC
  
social_accounts
  - userId ASC, provider ASC, createdAt DESC
```

---

## VII. SUMMARY

### Key Features Count

| Category           | Features      | Endpoints    |
| ------------------ | ------------- | ------------ |
| Authentication     | 5             | 4            |
| Account Management | 6             | 5            |
| Post Management    | 12            | 15           |
| Bulk Operations    | 4             | 3            |
| Scheduling         | 3 (hybrid)    | 2            |
| Insights           | 8             | 6            |
| Stories            | 4             | 3            |
| Media              | 3             | 2            |
| AI Features        | 3             | 2            |
| Calendar           | 2             | 1            |
| **TOTAL**    | **50+** | **43** |

### Supported Platforms: 4

- Facebook (full support)
- Instagram (full support)
- TikTok (video-only, no native scheduling)
- Google Business Profile (basic support)

### Scheduling Methods: 2

1. **Native Platform Scheduling** (Facebook configurable)
2. **Server-Side Cron Scheduling** (All platforms fallback)

### ID Formats: 5

- `post_` - Local scheduled posts
- `fb_` - Facebook posts
- `ig_` - Instagram posts
- `tiktok_` - TikTok videos
- `google_` - Google Business posts

---

### 11. SCHEDULE GROUPS (MULTI-SCHEDULE)

#### 11.1 Overview
Schedule Groups are used to manage multiple scheduled posts generated from a single template (Multi-schedule feature).

**Key Design Principles:**
- **One Group Per Platform**: Even if a template spans multiple platforms (e.g. FB + IG), separate groups are created for each to respect platform-specific constraints.
- **Template Inheritance**: Posts in a group inherit content, media, and platform options from the group template.

#### 11.2 Status Lifecycle
- `ACTIVE`: Group is active and posts are being scheduled/published.
- `PAUSED`: User has paused the group; no further posts will be published until resumed.
- `PARTIAL`: Some posts in the group failed or have warnings.
- `COMPLETED`: All scheduled posts in the group have been successfully published.
- `ARCHIVED`: Group is soft-deleted.

#### 11.3 ID Structure
**Format:** `grp_{nanoid}`
**Example:** `grp_V1StGXR8_Z5jdHi6B-myT`

#### 11.4 Features
- ✅ **Bulk Edit**: Updating a group template can optionally update all future posts in that group.
- ✅ **Pause/Resume**: Stop all future publications for a specific platform group.
- ✅ **Rollback Support (Saga)**: If group creation fails, all related posts are automatically rolled back.

---

**END OF DOCUMENTATION**
