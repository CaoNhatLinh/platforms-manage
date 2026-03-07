# Schedule Group Management - Technical Design (Final v3)

> **Priority**: High  
> **Status**: Planning  
> **Updated**: 2026-01-17

---

## 1. Data Model

### Core Principle

> [!IMPORTANT]
> **Group là "template logic", Post là "execution unit"**
> - Group điều khiển: content chuẩn + schedule list
> - Post chịu trách nhiệm: account, permission, publish status

### 1 Post = 1 Account × 1 Time

Mỗi post là riêng biệt cho **1 account** tại **1 thời điểm**.

### GroupId = Per Platform

> [!IMPORTANT]
> **Mỗi PLATFORM = 1 GroupId**
> Group có thể chứa N accounts cùng platform.
> **Cross-platform campaign = Multiple ScheduleGroups** (1 per platform)

```
Request: FB1, FB2, IG1 × 2 times (Jan 20, Jan 22)

Kết quả: 6 posts với 2 groups

ScheduleGroup grp_fb_xxx (Platform: Facebook)
├── post_001: Jan 20, FB1
├── post_002: Jan 22, FB1
├── post_003: Jan 20, FB2
└── post_004: Jan 22, FB2

ScheduleGroup grp_ig_xxx (Platform: Instagram)
├── post_005: Jan 20, IG1
└── post_006: Jan 22, IG1
```

---

## 2. Schema

### 2.1 ScheduleGroup Entity

```typescript
enum GroupStatus {
    ACTIVE = 'active',           // Đang hoạt động bình thường
    PAUSED = 'paused',           // User pause toàn group
    PARTIAL = 'partial',         // Một số posts bị warning/failed
    COMPLETED = 'completed',     // Tất cả posts đã published/expired
    ARCHIVED = 'archived'        // User archive
}

interface ScheduleGroup {
    id: string;                     // grp_fb_xxx
    userId: string;
    platform: string;               // 'facebook' | 'instagram' | 'tiktok'
    status: GroupStatus;
    
    // Template content
    content: string;
    title?: string;
    mediaUrls?: string[];
    
    // Schedule template (UTC timestamps)
    scheduleTimes: Date[];          // [Jan 20 10:00 UTC, Jan 22 10:00 UTC]
    timezone: string;               // 'Asia/Ho_Chi_Minh' - User's timezone
    
    // Accounts trong group
    accountIds: string[];           // [FB1, FB2]
    
    // Metadata
    version: number;                // For conflict detection
    createdAt: Date;
    updatedAt: Date;
    
    // Soft delete
    deletedAt?: Date;
    deletedBy?: string;
}
```

### 2.2 Post Entity Updates

```typescript
enum PostStatus {
    DRAFT = 'draft',
    SCHEDULED = 'scheduled',
    PUBLISHING = 'publishing',      // API call đang chạy
    PUBLISHED = 'published',
    FAILED = 'failed',
    WARNING = 'warning',            // Permission issues
    PAUSED = 'paused',              // Inherited from group pause
    CANCELLED = 'cancelled'         // Bị cancel mid-publish
}

enum ContentSource {
    GROUP = 'group',
    CUSTOM = 'custom'
}

interface Post {
    // Existing fields...
    
    // Group management
    groupId?: string;
    contentSource?: ContentSource;
    isDetachedSchedule?: boolean;
    
    // Timezone
    scheduledTime: Date;            // Always UTC
    displayTimezone?: string;       // For UI display
    
    // Soft delete
    deletedAt?: Date;
    deletedBy?: string;
}
```

---

## 3. Timezone Handling

> [!IMPORTANT]
> **Tất cả scheduleTimes lưu dạng UTC. Timezone chỉ để display.**

### Storage

```typescript
// Group
{
    scheduleTimes: [
        "2026-01-20T03:00:00Z",  // 10:00 AM Vietnam time
        "2026-01-22T03:00:00Z"
    ],
    timezone: "Asia/Ho_Chi_Minh"
}

// Post
{
    scheduledTime: "2026-01-20T03:00:00Z",  // UTC
    displayTimezone: "Asia/Ho_Chi_Minh"
}
```

### Conversion

```typescript
// Khi user nhập time
function toUTC(localTime: string, timezone: string): Date {
    return moment.tz(localTime, timezone).utc().toDate();
}

// Khi hiển thị
function toLocal(utcTime: Date, timezone: string): string {
    return moment(utcTime).tz(timezone).format('YYYY-MM-DD HH:mm');
}
```

### DST Handling

```typescript
// Khi execute, luôn dùng UTC time
// Không cần care DST vì đã convert lúc lưu
async function shouldPublishNow(post: Post): boolean {
    return new Date() >= post.scheduledTime;  // Both are UTC
}
```

---

## 4. Edit Riêng (1 Post)

### Behavior

```
User edit post_001 (FB1 - Jan 20)

→ Chỉ đổi content của post đó
→ groupId GIỮU NGUYÊN
→ contentSource = 'CUSTOM'
→ KHÔNG đổi được scheduledTime trong UI này
```

### UI

```
┌───────────────────────────────────────────────────────────┐
│  Edit Post (Facebook Page 1 - Jan 20)                [X]  │
├───────────────────────────────────────────────────────────┤
│                                                           │
│  ⚠️ This change affects ONLY this post.                  │
│     Other posts in the group will not be changed.        │
│                                                           │
│  Content:                                                 │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ Custom content for this specific post...           │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
│  📅 Jan 20, 10:00 AM (Timezone: Asia/Ho_Chi_Minh)        │
│     To change: drag on calendar                          │
│                                                           │
│  [Cancel]                         [Save This Post Only]   │
└───────────────────────────────────────────────────────────┘
```

---

## 5. Edit Chung (Platform Group)

### 5.1 Content Update Rules

```
Apply content changes to:
(•) All posts (override customized)
( ) Only non-customized posts

Note: FAILED/WARNING posts WILL be updated, but status remains unchanged.
      User can retry after editing.
```

### 5.2 Schedule Update Rules

```
Apply schedule changes to:
(•) Only grouped posts (recommended)
( ) All posts (including manually rescheduled)

Note: Detached posts (manual reschedule) are skipped by default.
```

### 5.3 Concurrency Conflict UX

```
┌───────────────────────────────────────────────────────────┐
│  ⚠️ Conflict Detected                                     │
│                                                           │
│  This group was modified by another session.              │
│  (User B added an account 2 minutes ago)                  │
│                                                           │
│  Your changes:                                            │
│  - Updated content                                        │
│  - Added Jan 25                                           │
│                                                           │
│  Options:                                                 │
│  [Reload & Discard My Changes]                            │
│  [Re-apply My Changes on Latest Version]                  │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

---

## 6. Thêm Account vào Group

### Rule: Only Clone FUTURE Times

> [!IMPORTANT]
> **Add Account = ONLY clone FUTURE scheduleTimes**
> - Skip published times (posts đã unlink)
> - Skip past times (đã expired)
> - Luôn dùng GROUP template content

```typescript
async addAccountToGroup(groupId: string, accountId: string) {
    const group = await getScheduleGroup(groupId);
    const now = new Date();
    
    // Only future times
    const futureTimes = group.scheduleTimes.filter(t => t > now);
    
    if (futureTimes.length === 0) {
        throw new Error('No future schedule times available');
    }
    
    // Check permission
    const hasPermission = await checkAccountPermission(accountId);
    
    // Create posts ONLY for future times
    for (const time of futureTimes) {
        await createPost({
            accountId,
            scheduledTime: time,
            content: group.content,         // Always from GROUP template
            groupId,
            contentSource: ContentSource.GROUP,
            isDetachedSchedule: false,
            displayTimezone: group.timezone,
            status: hasPermission ? PostStatus.SCHEDULED : PostStatus.WARNING
        });
    }
    
    // Update group
    await updateGroup(groupId, {
        accountIds: [...group.accountIds, accountId],
        version: group.version + 1
    });
}
```

### UI Confirmation

```
Add Facebook Page 3 to this group?

Schedule times in this group: 5
- Past/published: 3 (will be skipped)
- Future: 2 (will be created)

→ 2 new posts will be created for Facebook Page 3

[Cancel]                    [Add Account]
```

---

## 7. Bỏ Account khỏi Group

### Rule: Block if PUBLISHING

> [!IMPORTANT]
> **Không thể remove account nếu có post đang PUBLISHING**

```typescript
async removeAccountFromGroup(groupId: string, accountId: string) {
    const posts = await getPostsWhere({ groupId, accountId });
    
    // Block if any post is PUBLISHING
    const publishingPosts = posts.filter(p => p.status === PostStatus.PUBLISHING);
    if (publishingPosts.length > 0) {
        throw new Error(
            `Cannot remove account: ${publishingPosts.length} post(s) are currently publishing. ` +
            `Please wait until publishing completes.`
        );
    }
    
    const group = await getScheduleGroup(groupId);
    const remainingAccounts = group.accountIds.filter(id => id !== accountId);
    
    if (remainingAccounts.length === 0) {
        // Last account → Soft delete entire group
        await transaction(async () => {
            // 1. Soft delete all posts
            await softDeletePostsWhere({ groupId, accountId });
            
            // 2. Soft delete group
            await updateGroup(groupId, {
                status: GroupStatus.ARCHIVED,
                deletedAt: new Date(),
                deletedBy: currentUserId,
                version: group.version + 1
            });
            
            // 3. Audit log
            await auditLog.record({
                action: 'GROUP_DELETED',
                groupId,
                reason: 'last_account_removed'
            });
        });
    } else {
        // Soft delete only this account's posts
        await transaction(async () => {
            await softDeletePostsWhere({ groupId, accountId });
            
            await updateGroup(groupId, {
                accountIds: remainingAccounts,
                version: group.version + 1
            });
            
            await auditLog.record({
                action: 'ACCOUNT_REMOVED_FROM_GROUP',
                groupId,
                accountId
            });
        });
    }
}
```

### UI - Blocked State

```
⚠️ Cannot Remove Account

Facebook Page 2 has 1 post currently publishing.
Please wait until publishing completes.

[OK]
```

---

## 8. Group Status Lifecycle

### Status Transitions

```
ACTIVE ──┬──> PAUSED (user pause)
         ├──> PARTIAL (some posts failed/warning)
         └──> COMPLETED (all scheduled posts done)

PAUSED ──┬──> ACTIVE (user resume)
         └──> ARCHIVED (user delete)

PARTIAL ─┬──> ACTIVE (all issues resolved)
         └──> COMPLETED (remaining posts published)

COMPLETED ──> ARCHIVED (user cleanup)

Any ──────> ARCHIVED (user delete with soft delete)
```

### Auto Status Update

```typescript
async recalculateGroupStatus(groupId: string) {
    const posts = await getPostsWhere({ groupId, deletedAt: null });
    
    if (posts.length === 0) {
        return GroupStatus.COMPLETED;
    }
    
    const hasActive = posts.some(p => 
        p.status === PostStatus.SCHEDULED || 
        p.status === PostStatus.PUBLISHING
    );
    
    const hasProblems = posts.some(p => 
        p.status === PostStatus.FAILED || 
        p.status === PostStatus.WARNING
    );
    
    if (!hasActive && !hasProblems) {
        return GroupStatus.COMPLETED;
    }
    
    if (hasProblems) {
        return GroupStatus.PARTIAL;
    }
    
    return GroupStatus.ACTIVE;
}

// Call after:
// - Post publish success/fail
// - Post retry
// - Account remove
```

### Pause Group

```typescript
async pauseGroup(groupId: string) {
    await updateGroup(groupId, { status: GroupStatus.PAUSED });
    
    // Pause all scheduled posts
    await updatePostsWhere(
        { groupId, status: PostStatus.SCHEDULED },
        { status: PostStatus.PAUSED }
    );
}

async resumeGroup(groupId: string) {
    await updateGroup(groupId, { status: GroupStatus.ACTIVE });
    
    // Resume all paused posts
    await updatePostsWhere(
        { groupId, status: PostStatus.PAUSED },
        { status: PostStatus.SCHEDULED }
    );
}
```

---

## 9. Publish & Unlink

```typescript
async onPublishSuccess(postId: string) {
    const post = await getPost(postId);
    
    await updatePost(postId, {
        status: PostStatus.PUBLISHED,
        groupId: null  // Unlink
    });
    
    // Recalculate group status
    if (post.groupId) {
        const newStatus = await recalculateGroupStatus(post.groupId);
        await updateGroup(post.groupId, { status: newStatus });
    }
}
```

---

## 10. Soft Delete & Recovery

### Soft Delete Implementation

```typescript
// Soft delete post
async softDeletePost(postId: string, deletedBy: string) {
    await updatePost(postId, {
        deletedAt: new Date(),
        deletedBy
    });
}

// Query excludes soft-deleted by default
async getPosts(filter: PostFilter) {
    return await db.posts.find({
        ...filter,
        deletedAt: null  // Exclude soft-deleted
    });
}

// Hard delete via background job
async hardDeleteExpired() {
    const threshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days
    await db.posts.deleteMany({
        deletedAt: { $lt: threshold }
    });
}
```

### Recovery (Undo)

```typescript
async undoDelete(postId: string) {
    const post = await db.posts.findOne({ _id: postId });
    
    if (!post.deletedAt) {
        throw new Error('Post is not deleted');
    }
    
    // Check if within recovery window (e.g., 24 hours)
    const recoveryWindow = 24 * 60 * 60 * 1000;
    if (Date.now() - post.deletedAt.getTime() > recoveryWindow) {
        throw new Error('Recovery window expired');
    }
    
    await updatePost(postId, {
        deletedAt: null,
        deletedBy: null
    });
}
```

---

## 11. Edge Cases

| Case | Handling |
|------|----------|
| Account publish fail | `status = FAILED`, group → PARTIAL |
| Account publish success | Unlink post, recalculate group status |
| Edit group với FAILED posts | Update content, status unchanged, user retry later |
| Edit group với WARNING posts | Update content, status unchanged |
| Remove account với PUBLISHING posts | **BLOCK** - wait until complete |
| Add account với past times | **SKIP** - only clone future times |
| Group chỉ còn 1 account | Group valid |
| Group chỉ còn 1 post | Group valid |
| All posts published | Group → COMPLETED |
| User pause group | All SCHEDULED → PAUSED |
| User resume group | All PAUSED → SCHEDULED |
| DST change | No effect - all times stored as UTC |
| Concurrent edit | VERSION_CONFLICT → UX for resolve |
| Cross-platform campaign | Separate groups per platform |
| Soft delete | 30 days retention, then hard delete |

---

## 12. API Design

### Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/groups` | Create new group |
| GET | `/api/groups/:groupId` | Get group with version |
| PATCH | `/api/groups/:groupId` | Update (conflict check) |
| DELETE | `/api/groups/:groupId` | Soft delete |
| POST | `/api/groups/:groupId/pause` | Pause group |
| POST | `/api/groups/:groupId/resume` | Resume group |
| POST | `/api/groups/:groupId/accounts` | Add account |
| DELETE | `/api/groups/:groupId/accounts/:id` | Remove account |

### Conflict Resolution Endpoint

```
POST /api/groups/:groupId/resolve-conflict
```

```json
{
    "strategy": "reapply" | "discard",
    "pendingChanges": {
        "content": "...",
        "scheduleTimes": [...]
    }
}
```

---

## 13. Implementation Checklist

### Backend - Schema
- [ ] Create `ScheduleGroup` entity with status, timezone, soft delete
- [ ] Add `ContentSource`, `isDetachedSchedule`, soft delete to Post
- [ ] Add `WARNING`, `PAUSED`, `CANCELLED` to PostStatus enum
- [ ] Create `IScheduleGroupRepository`

### Backend - APIs
- [ ] CRUD for ScheduleGroup
- [ ] Pause/Resume group endpoints
- [ ] Add/Remove account with PUBLISHING check
- [ ] Conflict detection & resolution endpoint

### Backend - Logic
- [ ] Only clone FUTURE times when add account
- [ ] Block remove if PUBLISHING
- [ ] Auto recalculate group status
- [ ] Soft delete với 30-day retention
- [ ] Background job for hard delete
- [ ] Timezone conversion utilities

### Frontend
- [ ] Group status badges (ACTIVE, PAUSED, PARTIAL, COMPLETED)
- [ ] Conflict resolution modal
- [ ] Add account với future times preview
- [ ] Block UI when PUBLISHING
- [ ] Timezone display in schedules

---

## 14. Summary

| Concept | Definition |
|---------|------------|
| **GroupId** | Per PLATFORM (cross-platform = multiple groups) |
| **GroupStatus** | ACTIVE, PAUSED, PARTIAL, COMPLETED, ARCHIVED |
| **Timezone** | Stored UTC, display in user timezone |
| **Add account** | Only clone FUTURE times |
| **Remove account** | Block if PUBLISHING, soft delete |
| **Edit FAILED/WARNING** | Update content, status unchanged |
| **Concurrency** | Version check, UX for conflict resolve |
| **Soft delete** | 30 days, then background hard delete |
