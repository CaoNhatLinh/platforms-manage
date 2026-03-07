# Backend Architecture Review: 3-State Machine Design

> **Review Date:** $(date)  
> **Scope:** Post lifecycle, Approval flow, ScheduleGroup integration  
> **Goal:** Đánh giá và đề xuất kiến trúc 3-state machine (Content State, Approval State, Execution State) cho hệ thống quản lý bài đăng đạt chuẩn enterprise

---

## 1. PHÂN TÍCH HIỆN TRẠNG (Current Architecture)

### 1.1 Post Entity — Single Status Field

Hiện tại Post chỉ có **1 field `status`** với 8 giá trị:

```
DRAFT → SCHEDULED → PUBLISHING → PUBLISHED
                               → FAILED
                               → WARNING
          PAUSED ←→ SCHEDULED (via group)
          CANCELLED
```

**Vấn đề nghiêm trọng:**

| # | Vấn đề | Mức độ |
|---|--------|--------|
| 1 | **`canBePublished()` không bao giờ được gọi** — CronScheduler và PublishNowUseCase đều bỏ qua | 🔴 Critical |
| 2 | **`approvalStatus` là orphaned field** — tồn tại raw trong Firestore nhưng KHÔNG nằm trong Post entity | 🔴 Critical |
| 3 | **Post PENDING_APPROVAL vẫn bị auto-publish** — CronScheduler chỉ check `status === 'scheduled'`, hoàn toàn bỏ qua approval | 🔴 Critical |
| 4 | **Không có guard trên transitions** — `markAsPublishing()` không check trạng thái hiện tại, cho phép PAUSED/CANCELLED → PUBLISHING | 🟡 Major |
| 5 | **PublishNowUseCase chỉ reject PUBLISHED** — FAILED, PAUSED, CANCELLED đều có thể "Publish Now" | 🟡 Major |
| 6 | **`bulkUpdateApproval` bypass domain** — viết trực tiếp vào Firestore, không qua entity | 🟡 Major |

### 1.2 ScheduleGroup — Tách biệt nhưng loosely coupled

```
GroupStatus: ACTIVE → PAUSED → ACTIVE (resume)
                    → PARTIAL → ACTIVE | COMPLETED
                    → COMPLETED
             Any   → ARCHIVED
```

ScheduleGroup có state machine riêng, tương đối tốt. **Vấn đề:**
- Published posts bị **unlink** khỏi group (groupId = null) → mất traceability
- Group chỉ track qua `ScheduleTimeEntry[]`, không phải qua Post references
- Recalculate status dựa trên time entries, không phải Post statuses

### 1.3 CronScheduler — Distributed nhưng thiếu guards

```
Every minute → tryAcquire lock (60s TTL)
            → findDueScheduledPosts(now) — query: status=SCHEDULED AND scheduledTime <= now
            → batch 5, Promise.allSettled
            → tryIncrementPublishAttempts (max 3, atomic transaction)
            → publish → markAsPublished/Failed
            → recalculateGroupStatus
```

**Tốt:** distributed lock, atomic retry counter, stuck recovery (10 phút)  
**Thiếu:** approval gate, `canBePublished()` check, rate limiting per account

---

## 2. ĐÁNH GIÁ THIẾT KẾ 3-STATE MACHINE

### 2.1 Proposed Design (từ user)

```
Content State Machine:    DRAFT → READY → EDITING → READY
Approval State Machine:   NONE → PENDING → APPROVED | REJECTED → REVISION → PENDING → ...
Execution State Machine:  IDLE → QUEUED → PUBLISHING → PUBLISHED | FAILED → RETRYING → ...
```

### 2.2 Đánh giá: CÓ NÊN ÁP DỤNG?

**✅ CÓ, nhưng cần điều chỉnh cho phù hợp với codebase hiện tại.**

**Lý do NÊN áp dụng:**
1. Single status field hiện tại trộn lẫn 3 concerns khác nhau (content readiness, approval, execution) → vi phạm Single Responsibility
2. `approvalStatus` orphaned là technical debt nghiêm trọng — cần proper domain modeling
3. Enterprise compliance yêu cầu approval gating trước publish
4. Hiện tại không thể biết post đang ở trạng thái nào trong approval flow

**Lý do CẦN ĐIỀU CHỈNH (không copy nguyên design):**
1. Tách thành 3 entity riêng biệt quá phức tạp cho codebase hiện tại (single developer)
2. Overhead khi query — phải JOIN 3 state machines cho mỗi post
3. ScheduleGroup đã có state riêng, thêm 3 state machines nữa = 4 state machines cần sync

### 2.3 ĐỀ XUẤT: Hybrid Approach — 2 Fields, 1 Entity

Thay vì tách 3 state machines riêng, **mở rộng Post entity** với 2 fields:

```typescript
// Post.ts — Enhanced
export enum PostStatus {
  // Content states
  DRAFT = 'draft',           // Nội dung chưa hoàn chỉnh
  READY = 'ready',           // Nội dung sẵn sàng, chờ approval hoặc schedule

  // Execution states  
  SCHEDULED = 'scheduled',   // Đã lên lịch, chờ publish
  QUEUED = 'queued',         // Đang trong hàng đợi CronScheduler  
  PUBLISHING = 'publishing', // Đang publish
  PUBLISHED = 'published',   // Đã publish thành công
  PARTIAL = 'partial',       // Một số accounts thành công, một số thất bại
  FAILED = 'failed',         // Tất cả accounts thất bại
  
  // Control states
  PAUSED = 'paused',         // Tạm dừng (từ group hoặc manual)
  CANCELLED = 'cancelled',   // Đã hủy
}

export enum ApprovalStatus {
  NONE = 'none',                     // Không cần approval (solo user)
  PENDING = 'pending_approval',      // Chờ duyệt
  APPROVED = 'approved',             // Đã duyệt
  REJECTED = 'rejected',             // Bị từ chối
  REVISION = 'pending_revision',     // Yêu cầu chỉnh sửa
}
```

**Tại sao 2 fields thay vì 3:**
- `ContentState` (DRAFT/READY/EDITING) có thể gộp vào `PostStatus.DRAFT` và `PostStatus.READY`
- `ExecutionState` = phần còn lại của `PostStatus` (SCHEDULED → PUBLISHED)
- `ApprovalStatus` = field riêng biệt, PHẢI nằm trong entity

---

## 3. IMPLEMENTATION PLAN — Tận dụng code hiện có

### Phase 1: Đưa `approvalStatus` vào Post entity (Priority 🔴)

**Thay đổi tối thiểu, impact lớn nhất:**

```typescript
// Post.ts — Add field
constructor(
  // ... existing fields
  public readonly approvalStatus: ApprovalStatus = ApprovalStatus.NONE,
  public readonly approvalHistory: ApprovalHistoryEntry[] = [],
) {}

interface ApprovalHistoryEntry {
  action: 'submit' | 'approve' | 'reject' | 'request_revision';
  by: string;        // userId
  at: Date;
  comment?: string;
}

// Transition methods
public submitForApproval(): Post { ... }     // NONE/REVISION → PENDING
public approve(by: string): Post { ... }     // PENDING → APPROVED
public reject(by: string, comment: string): Post { ... } // PENDING → REJECTED
public requestRevision(by: string, comment: string): Post { ... } // PENDING → REVISION
```

**Impact:** 
- Xóa `bulkUpdateApproval` raw Firestore writes
- Xóa `(p as any).approvalStatus` type-unsafe casts
- Migration: đọc existing Firestore `approvalStatus` field vào entity

### Phase 2: Approval Gate trong publish pipeline (Priority 🔴)

**Thay đổi CronScheduler query:**

```typescript
// BEFORE (current)
.where('status', '==', PostStatus.SCHEDULED)
.where('scheduledTime', '<=', now)

// AFTER
.where('status', '==', PostStatus.SCHEDULED)
.where('scheduledTime', '<=', now)
// Client-side filter in processScheduledPosts:
const publishable = posts.filter(p => 
  p.approvalStatus === ApprovalStatus.APPROVED || 
  p.approvalStatus === ApprovalStatus.NONE
);
```

> **Tại sao client-side filter?** Firestore không cho phép thêm `WHERE approvalStatus IN ('approved', 'none')` cùng với `orderBy scheduledTime` mà không có composite index mới. Client-side filter trên batch 5 posts là acceptable.

**Thay đổi `canBePublished()`:**

```typescript
public canBePublished(): boolean {
  return (
    (this.status === PostStatus.SCHEDULED || this.status === PostStatus.DRAFT) &&
    (this.approvalStatus === ApprovalStatus.APPROVED || 
     this.approvalStatus === ApprovalStatus.NONE) &&
    !this.isDeleted()
  );
}
```

**GỌI `canBePublished()` ở 2 nơi:**
1. `CronScheduler.processScheduledPosts()` — trước khi dispatch publish
2. `PublishNowUseCase.execute()` — thay thế check `status !== PUBLISHED`

### Phase 3: Status transition guards (Priority 🟡)

Thêm guards vào các transition methods:

```typescript
public markAsPublishing(): Post {
  if (!this.canBePublished()) {
    throw new DomainError({
      code: ErrorCode.INVALID_STATE,
      safeMessage: `Cannot publish post in status=${this.status}, approval=${this.approvalStatus}`,
      ...
    });
  }
  return new Post(/* ... status: PostStatus.PUBLISHING */);
}
```

### Phase 4: Tích hợp với ScheduleGroup (Priority 🟡)

**KHÔNG cần thêm state machine riêng cho ScheduleGroup.**

ScheduleGroup đã có `GroupStatus` hoạt động tốt. Chỉ cần:

1. **Khi group bị PAUSE → pause tất cả posts pending approval:**
```typescript
// PauseResumeGroupUseCase
public async pauseGroup(groupId): Promise<void> {
  // Existing: pause group, mark posts as PAUSED
  // NEW: also preserve approvalStatus (don't reset it)
  const posts = await this.postRepo.findByGroupId(groupId);
  for (const post of posts) {
    if (post.status === PostStatus.SCHEDULED) {
      await this.postRepo.save(post.markAsPaused());
      // approvalStatus stays unchanged — when resumed, it still needs approval
    }
  }
}
```

2. **Khi group resume → chỉ unpause posts đã approved:**
```typescript
public async resumeGroup(groupId): Promise<void> {
  const posts = await this.postRepo.findByGroupId(groupId);
  for (const post of posts) {
    if (post.status === PostStatus.PAUSED && post.canBePublished()) {
      await this.postRepo.save(post.unpause());
    }
    // Posts with PENDING_APPROVAL stay PAUSED until approved
  }
}
```

3. **RecalculateGroupStatus — thêm awareness cho approval:**
```typescript
// Nếu tất cả pending posts đều đang chờ approval → group status = ACTIVE (nhưng UI hiện badge "Pending Approval")
// Nếu một số posts bị REJECTED → group status = PARTIAL
```

### Phase 5: Thêm `PARTIAL` status cho Post (Priority 🟢)

Hiện tại một post publish qua nhiều accounts nhưng chỉ có PUBLISHED hoặc FAILED. Thêm:

```typescript
PostStatus.PARTIAL = 'partial' // Một số accounts thành công

// CronScheduler: sau khi publish
const results = await Promise.allSettled(publishPromises);
const successCount = results.filter(r => r.status === 'fulfilled').length;
const failCount = results.filter(r => r.status === 'rejected').length;

if (successCount === targetAccounts.length) {
  post = post.markAsPublished(platformIds);
} else if (successCount > 0) {
  post = post.markAsPartial(platformIds, failedAccountIds); // NEW
} else {
  post = post.markAsFailed(error);
}
```

---

## 4. MIGRATION PATH — Không phá code hiện tại

### Step 1: Database Migration (Non-breaking)

```typescript
// FirebasePostRepository.mapFromFirebase() — đọc field mới
const approvalStatus = data.approvalStatus 
  ? data.approvalStatus as ApprovalStatus 
  : ApprovalStatus.NONE;

// mapToFirebase() — viết field mới
approvalStatus: post.approvalStatus,
approvalHistory: post.approvalHistory,
```

> Existing posts không có `approvalStatus` → default `NONE` → publish flow không bị block

### Step 2: Feature Flag

```typescript
// config/features.ts
export const FEATURES = {
  APPROVAL_FLOW_ENABLED: process.env.APPROVAL_FLOW_ENABLED === 'true',
};

// CronScheduler
if (FEATURES.APPROVAL_FLOW_ENABLED) {
  posts = posts.filter(p => p.canBePublished());
}
```

### Step 3: Gradual Rollout
1. Deploy với `APPROVAL_FLOW_ENABLED=false` → behavior giống hiện tại
2. Enable cho testing users
3. Full rollout

---

## 5. STATE TRANSITION DIAGRAM — Proposed

```
                    ┌──────────────────────────────────────────┐
                    │            APPROVAL LAYER                │
                    │                                          │
                    │  NONE ◄──────── (solo user, no team)     │
                    │                                          │
                    │  PENDING ──┬──► APPROVED →→→ (unlock     │
                    │    ▲       │              publish gate)  │
                    │    │       ├──► REJECTED                 │
                    │    │       │                              │
                    │    │       └──► REVISION ──► PENDING     │
                    │    │                                     │
                    │    └──── submitForApproval()             │
                    └──────────────────────────────────────────┘
                    
                    ┌──────────────────────────────────────────┐
                    │         POST STATUS (Execution)          │
                    │                                          │
                    │  DRAFT ──► READY ──► SCHEDULED ──►       │
                    │                         │    ▲            │
                    │                    ┌────┘    │            │
                    │                    ▼    unpause()         │
                    │                 QUEUED    PAUSED          │
                    │                    │                      │
                    │                    ▼                      │
                    │               PUBLISHING                 │
                    │                /   |   \                  │
                    │               ▼    ▼    ▼                │
                    │          PUBLISHED PARTIAL FAILED         │
                    │                    │       │              │
                    │                    └──►RETRY──►QUEUED     │
                    │                                          │
                    │                CANCELLED ◄── (any)       │
                    └──────────────────────────────────────────┘

  PUBLISH GATE: status IN (SCHEDULED, QUEUED) 
                AND (approvalStatus = APPROVED OR NONE)
                AND NOT isDeleted
```

---

## 6. TÓM TẮT RECOMMENDATIONS

| # | Action | Priority | Effort | Impact |
|---|--------|----------|--------|--------|
| 1 | Đưa `approvalStatus` vào Post entity | 🔴 Critical | 2-3 ngày | Xóa technical debt, enable approval |
| 2 | `canBePublished()` gate trong CronScheduler + PublishNow | 🔴 Critical | 1 ngày | Ngăn publish post chưa approved |
| 3 | Status transition guards | 🟡 Major | 1-2 ngày | Prevent invalid state transitions |
| 4 | ScheduleGroup approval awareness | 🟡 Major | 1-2 ngày | Proper group ↔ approval integration |
| 5 | `PARTIAL` status cho multi-account publish | 🟢 Nice | 1 ngày | Better visibility cho partial failures |
| 6 | Feature flag + migration | 🟡 Major | 1 ngày | Safe rollout |

**Tổng effort estimate: ~8-10 ngày**

### Kết luận

**KHÔNG cần 3 entity riêng biệt cho 3 state machines.** Giải pháp hybrid (2 fields trên 1 entity) đủ mạnh cho use case hiện tại, tận dụng được code hiện có (CronScheduler, ScheduleGroup), và không tạo overhead query cho multi-entity state sync.

**ScheduleGroup KHÔNG cần state machine riêng cho approval** — chỉ cần awareness qua Post.approvalStatus. Group status (ACTIVE/PAUSED/PARTIAL/COMPLETED/ARCHIVED) đã đủ.

**Ưu tiên #1:** Đưa `approvalStatus` vào entity + approval gate. Đây là critical path — không có nó, mọi post PENDING_APPROVAL đều bị auto-publish.
