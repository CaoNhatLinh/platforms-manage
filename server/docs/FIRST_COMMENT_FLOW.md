# First Comment - Technical Flow Design

> **Priority**: #1 (Highest)  
> **Độ khó**: Dễ (1-2 ngày)  
> **Status**: Planning

---

## 1. Overview

First Comment cho phép người dùng đặt trước nội dung comment sẽ được tự động đăng ngay sau khi bài viết được publish.

**Use cases**:
- Đặt hashtags vào comment (giữ caption sạch)
- Call-to-action (Link, CTA)
- Thông tin bổ sung

**Platforms hỗ trợ**:
| Platform | Hỗ trợ | API Required |
|----------|--------|--------------|
| Facebook | ✅ | Page Graph API |
| Instagram | ✅ Business only | Instagram Graph API |
| TikTok | ❌ | Không có API comment |
| LinkedIn | ✅ | LinkedIn API |

---

## 2. Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                         CLIENT                                  │
│  ┌──────────────┐    ┌───────────────┐    ┌────────────────┐   │
│  │ BaseEditor   │───▶│ PostEditorTab │───▶│ PostFormData   │   │
│  │ (UI input)   │    │ (state)       │    │ {firstComment} │   │
│  └──────────────┘    └───────────────┘    └────────────────┘   │
└───────────────────────────────────────────────────────────────┬┘
                                │ HTTP POST /api/posts
┌───────────────────────────────▼────────────────────────────────┐
│                         SERVER                                  │
│  ┌─────────────────┐    ┌──────────────────┐                   │
│  │ PostsController │───▶│ CreatePostUseCase│                   │
│  └─────────────────┘    └────────┬─────────┘                   │
│                                  │                              │
│  ┌───────────────────────────────▼──────────────────────────┐  │
│  │                    Firebase (Post Document)               │  │
│  │  { id, content, firstComment, scheduledAt, ... }         │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                  │                              │
│  ┌───────────────────────────────▼──────────────────────────┐  │
│  │                    CronScheduler                          │  │
│  │  1. Publish post (existing flow)                          │  │
│  │  2. If success AND firstComment exists:                   │  │
│  │     → Call platform.postComment(postId, firstComment)     │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Data Model Changes

### 3.1 Post Entity

**File**: `server/src-v2/domain/entities/Post.ts`

```typescript
interface Post {
    // ... existing fields
    firstComment?: string;  // NEW: Nội dung comment đầu tiên
}
```

### 3.2 Firestore Schema

**Collection**: `posts`

```json
{
    "id": "abc123",
    "userId": "user_id",
    "content": "Main caption...",
    "firstComment": "#hashtag1 #hashtag2 #hashtag3",  // NEW
    "media": [...],
    "scheduledAt": "2026-01-20T10:00:00Z",
    "status": "scheduled"
}
```

---

## 4. Backend Changes

### 4.1 Files cần sửa

| File | Thay đổi |
|------|----------|
| `Post.ts` (entity) | Thêm field `firstComment` |
| `CreatePostUseCase.ts` | Nhận và lưu `firstComment` |
| `CronScheduler.ts` | Gọi postComment sau publish |
| Platform Adapters | Thêm method `postComment()` |

### 4.2 CronScheduler Logic

```typescript
// Trong processSinglePost(), sau khi publish thành công:
async processSinglePost(post: Post, requestId: string) {
    // ... existing publish logic ...
    
    const publishResult = await this.contentPublishingService.publish(...);
    
    if (publishResult.success && post.firstComment) {
        // Post comment ngay sau khi publish
        await this.postFirstComment(
            post.accountId, 
            publishResult.platformPostId, 
            post.firstComment
        );
    }
}

private async postFirstComment(accountId: string, postId: string, comment: string) {
    const adapter = this.platformAdapterFactory.getAdapter(platform);
    await adapter.postComment(postId, comment);
}
```

### 4.3 Platform Adapters

**FacebookAdapter.ts**:
```typescript
async postComment(postId: string, message: string): Promise<void> {
    await this.graphAPI.post(`/${postId}/comments`, { message });
}
```

**InstagramAdapter.ts**:
```typescript
async postComment(mediaId: string, message: string): Promise<void> {
    await this.graphAPI.post(`/${mediaId}/comments`, { message });
}
```

---

## 5. Frontend Changes

### 5.1 Files cần sửa

| File | Thay đổi |
|------|----------|
| `PostEditorTab.jsx` | Thêm state `firstComment` |
| `BaseEditor.jsx` hoặc `EditorToolbar.jsx` | Thêm UI input |
| API service | Gửi `firstComment` trong payload |

### 5.2 UI Design

```
┌─────────────────────────────────────────────────┐
│ [RichTextEditor - Main Caption]                 │
│                                                 │
│                                                 │
├─────────────────────────────────────────────────┤
│ ⬜ Add First Comment                            │  ← Toggle
├─────────────────────────────────────────────────┤
│ [First Comment Input]                           │  ← Hiện khi toggle
│ Placeholder: "This will be posted as the       │
│ first comment after publishing"                 │
└─────────────────────────────────────────────────┘
```

### 5.3 Platform-aware UI

- Chỉ hiện toggle khi account được chọn là Facebook hoặc Instagram Business
- Ẩn khi TikTok (không hỗ trợ)

---

## 6. API Changes

### 6.1 Create Post Endpoint

**POST** `/api/posts`

**Request Body** (updated):
```json
{
    "content": "Main caption",
    "firstComment": "#optional #hashtags",  // NEW
    "media": [...],
    "accountIds": ["acc1", "acc2"],
    "scheduledAt": "2026-01-20T10:00:00Z"
}
```

### 6.2 Get Post Response

```json
{
    "id": "post_id",
    "content": "Main caption",
    "firstComment": "#hashtags",  // NEW
    "status": "scheduled"
}
```

---

## 7. Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Editor
    participant API
    participant Firebase
    participant Scheduler
    participant Platform

    User->>Editor: Nhập caption + first comment
    Editor->>API: POST /posts {content, firstComment}
    API->>Firebase: Save post document
    Firebase-->>API: OK
    API-->>Editor: Post created
    
    Note over Scheduler: Đến giờ đăng...
    
    Scheduler->>Firebase: Get scheduled posts
    Scheduler->>Platform: Publish post
    Platform-->>Scheduler: postId returned
    
    alt firstComment exists
        Scheduler->>Platform: POST /{postId}/comments
        Platform-->>Scheduler: Comment posted
    end
    
    Scheduler->>Firebase: Update status = published
```

---

## 8. Verification Plan

### 8.1 Unit Tests
- [ ] `CreatePostUseCase` lưu đúng field `firstComment`
- [ ] `CronScheduler` gọi `postComment` khi có firstComment

### 8.2 Manual Testing
1. Tạo bài với first comment → Kiểm tra Firestore có field
2. Đặt lịch đăng ngay → Xác nhận bài + comment xuất hiện trên Facebook/Instagram
3. Tạo bài KHÔNG có first comment → Xác nhận không gọi API comment

---

## 9. Implementation Checklist

- [ ] Backend: Thêm field `firstComment` vào Post entity
- [ ] Backend: Cập nhật `CreatePostUseCase`
- [ ] Backend: Thêm method `postComment` vào FacebookAdapter
- [ ] Backend: Thêm method `postComment` vào InstagramAdapter
- [ ] Backend: Cập nhật `CronScheduler.processSinglePost`
- [ ] Frontend: Thêm toggle + input trong Editor
- [ ] Frontend: Gửi firstComment trong POST payload
- [ ] Testing: Manual test trên FB/IG
