# Bulk Create Workflow Documentation

## Tổng quan

Bulk Create là quy trình xử lý tạo nội dung hàng loạt (posts, reels, stories) trên nhiều nền tảng xã hội với khả năng lên lịch và xử lý media tự động.

## Kiến trúc tổng thể

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Controller    │───▶│  Use Case       │───▶│   Pipeline      │
│                 │    │  (Orchestrator) │    │   (Steps)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                       │
                    ┌─────────────────┐    ┌─────────────────┐
                    │   Services      │    │  Repositories   │
                    │   (Specialized) │    │                 │
                    └─────────────────┘    └─────────────────┘
```

## Pipeline Steps

### 1. ValidationStep
**Mục đích**: Validate toàn bộ request trước khi xử lý

**Input**: BulkContentRequest
**Output**: Expanded posts/reels/stories arrays

**Các validation được thực hiện**:
- ✅ Request structure validation
- ✅ Business rules validation (schedule conflicts, platform compatibility, rate limits)
- ✅ Account health validation

**Business Rules**:
- Schedule conflicts detection (time overlaps, existing schedules)
- Platform compatibility (content length, media types, capabilities)
- Daily/hourly posting limits (50 posts/day, 10 posts/hour)
- Business hours validation (8AM-6PM)
- Minimum post interval (15 minutes)

### 2. AccountResolutionStep
**Mục đích**: Resolve account IDs thành SocialAccount objects và apply platform overrides

**Input**: Raw account IDs + platform overrides
**Output**: Map<SocialAccount, PlatformSpecificConfig>

**Quy trình**:
1. Validate account ownership (userId match)
2. Fetch SocialAccount objects từ repository
3. Apply platform-specific overrides từ request
4. Categorize accounts theo publishing strategy:
   - **Immediate**: Publish ngay
   - **Draft**: Lưu vào DB chỉ
   - **Scheduled**: Có scheduledTime hoặc scheduleTimes[]

### 3. ExpandScheduleStep
**Mục đích**: Expand schedule groups thành individual posts

**Input**: Items với scheduleTimes[]
**Output**: Individual posts cho mỗi time slot

**Quy trình**:
1. Detect items có scheduleTimes[] (Schedule Groups)
2. Tạo ScheduleGroup entity
3. Tạo individual Post entities cho mỗi time × account combination
4. Link posts với group via groupId

### 4. MediaProcessingStep
**Mục đích**: Process và upload media files

**Input**: Media files + edit instructions
**Output**: Processed media URLs

**Quy trình xử lý media**:
```
Raw Files ──▶ Edit/Crop ──▶ Upload ──▶ Optimize ──▶ Final URLs
     │             │            │           │
     └─ Keep       └─ Apply     └─ CDN      └─ WebP/AVIF
        originals     edits       upload     conversion
```

**Media Operations**:
- **Image Editing**: Crop, resize, filter, text overlay
- **Video Processing**: Compression, format conversion
- **Optimization**: WebP/AVIF conversion, lazy loading
- **CDN Upload**: Cloudinary với transformations

### 5. PersistenceStep
**Mục đích**: Persist entities vào database

**Input**: Processed posts/reels/stories
**Output**: Saved entities với IDs

**Entities được tạo**:
- **Posts**: Post entities với status = 'scheduled'/'draft'
- **ScheduleGroups**: Group entities cho multi-schedule posts
- **Media Assets**: MediaAsset entities track usage

### 6. PublishExecutionStep
**Mục đích**: Execute publishing tasks

**Input**: Categorized accounts (immediate/scheduled)
**Output**: Published content + platform post IDs

**Publishing Strategy**:
```
Immediate Accounts ──▶ Direct Platform API calls
Scheduled Accounts ──▶ Queue for cron execution
```

**Error Handling**:
- Circuit breaker pattern cho platform failures
- Retry logic với exponential backoff
- User notifications cho failures

### 7. TaskCreationStep
**Mục đích**: Create Task entities để track progress

**Input**: All processed items
**Output**: Task entities với status tracking

**Task Types**:
- **PUBLISH**: Individual post publishing
- **BULK_PUBLISH**: Bulk operation tracking
- **MEDIA_PROCESS**: Media processing tasks

## Media Processing Workflow Chi Tiết

### 1. Media Upload & Validation
```
Client Upload ──▶ Temp Storage ──▶ Validation ──▶ Processing Queue
       │                │               │               │
       └─ Multipart      └─ Local FS     └─ Type/Size   └─ Async processing
          form data         storage       checks
```

### 2. Media Editing Pipeline
```
Original ──▶ Load ──▶ Apply Edits ──▶ Save Temp ──▶ Upload CDN
    │          │           │               │              │
    └─ File    └─ Sharp/   └─ Crop/Resize  └─ Optimized  └─ Cloudinary
       path     FFmpeg     /Filter/Text     format        URLs
```

### 3. Video Processing
```
Input Video ──▶ Validate ──▶ Compress ──▶ Convert ──▶ Upload
      │             │           │           │          │
      └─ MP4/MOV     └─ Duration └─ H.264    └─ Multiple └─ HLS/DASH
         check       /Size       codec       formats    streaming
```

## Group Schedule Workflow

### 1. Schedule Group Creation
```
Request ──▶ Validate ──▶ Create Group ──▶ Create Posts ──▶ Link Relations
   │           │             │               │               │
   └─ Multi-   └─ Time       └─ ScheduleGroup └─ Individual  └─ groupId
      schedule  conflicts     entity          posts          reference
```

### 2. Schedule Execution
```
Cron Trigger ──▶ Find due posts ──▶ Publish ──▶ Update status ──▶ Notifications
       │               │               │              │               │
       └─ Every 5min   └─ scheduledTime └─ Platform    └─ published/  └─ User alerts
                          <= now         API            failed
```

### 3. Group Status Management
```
Post Status Change ──▶ Recalculate ──▶ Update Group ──▶ UI Updates
        │                     │               │              │
        └─ Published/Failed    └─ All posts    └─ COMPLETED/ └─ Real-time
                                status         PARTIAL       notifications
```

## Error Handling & Recovery

### 1. Saga Pattern Implementation
```
Start ──▶ Lock Resources ──▶ Execute Steps ──▶ Success: Commit
   │           │                     │               │
   └─ Error    └─ Timeout            └─ Partial      └─ Release locks
       rollback   rollback           failure         + cleanup
```

### 2. Compensation Actions
- **Media Upload**: Delete uploaded files
- **Post Creation**: Soft delete posts
- **Schedule Creation**: Cancel schedules
- **Platform Publishing**: Attempt unpublish (if supported)

### 3. Circuit Breaker Pattern
```
Healthy ──▶ Call Platform API ──▶ Success: Reset counter
    │           │                        │
    └─ Failures └─ Increment counter     └─ Continue
                  >= threshold ──▶ Open circuit (fast fail)
```

## Performance Optimizations

### 1. Parallel Processing
- Media processing: Concurrent uploads
- Publishing: Parallel platform calls (with rate limits)
- Validation: Async conflict checking

### 2. Caching Strategy
- Platform capabilities: Redis cache
- Account info: Short-term cache
- Media URLs: CDN caching

### 3. Batch Operations
- Database: Bulk inserts/updates
- Queue: Batch task creation
- CDN: Batch invalidation

## Monitoring & Observability

### 1. Metrics Collected
- Pipeline step durations
- Success/failure rates per platform
- Media processing times
- Queue depths and processing rates

### 2. Logging Levels
- **INFO**: Normal operations
- **WARN**: Business rule violations, retries
- **ERROR**: Platform failures, system errors
- **FATAL**: Critical system failures

### 3. User Notifications
- Progress updates via WebSocket
- Failure alerts via notifications
- Success confirmations

## Configuration & Limits

### Business Rules
```typescript
{
  MAX_DAILY_POSTS: 50,
  MAX_HOURLY_POSTS: 10,
  BUSINESS_HOURS_START: 8,    // 8 AM
  BUSINESS_HOURS_END: 18,     // 6 PM
  MIN_POST_INTERVAL_MINUTES: 15,
  MAX_MEDIA_SIZE_MB: 100,
  MAX_VIDEO_DURATION_SECONDS: 300
}
```

### Platform-Specific Limits
- **Facebook**: 63206 chars text, 10 images, 4GB video
- **Instagram**: 2200 chars, 10 images, 60s video
- **TikTok**: 2200 chars, 20 images, 10min video
- **Google**: 30000 chars, 20 images, 15min video

## Testing Strategy

### 1. Unit Tests
- Individual step logic
- Business rule validation
- Error handling scenarios

### 2. Integration Tests
- Full pipeline execution
- Platform API mocking
- Database state verification

### 3. E2E Tests
- Real platform publishing (staging)
- Media processing workflows
- Schedule execution accuracy

## Deployment Considerations

### 1. Environment Variables
```bash
REDIS_ENABLED=true
CLOUDINARY_CLOUD_NAME=...
PLATFORM_API_KEYS=...
MAX_CONCURRENT_UPLOADS=5
CIRCUIT_BREAKER_THRESHOLD=5
```

### 2. Scaling Factors
- **Horizontal Scaling**: Stateless services
- **Queue Partitioning**: Platform-based queues
- **Database Sharding**: User-based partitioning

### 3. Health Checks
- Database connectivity
- Platform API availability
- Queue processing rates
- Media storage capacity</content>
<parameter name="filePath">e:\WORKSPACE\Reactjs\learnReact\api facebook\server\docs\BULK_CREATE_WORKFLOW.md