# 🔄 Saga Pattern for Transaction Safety

## ❌ Vấn Đề Trước Đây

Khi `BulkCreateUseCase` tạo nhiều posts, nếu có lỗi xảy ra:

1. **Posts đã tạo KHÔNG được rollback** → Database bị ô nhiễm
2. **Partial success → Inconsistent state** → Một số posts đã save, một số fail
3. **Retry khó khăn** → Không biết cái nào đã tạo, cái nào chưa
4. **Critical error → Orphan records** → Posts tồn tại nhưng không có owner

## ✅ Giải Pháp: Enhanced Saga Pattern

### **Khái Niệm**

Saga Pattern là giải pháp cho **distributed transactions** trong microservices:
- Mỗi bước lưu một **compensation step** (hành động rollback)
- Nếu fail → thực hiện compensation theo **thứ tự ngược lại** (LIFO)
- Đảm bảo **eventual consistency** khi không có ACID transactions

### **Implementation**

```typescript
// 1. Định nghĩa CompensationStep
interface CompensationStep {
    type: 'DELETE_POST' | 'DELETE_GROUP';
    id: string;
    itemId: string; // Tracking per-item
    timestamp: Date;
}

// 2. Tracking state per item
interface ItemExecutionState {
    itemId: string;
    createdPostIds: string[]; // All posts created for this item
    createdGroupId?: string;
    hasStartedPublishing: boolean;
    allAccountsSucceeded: boolean; // Track success/failure
}

// 3. Track compensation steps
const compensationStack: CompensationStep[] = [];
const itemStates = new Map<string, ItemExecutionState>();
```

### **Cơ Chế Hoạt Động**

#### **A. Track Created Resources**

Mỗi khi tạo post/draft/scheduled → lưu vào `compensationStack`:

```typescript
const draftPost = await this.persistenceService.createLocalPost(...);

// ✅ Track for rollback
itemState.createdPostIds.push(draftPost.id.value);
compensationStack.push({
    type: 'DELETE_POST',
    id: draftPost.id.value,
    itemId: item.clientId,
    timestamp: new Date()
});
```

#### **B. Track Success/Failure**

Đánh dấu item fail nếu **tất cả accounts fail**:

```typescript
} catch (e) {
    itemState.allAccountsSucceeded = false; // Mark as failed
    // Log error...
}
```

#### **C. Partial Rollback (Mới!)**

Sau khi publish xong, rollback **CHỈ các items fail**:

```typescript
// Find items that had ALL accounts fail
const failedItems = Array.from(itemStates.values())
    .filter(state => !state.allAccountsSucceeded);

if (failedItems.length > 0) {
    // Rollback only failed items' posts
    const stepsToRollback = compensationStack.filter(step => 
        failedItems.some(item => item.itemId === step.itemId)
    );
    
    await this.executeCompensation(stepsToRollback);
}
```

#### **D. Critical Error Rollback**

Nếu xảy ra critical error (try-catch ngoài) → rollback **TẤT CẢ**:

```typescript
} catch (criticalError) {
    if (compensationStack.length > 0) {
        await this.executeCompensation(compensationStack); // Rollback all
    }
    throw criticalError;
}
```

### **Compensation Execution**

```typescript
private async executeCompensation(steps: CompensationStep[]): Promise<void> {
    // ⚠️ LIFO: Last created = First to delete
    const reversedSteps = [...steps].reverse();

    for (const step of reversedSteps) {
        try {
            switch (step.type) {
                case 'DELETE_POST':
                    await this.persistenceService.deletePostById(step.id);
                    break;
                case 'DELETE_GROUP':
                    await this.scheduleGroupRepository.hardDelete({ value: step.id });
                    break;
            }
        } catch (compensationError) {
            // ⚠️ Log but continue - don't let rollback fail stop other rollbacks
            this.logger.error('Compensation failed', { step, error });
        }
    }
}
```

## 📊 Scenarios

### **Scenario 1: Partial Failure (1/3 items fail)**

```typescript
Request: [Post A, Post B, Post C]

Execution:
✅ Post A → Facebook: SUCCESS
✅ Post A → Instagram: SUCCESS
❌ Post B → Facebook: FAILED
❌ Post B → Instagram: FAILED
✅ Post C → TikTok: SUCCESS

Saga Action:
→ Rollback Post B ONLY (delete from DB)
→ Keep Post A & Post C in DB

Result:
✅ Database consistent
✅ User sees: "2/3 posts created successfully"
✅ Can retry Post B without duplication
```

### **Scenario 2: Critical Error (Server crash)**

```typescript
Request: [Post A, Post B, Post C]

Execution:
✅ Post A → Created in DB
✅ Post B → Created in DB
💥 CRITICAL ERROR (e.g., Firestore down)

Saga Action:
→ Rollback ALL: Delete Post A, Post B from DB

Result:
✅ No orphan records
✅ User can retry entire request
❌ Need to upload media again (tradeoff)
```

### **Scenario 3: All Success**

```typescript
Request: [Post A, Post B, Post C]

Execution:
✅ Post A → Facebook: SUCCESS
✅ Post B → Instagram: SUCCESS
✅ Post C → TikTok: SUCCESS

Saga Action:
→ No rollback (all succeeded)

Result:
✅ compensationStack ignored
✅ Posts persist in DB
```

## 🔧 Benefits

| Before | After |
|--------|-------|
| ❌ Orphan posts on failure | ✅ Automatic cleanup |
| ❌ Partial success → inconsistent DB | ✅ Rollback failed items only |
| ❌ Manual cleanup required | ✅ Saga handles it |
| ❌ Retry causes duplicates | ✅ Clean state for retry |
| ❌ No visibility into what failed | ✅ Per-item tracking |

## 🚀 Future Enhancements

1. **Persistent Saga Log**
   - Store compensation steps in Redis/DB
   - Recover from server crash mid-rollback

2. **Compensating Transaction Timeout**
   - Set max time for rollback
   - Alert if compensation takes too long

3. **Idempotency Keys**
   - Use UUIDs for deduplication
   - Prevent double-execution on retry

4. **Saga Orchestration Service**
   - Extract to dedicated service
   - Support complex multi-step workflows

## 📝 Related Documentation

- [IdGenerator.ts](../src/domain/services/IdGenerator.ts) - Collision-resistant IDs
- [BulkPersistenceService.ts](../src/application/services/bulk/BulkPersistenceService.ts) - Persistence with rollback support
- [Post.ts](../src/domain/entities/Post.ts) - Post entity lifecycle
