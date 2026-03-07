# Test Scenarios - Bulk Create, Schedule & Post Management

**Mục đích**: Checklist đầy đủ các trường hợp cần test cho hệ thống bulk create và schedule management

**Last Updated**: 2026-01-19

---

## 1. BULK CREATE - IMMEDIATE PUBLISH

### 1.1 Posts (Feed)

#### Basic Scenarios
- [ ] **TC-001**: Tạo 1 post, 1 account, text only
- [ ] **TC-002**: Tạo 1 post, 1 account, text + 1 image
- [ ] **TC-003**: Tạo 1 post, 1 account, text + multiple images (2-10)
- [ ] **TC-004**: Tạo 1 post, 1 account, text + 1 video
- [ ] **TC-005**: Tạo 1 post, multiple accounts (2-5), same platform
- [ ] **TC-006**: Tạo 1 post, multiple accounts, cross-platform (FB + IG + TikTok)

#### Media Editing
- [ ] **TC-007**: Post với image đã crop
- [ ] **TC-008**: Post với image đã apply filter
- [ ] **TC-009**: Post với platform-specific edits (FB crop khác IG)
- [ ] **TC-010**: Post với video trimming
- [ ] **TC-011**: Post với video cover image custom

#### Platform-Specific Options
- [ ] **TC-012**: Facebook - với firstComment
- [ ] **TC-013**: Facebook - với tagged location
- [ ] **TC-014**: Facebook - với product tags
- [ ] **TC-015**: Instagram - với location
- [ ] **TC-016**: Instagram - với user tags
- [ ] **TC-017**: TikTok - với hashtag challenges
- [ ] **TC-018**: TikTok - với duet/stitch enabled

#### Error Handling
- [ ] **TC-019**: Account bị expired token (mid-publish)
- [ ] **TC-020**: Account bị removed permissions (mid-publish)
- [ ] **TC-021**: Media upload failed
- [ ] **TC-022**: Platform API rate limit
- [ ] **TC-023**: Network timeout
- [ ] **TC-024**: Invalid media format
- [ ] **TC-025**: Media size quá lớn

### 1.2 Reels

#### Basic Scenarios
- [ ] **TC-030**: Tạo 1 reel, 1 account, video only
- [ ] **TC-031**: Tạo 1 reel, 1 account, video + text overlay
- [ ] **TC-032**: Tạo 1 reel, multiple accounts (FB Reels + IG Reels)
- [ ] **TC-033**: Reel với cover image custom
- [ ] **TC-034**: Reel với music/audio

#### Media Editing
- [ ] **TC-035**: Reel với video crop (9:16 aspect)
- [ ] **TC-036**: Reel với trim/cut
- [ ] **TC-037**: Reel với platform-specific edits

### 1.3 Stories

#### Basic Scenarios
- [ ] **TC-040**: Tạo 1 story, 1 account, image
- [ ] **TC-041**: Tạo 1 story, 1 account, video
- [ ] **TC-042**: Tạo multiple stories (carousel), 1 account
- [ ] **TC-043**: Stories với stickers/text overlay
- [ ] **TC-044**: Stories với links (swipe up)

---

## 2. BULK CREATE - SCHEDULE (scheduledTimes)

### 2.1 Schedule Single Time

#### Basic Scenarios
- [ ] **TC-100**: Schedule 1 post, 1 time (future), 1 account
- [ ] **TC-101**: Schedule 1 post, 1 time, multiple accounts
- [ ] **TC-102**: Schedule 1 reel, 1 time, 1 account
- [ ] **TC-103**: Schedule 1 story, 1 time, 1 account

#### Edge Cases
- [ ] **TC-104**: Schedule time trong quá khứ (should reject)
- [ ] **TC-105**: Schedule time = now (immediate publish hay reject?)
- [ ] **TC-106**: Schedule time quá xa (1 năm sau)

### 2.2 Schedule Multiple Times (scheduledTimes array)

#### Basic Scenarios
- [ ] **TC-110**: Schedule với scheduledTimes: [T1, T2, T3], 1 account
  - **Expected**: Tạo 3 posts riêng lẻ (expanded)
  - **Verify**: Mỗi post có scheduledTime riêng, KHÔNG có groupId
  
- [ ] **TC-111**: Schedule với scheduledTimes: [T1, T2], multiple accounts
  - **Expected**: 2 times × N accounts = 2N posts
  - **Verify**: Posts độc lập, không grouped

- [ ] **TC-112**: Schedule reel với multiple times
- [ ] **TC-113**: Schedule stories với multiple times

#### ScheduleGroup Creation (nếu implement)
- [ ] **TC-114**: Verify ScheduleGroup entity được tạo
- [ ] **TC-115**: Verify posts có groupId linking
- [ ] **TC-116**: Verify group.scheduleTimes match request

### 2.3 Draft Mode

- [ ] **TC-120**: Tạo draft post
- [ ] **TC-121**: Tạo draft với multiple accounts
- [ ] **TC-122**: Tạo draft reel
- [ ] **TC-123**: Convert draft → schedule
- [ ] **TC-124**: Convert draft → immediate publish
- [ ] **TC-125**: Edit draft content
- [ ] **TC-126**: Delete draft

---

## 3. SCHEDULE GROUP MANAGEMENT

### 3.1 Tạo Schedule Group (Manual API)

- [ ] **TC-200**: Create group với 1 account, 3 times
  - **Expected**: 1 group + 3 posts
  
- [ ] **TC-201**: Create group với 5 accounts, 3 times
  - **Expected**: 1 group + 15 posts (5×3)
  
- [ ] **TC-202**: Create group với content + media
- [ ] **TC-203**: Create group với firstComment
- [ ] **TC-204**: Create group với platform options

#### Validation
- [ ] **TC-205**: Max schedule times (50) enforcement
- [ ] **TC-206**: Max accounts (20) enforcement
- [ ] **TC-207**: Platform mismatch (reject)
- [ ] **TC-208**: Invalid account ID
- [ ] **TC-209**: Account không thuộc user

### 3.2 Update Schedule Group - Content

#### Update All Posts (GROUP content)
- [ ] **TC-210**: Update group content → propagate to all GROUP posts
  - **Verify**: Posts với contentSource=GROUP được update
  - **Verify**: Posts với contentSource=CUSTOM KHÔNG bị update
  
- [ ] **TC-211**: Update group mediaUrls → propagate
- [ ] **TC-212**: Update group firstComment → propagate

#### Update Options
- [ ] **TC-213**: Update với updateAllPosts=true → override CUSTOM posts
- [ ] **TC-214**: Update với updateAllPosts=false → skip CUSTOM posts

#### Exclude Published
- [ ] **TC-215**: Verify posts đã PUBLISHED không bị update
- [ ] **TC-216**: Verify posts đang PUBLISHING không bị update

### 3.3 Update Schedule Group - Schedule Times

#### Thêm Times
- [ ] **TC-220**: Add 1 time mới → tạo posts cho tất cả accounts
  - **Old**: [T1, T2]
  - **New**: [T1, T2, T3]
  - **Expected**: Tạo N posts mới (N = số accounts) cho T3
  
- [ ] **TC-221**: Add multiple times
- [ ] **TC-222**: Add time trong quá khứ (skip)

#### Xóa Times
- [ ] **TC-230**: Remove 1 time → soft delete posts
  - **Old**: [T1, T2, T3]
  - **New**: [T1, T2]
  - **Expected**: Soft delete posts scheduled at T3
  
- [ ] **TC-231**: Remove time có posts đã published (skip deletion)
- [ ] **TC-232**: Remove time có detached posts
  - **With updateDetachedSchedules=false**: Skip detached posts
  - **With updateDetachedSchedules=true**: Delete detached posts

#### Sửa Times (MODIFY - potential issue)
- [ ] **TC-240**: ⚠️ **CRITICAL**: Modify time (không add/remove)
  - **Old**: [T1: 10:00 AM, T2: 2:00 PM]
  - **New**: [T1: 12:00 PM, T2: 2:00 PM]
  - **Current Behavior**: ❌ Không update (bug)
  - **Expected**: Update posts từ 10:00 AM → 12:00 PM
  
- [ ] **TC-241**: Modify multiple times
- [ ] **TC-242**: Modify + Add cùng lúc
- [ ] **TC-243**: Modify + Remove cùng lúc

### 3.4 Add/Remove Accounts

#### Add Account
- [ ] **TC-250**: Add 1 account vào group
  - **Expected**: Clone FUTURE times only, tạo posts mới
  
- [ ] **TC-251**: Add account khi không còn future times
  - **Expected**: Reject hoặc warning
  
- [ ] **TC-252**: Add account sai platform
  - **Expected**: Reject

#### Remove Account
- [ ] **TC-260**: Remove 1 account
  - **Expected**: Soft delete posts của account đó
  
- [ ] **TC-261**: Remove last account
  - **Expected**: Archive group
  
- [ ] **TC-262**: Remove account đang có posts PUBLISHING
  - **Expected**: Reject với error message
  
- [ ] **TC-263**: Remove account có posts imminent (< 60s)
  - **Expected**: Reject

### 3.5 Pause/Resume Group

- [ ] **TC-270**: Pause group
  - **Expected**: Group status → PAUSED, posts SCHEDULED → PAUSED
  
- [ ] **TC-271**: Pause group đang có posts PUBLISHING
  - **Expected**: Reject
  
- [ ] **TC-272**: Resume paused group
  - **Expected**: Group status → ACTIVE, posts PAUSED → SCHEDULED
  
- [ ] **TC-273**: Pause → Resume → Verify cron scheduler picks up

### 3.6 Delete/Archive Group

- [ ] **TC-280**: Soft delete group
- [ ] **TC-281**: Restore deleted group
- [ ] **TC-282**: Hard delete group (sau 30 ngày)
- [ ] **TC-283**: Delete group với published posts (verify cascade)

---

## 4. INDIVIDUAL POST MANAGEMENT

### 4.1 Update Individual Post (Detach from Group)

#### Edit Content
- [ ] **TC-300**: Edit post content (thuộc group)
  - **Expected**: Mark contentSource=CUSTOM, detach from future group updates
  
- [ ] **TC-301**: Edit post mediaUrls
- [ ] **TC-302**: Edit post platform options
- [ ] **TC-303**: Edit scheduled post vs published post

#### Edit Schedule Time
- [ ] **TC-310**: ⚠️ **CRITICAL**: Edit individual post time
  - **Expected**: Mark isDetachedSchedule=true, protect from group time updates
  
- [ ] **TC-311**: Edit time của post đã detached (update time again)
- [ ] **TC-312**: Edit time thành quá khứ (immediate publish?)
- [ ] **TC-313**: Edit imminent post (< 60s to publish)

#### Platform-Specific Updates
- [ ] **TC-320**: Update Facebook-specific options (individual post)
- [ ] **TC-321**: Update Instagram-specific options
- [ ] **TC-322**: Update TikTok-specific options

### 4.2 Delete Individual Post

- [ ] **TC-330**: Delete scheduled post (soft delete)
- [ ] **TC-331**: Delete published post
- [ ] **TC-332**: Delete post đang PUBLISHING (reject?)
- [ ] **TC-333**: Delete last post in group (impact on group status?)

### 4.3 Publish Now (Override Schedule)

- [ ] **TC-340**: Publish scheduled post immediately
- [ ] **TC-341**: Verify post status changes: SCHEDULED → PUBLISHING → PUBLISHED
- [ ] **TC-342**: Publish post thuộc group (không ảnh hưởng group)

---

## 5. CALENDAR INTERACTIONS

### 5.1 Drag and Drop

#### Single Post Mode
- [ ] **TC-400**: Drag 1 post to new time
  - **Expected**: Mark isDetachedSchedule=true, update time
  
- [ ] **TC-401**: Drag post thuộc group
  - **Verify**: Post detached, group không bị ảnh hưởng
  
- [ ] **TC-402**: Drag to same day, different time
- [ ] **TC-403**: Drag to different day
- [ ] **TC-404**: Drag to past (reject)

#### Group Mode (nếu implement)
- [ ] **TC-410**: Drag 1 post trong group → update entire group's time
  - **UI**: Show confirmation "Update all X posts?"
  - **Expected**: Update group.scheduleTimes, propagate to all posts
  
- [ ] **TC-411**: Drag detached post trong group mode (chỉ update individual)

### 5.2 Calendar Display

- [ ] **TC-420**: Verify posts hiển thị đúng timezone
- [ ] **TC-421**: Verify group posts có visual indicator
- [ ] **TC-422**: Verify detached posts có visual indicator
- [ ] **TC-423**: Filter by platform
- [ ] **TC-424**: Filter by account
- [ ] **TC-425**: Filter by status (SCHEDULED, PUBLISHED, etc.)

---

## 6. RETRY & ERROR RECOVERY

### 6.1 Retry Failed Posts

- [ ] **TC-500**: Retry 1 failed post
- [ ] **TC-501**: Retry multiple failed posts
- [ ] **TC-502**: Retry với preserved editData
- [ ] **TC-503**: Retry với platformOverrides
- [ ] **TC-504**: Retry task tracking

#### Retry với EditData Preservation
- [ ] **TC-505**: ⚠️ **CRITICAL**: Bulk create failed → Retry với editData
  - **Initial**: Post với image cropped (editData: {cropX, cropY, cropWidth, cropHeight})
  - **Failed**: Token expired, post FAILED
  - **Retry**: Click retry button
  - **Expected**: 
    - editData preserved trong retry payload
    - Image upload với same crop data
    - No re-crop required
  
- [ ] **TC-506**: Retry với platform-specific editData
  - **Scenario**: FB crop khác IG crop
  - **Failed**: IG account fail
  - **Retry**: Only IG retry
  - **Expected**: IG-specific editData preserved
  
- [ ] **TC-507**: Retry reel với video trim data
  - **Initial**: Video trimmed (startTime: 5s, endTime: 20s)
  - **Failed**: Upload timeout
  - **Retry**: Preserve trim timestamps
  
- [ ] **TC-508**: Retry story với sticker positions
  - **Initial**: Stickers, text overlays với positions
  - **Failed**: Account permission revoked
  - **Retry**: Preserve all overlay data

#### Re-edit Failed Post
- [ ] **TC-509**: ⚠️ **CRITICAL**: Failed post → Re-edit → Retry
  - **Flow**:
    1. Initial bulk create với editData → FAILED
    2. User clicks "Edit" on failed post
    3. User modifies content (keep same editData)
    4. Click "Retry"
  - **Expected**: 
    - New content applied
    - Original editData preserved
    - Retry successful
  
- [ ] **TC-510**: Re-edit failed post → Change editData
  - **Flow**:
    1. Failed post has crop data
    2. Edit modal → Re-crop image
    3. Save new editData
    4. Retry
  - **Expected**:
    - OLD editData replaced
    - NEW editData used in retry
  
- [ ] **TC-511**: Re-edit → Add more media với editData
  - **Initial**: 1 image failed
  - **Re-edit**: Add 2 more images (with crops)
  - **Expected**: All 3 images với respective editData

#### Multiple Retry Cycles
- [ ] **TC-512**: Retry → Failed → Retry again
  - **Cycle 1**: Original editData preserved
  - **Cycle 2**: editData still preserved
  - **Expected**: No data loss across retries
  
- [ ] **TC-513**: Edit → Retry → Edit again → Retry
  - **Flow**: Edit A → Fail → Edit B → Fail → Edit C → Success
  - **Expected**: Final post has Edit C data

### 6.2 Token Refresh During Retry

- [ ] **TC-514**: Retry with auto token refresh
  - **Scenario**: Failed due to expired token
  - **Retry**: Auto refresh token before retry
  - **Expected**: Retry succeeds with new token
  
- [ ] **TC-515**: Token refresh failed during retry
  - **Expected**: Mark account ERROR, show reconnect action

### 6.3 EditData Edge Cases

#### Lost EditData Scenarios
- [ ] **TC-516**: ⚠️ **BUG CHECK**: Retry without editData preservation
  - **Scenario**: Check if editData accidentally dropped
  - **Expected**: Should NEVER happen - fail test if does
  
- [ ] **TC-517**: Server restart mid-retry
  - **Scenario**: Request payload includes editData
  - **Expected**: editData persisted in DB before retry

#### Platform-Specific EditData
- [ ] **TC-518**: Cross-platform retry với different crops
  - **Initial**:
    - FB: Landscape crop (16:9)
    - IG: Square crop (1:1)
  - **Failed**: Both fail
  - **Retry**: Each platform uses correct editData
  
- [ ] **TC-519**: Retry single platform trong cross-platform post
  - **Scenario**: FB succeeds, IG fails
  - **Retry**: Only IG retry với IG-specific editData

#### Media URL vs EditData
- [ ] **TC-520**: Retry với Cloudinary URL + editData
  - **Initial**: Local file uploaded → Cloudinary URL
  - **Stored**: URL + editData metadata
  - **Retry**: Use Cloudinary URL with editData
  - **Expected**: No re-upload, apply editData to existing URL
  
- [ ] **TC-521**: EditData mismatch detection
  - **Scenario**: URL references media A, editData for media B
  - **Expected**: Validation error, reject retry

### 6.4 Bulk Edit → Retry Flow

- [ ] **TC-522**: Bulk failed posts → Bulk edit → Retry all
  - **Scenario**: 5 posts failed
  - **Action**: Select all → Edit content together → Retry
  - **Expected**: 
    - New content applied to all
    - Each post's individual editData preserved
  
- [ ] **TC-523**: Partial bulk retry
  - **Scenario**: 10 failed posts
  - **Action**: Select 3 → Edit → Retry
  - **Expected**: Only 3 retried, 7 unchanged

- [ ] **TC-510**: Auto refresh expired token
- [ ] **TC-511**: Refresh failed → mark account ERROR
- [ ] **TC-512**: Publish with refreshed token

### 6.3 Ghost Task Recovery

- [ ] **TC-520**: Server restart mid-publish
  - **Expected**: Ghost tasks marked FAILED on startup
  
- [ ] **TC-521**: Verify recovery message to user

---

## 7. CRON SCHEDULER

### 7.1 Scheduled Publishing

#### Basic Flow
- [ ] **TC-600**: Cron picks up scheduled post
- [ ] **TC-601**: Publish thành công → status PUBLISHED
- [ ] **TC-602**: Publish failed → status FAILED, retry logic
- [ ] **TC-603**: Cron respects timezone

#### Group Status Update
- [ ] **TC-610**: After post published → recalculate group status
- [ ] **TC-611**: All posts published → group COMPLETED
- [ ] **TC-612**: Some posts failed → group PARTIAL

#### Edge Cases
- [ ] **TC-620**: Post paused before cron picks up (skip)
- [ ] **TC-621**: Post deleted before cron picks up (skip)
- [ ] **TC-622**: Account revoked mid-schedule (fail gracefully)

### 7.2 Notification After Publish

- [ ] **TC-630**: firstComment posted after main post
- [ ] **TC-631**: Socket notification sent to client
- [ ] **TC-632**: Email notification (nếu enable)

---

## 8. BULK VALIDATION

### 8.1 Pre-flight Validation

- [ ] **TC-700**: Validate accounts before publish
  - **Detect**: Token expired → show confirmation modal
  
- [ ] **TC-701**: Validate với all healthy accounts (fast path)
- [ ] **TC-702**: Validate với some unhealthy (safe path)
- [ ] **TC-703**: All accounts invalid → disable publish button

### 8.2 Mid-publish Error Handling

- [ ] **TC-710**: Partial success (2/5 accounts succeed)
  - **Expected**: Show summary, trigger health check for failed
  
- [ ] **TC-711**: Account removed mid-publish
  - **Expected**: Fail gracefully, update badge to DISCONNECTED

---

## 9. CROSS-PLATFORM CONSISTENCY

### 9.1 Content Adaptation

- [ ] **TC-800**: Same content to FB + IG
  - **Verify**: Content adapted correctly (hashtag limits, etc.)
  
- [ ] **TC-801**: Media crop khác nhau per platform
- [ ] **TC-802**: Platform-specific fields preserved

### 9.2 Platform Limitations

- [ ] **TC-810**: Facebook character limit (63,206)
- [ ] **TC-811**: Instagram caption limit (2,200)
- [ ] **TC-812**: TikTok video duration limit
- [ ] **TC-813**: Story duration limits

---

## 10. CONCURRENCY & RACE CONDITIONS

### 10.1 Optimistic Locking

- [ ] **TC-900**: Update group concurrently (2 users)
  - **Expected**: Version conflict detection, reject với message
  
- [ ] **TC-901**: Add account concurrently
- [ ] **TC-902**: Remove account concurrently

### 10.2 Cron vs Manual Actions

- [ ] **TC-910**: Delete post khi cron đang publish
  - **Expected**: Cron detect deleted, skip
  
- [ ] **TC-911**: Edit post khi cron đang publish
  - **Expected**: Edit queued after publish completes
  
- [ ] **TC-912**: Pause group khi cron vừa pick post
  - **Expected**: Cron skip paused posts

### 10.3 Imminent Post Protection (< 60s)

- [ ] **TC-913**: Remove account có post < 60s to publish
  - **Expected**: REJECT với error message
  
- [ ] **TC-914**: Edit group có post < 60s to publish
  - **Expected**: Cho phép, nhưng warn user
  
- [ ] **TC-915**: Delete post < 60s to publish
  - **Expected**: Confirm modal với warning

---

## 11. EDGE CASES (from SCHEDULE_GROUP_MANAGEMENT.md)

### 11.1 Group Status Transitions

- [ ] **TC-920**: Group với failed posts → edit content
  - **Expected**: Content updated, status=PARTIAL unchanged until retry
  
- [ ] **TC-921**: Group với WARNING posts → edit content
  - **Expected**: Content updated, status=WARNING unchanged
  
- [ ] **TC-922**: Group chỉ còn 1 account (valid)
  - **Expected**: Group still functional
  
- [ ] **TC-923**: Group chỉ còn 1 post (valid)
  - **Expected**: Group still functional
  
- [ ] **TC-924**: All posts published → group auto COMPLETED
  - **Expected**: recalculateGroupStatus() triggers

### 11.2 Timezone Edge Cases

- [ ] **TC-930**: DST transition (spring forward)
  - **Input**: Schedule at 2:30 AM on DST day
  - **Expected**: UTC stored correctly, no drift
  
- [ ] **TC-931**: DST transition (fall back)
  - **Input**: Schedule at 1:30 AM (duplicate hour)
  - **Expected**: UTC disambiguates
  
- [ ] **TC-932**: User timezone UTC+7 → schedule for UTC-5
  - **Expected**: Correct conversion, display in user timezone

### 11.3 Cross-Platform Campaign

- [ ] **TC-940**: Create với FB + IG accounts
  - **Expected**: 2 groups created (1 per platform)
  
- [ ] **TC-941**: Update cross-platform campaign
  - **Expected**: Update mỗi group riêng lẻ
  
- [ ] **TC-942**: Calendar view cross-platform posts
  - **Expected**: Posts từ nhiều groups hiển thị đúng

### 11.4 Soft Delete & Recovery

- [ ] **TC-950**: Soft delete group
  - **Expected**: status=ARCHIVED, deletedAt set
  
- [ ] **TC-951**: Restore deleted group (< 24h)
  - **Expected**: Success, posts restored
  
- [ ] **TC-952**: Restore deleted group (> 24h)
  - **Expected**: REJECT - recovery window expired
  
- [ ] **TC-953**: Background job hard delete (30 days)
  - **Expected**: Permanent deletion after 30 days

### 11.5 Version Conflicts

- [ ] **TC-960**: Concurrent group update (2 users)
  - **User A**: Update content
  - **User B**: Add time
  - **Expected**: VERSION_CONFLICT, show resolution modal
  
- [ ] **TC-961**: Conflict resolution - discard strategy
  - **Expected**: Reload latest version, discard local changes
  
- [ ] **TC-962**: Conflict resolution - reapply strategy
  - **Expected**: Merge local changes onto latest version

### 11.6 Add Account Edge Cases

- [ ] **TC-970**: Add account khi group chỉ có past times
  - **Expected**: REJECT với "No future times available"
  
- [ ] **TC-971**: Add account preview UI
  - **Expected**: Show "2 future posts will be created"
  - **Display**: Past/published: 3 (skipped), Future: 2 (created)
  
- [ ] **TC-972**: Add account wrong platform (FB account to IG group)
  - **Expected**: REJECT với platform mismatch error

### 11.7 Content Source Protection

- [ ] **TC-980**: Update group → verify GROUP posts updated
  - **Expected**: Only contentSource=GROUP updated
  
- [ ] **TC-981**: Update group → verify CUSTOM posts NOT updated
  - **Expected**: contentSource=CUSTOM skipped
  
- [ ] **TC-982**: Update with updateAllPosts=true
  - **Expected**: Override CUSTOM posts
  
- [ ] **TC-983**: Detached schedule posts protected
  - **Expected**: isDetachedSchedule=true skipped unless override

### 11.8 Publishing & Unlinking

- [ ] **TC-990**: Post published successfully
  - **Expected**: groupId=null (unlinked), trigger recalculate
  
- [ ] **TC-991**: Recalculate after publish
  - **Expected**: Group status updated based on remaining posts
  
- [ ] **TC-992**: Last post published → group COMPLETED
  - **Expected**: Auto status transition

---

## 12. PERFORMANCE & STRESS TEST

### 11.1 Large Bulk Operations

- [ ] **TC-1000**: Bulk create 100 posts
- [ ] **TC-1001**: Schedule group với 50 times × 20 accounts = 1000 posts
- [ ] **TC-1002**: Update group với 1000 posts
- [ ] **TC-1003**: Concurrent bulk creates (5 users)

### 11.2 Media Processing

- [ ] **TC-1010**: Upload 10 images concurrently
- [ ] **TC-1011**: Process video (large file 500MB)
- [ ] **TC-1012**: Cloudinary rate limits

---

## 12. UI/UX FLOWS

### 12.1 Task Progress Tracking

- [ ] **TC-1100**: Real-time progress updates
- [ ] **TC-1101**: Progress bar accuracy
- [ ] **TC-1102**: Individual account status display
- [ ] **TC-1103**: Error details actionable

### 12.2 Notifications

- [ ] **TC-1110**: Success notification
- [ ] **TC-1111**: Partial success notification
- [ ] **TC-1112**: Failure notification với recovery actions
- [ ] **TC-1113**: Socket real-time updates

---

## 13. EDGE CASES & GOTCHAS

### 13.1 Data Integrity

- [ ] **TC-1200**: Orphaned posts (group deleted, posts remain)
- [ ] **TC-1201**: Posts without groupId (from bulk create)
- [ ] **TC-1202**: Detached posts consistency
- [ ] **TC-1203**: contentSource flag accuracy

### 13.2 Timezone Issues

- [ ] **TC-1210**: User in UTC+7, schedule for UTC-5
- [ ] **TC-1211**: DST transitions
- [ ] **TC-1212**: Display timezone vs UTC storage

### 13.3 Media URLs

- [ ] **TC-1220**: Local file:// vs Cloudinary URLs
- [ ] **TC-1221**: Cloudinary URL expiry
- [ ] **TC-1222**: Media not found (deleted from Cloudinary)

---

## 14. MISSING FLOWS (Cần Implement)

### 14.1 Schedule Group from Bulk Create

- [ ] **TODO**: Implement ScheduleGroup creation trong BulkCreateUseCase
  - **When**: scheduledTimes.length > 1
  - **Expected**: Create group entity, link posts
  
### 14.2 Modified Times Detection

- [ ] **TODO**: Fix handleScheduleTimeChanges() để detect MODIFIED times
  - **Current**: Chỉ detect added/removed
  - **Need**: Detect time edits (10:00→12:00)

### 14.3 Calendar Drag-Drop API

- [ ] **TODO**: Implement CalendarDragUpdateUseCase
  - **Modes**: single vs group
  - **Behavior**: Detach vs update group

### 14.4 Smart Time Diff Algorithm

- [ ] **TODO**: Replace simple diff với smart matching
  - **Prevent**: DELETE + CREATE khi chỉ modify
  - **Preserve**: Post data (metrics, status)

---

## Test Priority Levels

**P0 - Critical (Must Pass)**:
- TC-001 to TC-025: Basic bulk create
- TC-100 to TC-113: Schedule basics
- TC-210 to TC-216: Group content updates
- TC-240: Modified times (known bug)
- TC-300 to TC-313: Individual post edits

**P1 - High (Should Pass)**:
- TC-220 to TC-243: Schedule time management
- TC-250 to TC-273: Account & pause management
- TC-500 to TC-522: Error recovery
- TC-600 to TC-632: Cron scheduler

**P2 - Medium (Nice to Have)**:
- TC-400 to TC-425: Calendar interactions
- TC-800 to TC-813: Cross-platform
- TC-900 to TC-912: Concurrency

**P3 - Low (Future)**:
- TC-1000+: Performance & stress
- TODO items: Missing implementations

---

**Notes**:
- ⚠️ Items marked **CRITICAL** are known issues cần fix ngay
- 🔧 TODO items cần implement trước khi test
- 📊 Metrics tracked: Success rate, error types, performance time
