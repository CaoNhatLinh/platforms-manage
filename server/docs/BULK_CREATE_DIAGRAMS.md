# Bulk Create Workflow Diagrams

## 1. High-Level Architecture

```mermaid
graph TB
    A[Client Request] --> B[Bulk Controller]
    B --> C[BulkCreateUseCase]

    C --> D[ValidationStep]
    C --> E[AccountResolutionStep]
    C --> F[ExpandScheduleStep]
    C --> G[MediaProcessingStep]
    C --> H[PersistenceStep]
    C --> I[PublishExecutionStep]
    C --> J[TaskCreationStep]

    D --> K{Business Validation}
    K --> L[Schedule Conflicts]
    K --> M[Platform Compatibility]
    K --> N[Rate Limits]

    G --> O[Media Editing]
    O --> P[Image Processing]
    O --> Q[Video Processing]
    O --> R[CDN Upload]

    I --> S[Immediate Publish]
    I --> T[Scheduled Queue]

    S --> U[Platform APIs]
    T --> V[Cron Scheduler]
    V --> U
```

## 2. Pipeline Flow

```mermaid
stateDiagram-v2
    [*] --> Validation
    Validation --> AccountResolution: Valid
    Validation --> [*]: Invalid

    AccountResolution --> ExpandSchedule
    ExpandSchedule --> MediaProcessing
    MediaProcessing --> Persistence
    Persistence --> PublishExecution
    PublishExecution --> TaskCreation
    TaskCreation --> [*]: Complete

    note right of Validation
        - Request structure
        - Business rules
        - Account health
    end note

    note right of AccountResolution
        - Resolve account IDs
        - Apply overrides
        - Categorize by strategy
    end note

    note right of ExpandSchedule
        - Create ScheduleGroups
        - Generate individual posts
        - Link relationships
    end note

    note right of MediaProcessing
        - Edit/crop media
        - Upload to CDN
        - Generate URLs
    end note

    note right of Persistence
        - Save to database
        - Create entities
        - Update relationships
    end note

    note right of PublishExecution
        - Platform API calls
        - Error handling
        - Status updates
    end note

    note right of TaskCreation
        - Progress tracking
        - User notifications
        - Status monitoring
    end note
```

## 3. Media Processing Workflow

```mermaid
graph TD
    A[Raw Media Files] --> B{File Type?}
    B -->|Image| C[Image Pipeline]
    B -->|Video| D[Video Pipeline]

    C --> E[Load with Sharp]
    E --> F[Apply Edits]
    F --> G[Resize/Compress]
    G --> H[Format Conversion]
    H --> I[CDN Upload]

    D --> J[Load with FFmpeg]
    J --> K[Video Validation]
    K --> L[Compression]
    L --> M[Format Conversion]
    M --> N[Thumbnail Generation]
    N --> I

    I --> O[Generate URLs]
    O --> P[Update Entities]

    F --> Q[Text Overlay]
    F --> R[Crop/Resize]
    F --> S[Filter Effects]

    L --> T[H.264 Encoding]
    L --> U[Bitrate Optimization]
```

## 4. Schedule Group Workflow

```mermaid
graph TD
    A[Bulk Request] --> B{Contains scheduleTimes?}
    B -->|No| C[Individual Posts]
    B -->|Yes| D[Schedule Groups]

    D --> E[Create ScheduleGroup]
    E --> F[Generate Time Slots]
    F --> G[Create Post per Time×Account]
    G --> H[Link with groupId]

    C --> I[Direct Post Creation]
    H --> I
    I --> J[Persist to Database]

    J --> K[Cron Scheduler]
    K --> L[Find Due Posts]
    L --> M{Publish Time?}
    M -->|Yes| N[Execute Publish]
    M -->|No| O[Wait]

    N --> P[Update Status]
    P --> Q[Recalculate Group Status]
    Q --> R{All Posts Done?}
    R -->|Yes| S[Mark Group Complete]
    R -->|No| T[Continue Monitoring]
```

## 5. Error Handling & Recovery

```mermaid
graph TD
    A[Pipeline Step] --> B{Error Occurs?}
    B -->|No| C[Continue Pipeline]
    B -->|Yes| D{Error Type?}

    D -->|Validation| E[Return Error Response]
    D -->|Media Processing| F[Cleanup Temp Files]
    D -->|Publishing| G[Retry with Backoff]
    D -->|Database| H[Rollback Transaction]

    G --> I{Retry Count < Max?}
    I -->|Yes| J[Queue Retry]
    I -->|No| K[Mark Failed]

    F --> L[Delete Uploaded Media]
    H --> M[Soft Delete Entities]

    E --> N[User Error Response]
    K --> O[User Notification]
    L --> O
    M --> O

    J --> P[Async Retry Worker]
    P --> A
```

## 6. Publishing Strategy

```mermaid
graph TD
    A[Account Resolution] --> B{Categorize Accounts}

    B --> C[Immediate Accounts]
    B --> D[Draft Accounts]
    B --> E[Scheduled Accounts]

    C --> F[Direct Platform API]
    F --> G{Publish Success?}
    G -->|Yes| H[Update Status: Published]
    G -->|No| I[Update Status: Failed]

    D --> J[Save to Database]
    J --> K[Update Status: Draft]

    E --> L{Platform Supports Native Scheduling?}
    L -->|Yes| M[Native API Scheduling]
    L -->|No| N[Cron-based Scheduling]

    M --> O[Platform Scheduled]
    N --> P[Queue for Cron]

    P --> Q[Cron Worker]
    Q --> R{Current Time >= Scheduled Time?}
    R -->|Yes| S[Execute Publish]
    R -->|No| T[Wait]

    S --> G
```

## 7. Business Validation Flow

```mermaid
graph TD
    A[Bulk Request] --> B[BusinessValidationService]

    B --> C[Validate Schedule Conflicts]
    B --> D[Validate Platform Compatibility]
    B --> E[Validate Business Rules]
    B --> F[Validate Account Health]

    C --> G[Check Time Overlaps]
    C --> H[Check Existing Schedules]
    C --> I[Check Existing Posts]

    D --> J[Content Length Validation]
    D --> K[Media Type Validation]
    D --> L[Platform Capability Check]

    E --> M[Daily/Hourly Limits]
    E --> N[Business Hours]
    E --> O[Posting Frequency]

    F --> P[Account Ownership]
    F --> Q[Token Expiry]
    F --> R[Account Status]

    G --> S[Conflict Errors/Warnings]
    H --> S
    I --> S
    J --> T[Compatibility Errors]
    K --> T
    L --> T
    M --> U[Rule Violations]
    N --> U
    O --> U
    P --> V[Health Issues]
    Q --> V
    R --> V

    S --> W[Validation Result]
    T --> W
    U --> W
    V --> W

    W --> X{Valid?}
    X -->|Yes| Y[Continue Pipeline]
    X -->|No| Z[Return Validation Errors]
```

## 8. Performance Optimization

```mermaid
graph TD
    A[Concurrent Processing] --> B[Media Upload]
    A --> C[Platform Publishing]
    A --> D[Validation Checks]

    B --> E[Parallel CDN Uploads]
    C --> F[Rate Limited API Calls]
    D --> G[Async Conflict Detection]

    H[Caching Strategy] --> I[Platform Capabilities]
    H --> J[Account Information]
    H --> K[Media URLs]

    L[Batch Operations] --> M[Database Bulk Inserts]
    L --> N[Queue Batch Tasks]
    L --> O[CDN Batch Invalidation]

    P[Resource Pooling] --> Q[Database Connections]
    P --> R[HTTP Client Pooling]
    P --> S[Media Processing Workers]
```

## 9. Monitoring & Alerting

```mermaid
graph TD
    A[Application Metrics] --> B[Pipeline Step Duration]
    A --> C[Success/Failure Rates]
    A --> D[Queue Processing Rates]
    A --> E[Media Processing Times]

    F[Infrastructure Metrics] --> G[Database Connections]
    F --> H[Redis Memory Usage]
    F --> I[CDN Bandwidth]
    F --> J[Platform API Limits]

    K[Business Metrics] --> L[Posts Published/Day]
    K --> M[User Engagement]
    K --> N[Error Recovery Rate]
    K --> O[Bulk Operation Size]

    B --> P[Dashboard]
    C --> P
    D --> P
    E --> P
    G --> P
    H --> P
    I --> P
    J --> P
    L --> P
    M --> P
    N --> P
    O --> P

    P --> Q[Alerting Rules]
    Q --> R[Performance Degradation]
    Q --> S[Error Rate Spikes]
    Q --> T[Resource Exhaustion]
    Q --> U[Business Impact]
```</content>
<parameter name="filePath">e:\WORKSPACE\Reactjs\learnReact\api facebook\server\docs\BULK_CREATE_DIAGRAMS.md