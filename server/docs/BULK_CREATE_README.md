# Bulk Create System

## Tổng quan

Bulk Create System là hệ thống xử lý tạo nội dung hàng loạt (posts, reels, stories) trên nhiều nền tảng xã hội với khả năng lên lịch tự động và xử lý media thông minh.

## Tính năng chính

### 🎯 **Multi-Platform Publishing**
- Đồng thời publish lên Facebook, Instagram, TikTok, Google
- Platform-specific content adaptation
- Native scheduling support

### 📅 **Advanced Scheduling**
- Schedule Groups: Multi-time scheduling
- Cron-based scheduling cho platforms không support native
- Business hours validation
- Conflict detection

### 🎬 **Smart Media Processing**
- Auto image editing (crop, resize, filters)
- Video compression & format conversion
- CDN optimization (WebP, AVIF)
- Batch processing

### ✅ **Business Validation**
- Schedule conflict prevention
- Platform compatibility checks
- Rate limit enforcement
- Account health monitoring

### 🔄 **Reliable Execution**
- Saga pattern cho distributed transactions
- Circuit breaker cho platform failures
- Automatic retry với exponential backoff
- Progress tracking & notifications

## Kiến trúc

```
┌─────────────────────────────────────┐
│         Bulk Controller             │
└─────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────┐
│      BulkCreateUseCase              │
│      (Orchestrator)                 │
└─────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────┐
│         Pipeline Steps              │
│  ┌─────────────────────────────────┐ │
│  │     ValidationStep      │
│  │     AccountResolution   │
│  │     ExpandSchedule      │
│  │     MediaProcessing     │
│  │     Persistence         │
│  │     PublishExecution    │
│  │     TaskCreation        │
│  └─────────────────────────────────┘ │
└─────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────┐
│       Specialized Services          │
│  ┌─────────────────────────────────┐ │
│  │ BulkValidationService   │
│  │ BulkMediaProcessor      │
│  │ BulkPublishExecutor     │
│  │ BulkProgressTracker     │
│  │ BulkPersistenceService  │
│  └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

## Workflow

### 1. Request Processing
```typescript
POST /api/bulk/create
{
  "posts": [...],
  "reels": [...],
  "stories": [...],
  "platformOverrides": {...}
}
```

### 2. Pipeline Execution
1. **Validation**: Business rules, conflicts, compatibility
2. **Account Resolution**: Resolve IDs, apply overrides
3. **Schedule Expansion**: Create groups & individual posts
4. **Media Processing**: Edit, upload, optimize
5. **Persistence**: Save entities to database
6. **Publishing**: Execute platform API calls
7. **Task Creation**: Progress tracking setup

### 3. Publishing Strategies
- **Immediate**: Direct API calls
- **Scheduled**: Queue for cron execution
- **Draft**: Database only

## Business Rules

| Rule | Limit | Purpose |
|------|-------|---------|
| Daily Posts | 50/account | Prevent spam |
| Hourly Posts | 10/account | Rate limiting |
| Business Hours | 8AM-6PM | Optimal engagement |
| Post Interval | 15 minutes | Avoid flooding |
| Content Length | Platform-specific | API compliance |
| Media Size | 100MB | Performance |

## Error Handling

### Saga Pattern
- **Compensable**: Media upload, post creation
- **Pivot**: Publishing execution
- **Retriable**: Platform API calls

### Circuit Breaker
- Threshold: 5 failures
- Timeout: 60 seconds
- Recovery: Gradual

## Performance

### Optimizations
- **Parallel Processing**: Concurrent uploads/publishing
- **Caching**: Platform capabilities, account info
- **Batching**: Database operations, queue tasks
- **Pooling**: Database connections, HTTP clients

### Scalability
- **Horizontal**: Stateless services
- **Queue Partitioning**: Platform-based
- **Database Sharding**: User-based

## Monitoring

### Metrics
- Pipeline throughput
- Success/failure rates
- Processing latencies
- Resource utilization

### Alerts
- Performance degradation
- Error rate spikes
- Resource exhaustion
- Business impact

## API Reference

### Create Bulk Content
```http
POST /api/bulk/create
Content-Type: multipart/form-data
```

**Request Body**:
```json
{
  "posts": [
    {
      "clientId": "post_1",
      "content": "Hello world!",
      "platforms": ["facebook", "instagram"],
      "accountIds": ["acc_1", "acc_2"],
      "scheduledTime": "2024-01-01T10:00:00Z",
      "media": {
        "url": "https://example.com/image.jpg",
        "editData": {
          "crop": {"x": 0, "y": 0, "width": 100, "height": 100},
          "text": "Overlay text"
        }
      }
    }
  ],
  "platformOverrides": {
    "facebook_page": {
      "content": "Facebook specific content",
      "scheduleTimes": ["10:00", "14:00", "18:00"]
    }
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "taskId": "task_123",
    "estimatedCompletion": "2024-01-01T10:05:00Z",
    "items": [
      {
        "clientId": "post_1",
        "status": "scheduled",
        "postIds": {
          "facebook": "fb_post_456",
          "instagram": "ig_post_789"
        }
      }
    ]
  }
}
```

## Development

### Prerequisites
- Node.js 18+
- Redis (optional, for distributed locking)
- Cloudinary account
- Platform API keys

### Setup
```bash
npm install
cp .env.example .env
# Configure environment variables
npm run build
npm start
```

### Testing
```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e
```

## Documentation

- **[Workflow Details](./BULK_CREATE_WORKFLOW.md)**: Chi tiết từng bước xử lý
- **[Architecture Diagrams](./BULK_CREATE_DIAGRAMS.md)**: Sơ đồ workflow và kiến trúc
- **[API Documentation](./API_DOCUMENTATION.md)**: API reference đầy đủ
- **[Troubleshooting](./TROUBLESHOOTING.md)**: Hướng dẫn debug và fix issues

## Contributing

1. Fork repository
2. Create feature branch
3. Add tests cho new functionality
4. Ensure all tests pass
5. Submit pull request

## License

Copyright © 2024 Social Media Management Platform</content>
<parameter name="filePath">e:\WORKSPACE\Reactjs\learnReact\api facebook\server\docs\BULK_CREATE_README.md