# Kế Hoạch Chi Tiết: Post Detail Modal

## Tổng Quan

Khi click vào card post, hiển thị modal chi tiết với thông tin thống kê dựa trên loại bài post.

### Các Loại Post Được Hỗ Trợ

| # | Loại | Platform | API Source | Lưu ý |
|---|------|----------|------------|-------|
| 1 | FB Post (Photo/Video/Link) | Facebook | Graph API | Bao gồm cả Reels |
| 2 | IG Post (Photo/Video/Carousel) | Instagram | Graph API | Feed posts |
| 3 | IG Reels | Instagram | Graph API | Reels-specific metrics |
| 4 | FB Schedule | Facebook | **Firebase** | KHÔNG gọi API - lấy từ DB |
| 5 | IG Schedule | Instagram | **Firebase** | KHÔNG gọi API - lấy từ DB |
| 6 | FB Story | Facebook | Graph API | Metrics hạn chế |
| 7 | IG Story | Instagram | Graph API | Metrics chỉ có 24h |

---

## Phần 1: Tài Liệu API Reference

### 1.1 Facebook Post Insights (Graph API)

**Endpoint:** `GET /{post-id}/insights`

**Metrics Có Sẵn:**

| Metric | Mô tả | Giá trị trả về |
|--------|-------|----------------|
| `post_impressions` | Tổng số lần hiển thị | number |
| `post_impressions_unique` | Reach - số người xem unique | number |
| `post_engaged_users` | Số người tương tác | number |
| `post_clicks` | Số click vào post | number |
| `post_reactions_by_type_total` | Reactions theo loại | object `{like: n, love: n, ...}` |

**Reactions Types:** `like`, `love`, `wow`, `haha`, `sad`, `angry`

**Permissions cần thiết:**
- `pages_read_engagement`
- `read_insights`

**Ví dụ Response:**
```json
{
  "data": [
    {
      "name": "post_impressions",
      "values": [{ "value": 1234 }]
    },
    {
      "name": "post_reactions_by_type_total",
      "values": [{ "value": { "like": 50, "love": 20, "wow": 5 }}]
    }
  ]
}
```

---

### 1.2 Facebook Reels Insights (Graph API)

**Endpoint:** `GET /{video-id}/video_insights`

**Metrics Đặc Biệt cho Reels:**

| Metric | Mô tả |
|--------|-------|
| `total_video_views` | Tổng lượt xem (>3s) |
| `total_video_views_unique` | Unique viewers |
| `total_video_avg_time_watched` | Thời gian xem trung bình (ms) |
| `total_video_complete_views` | Số lần xem hết video |
| `blue_reels_play_count` | Số lần play reel |
| `post_video_retention_graph` | Retention % theo thời điểm |

**Engagement Metrics:**
- `likes`, `comments`, `shares` từ edge `/{reel-id}?fields=likes.summary(true),comments.summary(true),shares`

---

### 1.3 Instagram Media Insights (Graph API)

**Endpoint:** `GET /{media-id}/insights`

**Metrics theo Media Type:**

#### Photo/Video Posts:
| Metric | Mô tả |
|--------|-------|
| `reach` | Unique accounts đã xem |
| `impressions` | Tổng số lần hiển thị (deprecated sau April 2025) |
| `engagement` | Likes + Comments + Shares + Saves |
| `saved` | Số lần save |
| `likes` | Số likes |
| `comments` | Số comments |
| `shares` | Số shares |

#### Reels-Specific Metrics:
| Metric | Mô tả |
|--------|-------|
| `reach` | Unique viewers |
| `plays` | Số lần play |
| `likes` | Likes |
| `comments` | Comments |
| `shares` | Shares |
| `saved` | Saves |
| `total_interactions` | Tổng tương tác |
| `ig_reels_avg_watch_time` | Thời gian xem TB (ms) |
| `ig_reels_video_view_total_time` | Tổng thời gian xem |

**Permissions:**
- `instagram_basic`
- `instagram_manage_insights`

---

### 1.4 Instagram Story Insights (Graph API)

**Endpoint:** `GET /{story-media-id}/insights`

**[Icon: AlertTriangle] LƯU Ý: Story metrics CHỈ có sẵn trong 24 giờ!**

| Metric | Mô tả |
|--------|-------|
| `reach` | Unique accounts đã xem |
| `impressions` | Tổng lần hiển thị |
| `exits` | Số lần thoát story |
| `replies` | Số replies (không gồm EU/Japan) |
| `taps_forward` | Số lần tap chuyển tiếp |
| `taps_back` | Số lần tap quay lại |

**Best Practice:** Set up webhook cho `story_insights` để lưu trước khi hết hạn 24h.

---

### 1.5 Facebook Story Insights

**Endpoint:** `GET /{story-id}`

**Fields có sẵn:**
- `post_id`
- `status`
- `creation_time`
- `media_type`
- `url`

**[Icon: Info] LƯU Ý:** Facebook Story metrics khá hạn chế so với Instagram Story.

---

## Phần 2: Kế Hoạch Giao Diện (UI Design)

### 2.1 Layout Tổng Quan Modal

```
+------------------------------------------------------------------+
|  [Icon: X] Close                                        [Share]  |
+------------------------------------------------------------------+
|  +----------------+  +---------------------------------------+   |
|  |                |  |  POST INFO SECTION                    |   |
|  |    MEDIA       |  |  - Avatar + Account Name              |   |
|  |    PREVIEW     |  |  - Post Date + Type Badge             |   |
|  |                |  |  - Caption (expandable)               |   |
|  |    (Image/     |  +---------------------------------------+   |
|  |    Video/      |  |  ENGAGEMENT SECTION                   |   |
|  |    Carousel)   |  |  [Icon: Heart] Likes    [Icon: MessageCircle] Comments |
|  |                |  |  [Icon: Share2] Shares  [Icon: Bookmark] Saves     |
|  +----------------+  +---------------------------------------+   |
|                      |  INSIGHTS SECTION (Platform-specific) |   |
|                      |  ...metrics cards...                  |   |
|                      +---------------------------------------+   |
+------------------------------------------------------------------+
|  ACTION BAR: [View on Platform] [Edit] [Delete]                  |
+------------------------------------------------------------------+
```

---

### 2.2 Component Breakdown

#### A. Modal Header
```jsx
<ModalHeader>
  <PostTypeLabel type="reel|post|story" platform="facebook|instagram" />
  <CloseButton />
</ModalHeader>
```

#### B. Media Preview Section
- **Photo:** Single image với zoom on hover
- **Video/Reel:** Video player với controls
- **Carousel:** Swipeable gallery với dots indicator
- **Story:** Vertical preview với progress bar mockup

#### C. Post Info Section
```jsx
<PostInfo>
  <AccountAvatar src={avatar} />
  <AccountName>{name}</AccountName>
  <PostDate>{formatDate(created_time)}</PostDate>
  <TypeBadge type={postType} />
  <Caption expandable>{caption}</Caption>
</PostInfo>
```

#### D. Engagement Metrics Card
```jsx
<EngagementCard>
  <MetricItem icon="Heart" label="Likes" value={likes} />
  <MetricItem icon="MessageCircle" label="Comments" value={comments} />
  <MetricItem icon="Share2" label="Shares" value={shares} />
  <MetricItem icon="Bookmark" label="Saves" value={saves} /> {/* IG only */}
</EngagementCard>
```

#### E. Platform-Specific Insights Section

##### Facebook Post Insights:
```jsx
<InsightsSection platform="facebook">
  <InsightCard icon="Eye" title="Impressions" value={impressions} />
  <InsightCard icon="Users" title="Reach" value={reach} />
  <InsightCard icon="MousePointer" title="Clicks" value={clicks} />
  <InsightCard icon="TrendingUp" title="Engaged Users" value={engaged} />
  <ReactionsBreakdown data={reactions} />
</InsightsSection>
```

##### Instagram Post Insights:
```jsx
<InsightsSection platform="instagram">
  <InsightCard icon="Eye" title="Views" value={views} />
  <InsightCard icon="Users" title="Reach" value={reach} />
  <InsightCard icon="Bookmark" title="Saves" value={saves} />
  <InsightCard icon="Activity" title="Engagement" value={engagement} />
</InsightsSection>
```

##### Reels Insights (Both Platforms):
```jsx
<InsightsSection type="reel">
  <InsightCard icon="Play" title="Plays" value={plays} />
  <InsightCard icon="Users" title="Reach" value={reach} />
  <InsightCard icon="Clock" title="Avg Watch Time" value={formatTime(avgWatchTime)} />
  <InsightCard icon="Percent" title="Retention" value={`${retention}%`} />
  <RetentionGraph data={retentionData} />
</InsightsSection>
```

##### Story Insights:
```jsx
<InsightsSection type="story">
  <InsightCard icon="Eye" title="Impressions" value={impressions} />
  <InsightCard icon="Users" title="Reach" value={reach} />
  <InsightCard icon="ArrowRight" title="Taps Forward" value={tapsForward} />
  <InsightCard icon="ArrowLeft" title="Taps Back" value={tapsBack} />
  <InsightCard icon="LogOut" title="Exits" value={exits} />
  <InsightCard icon="MessageCircle" title="Replies" value={replies} />
</InsightsSection>
```

##### Scheduled Post (Firebase - No API):
```jsx
<ScheduledInfo>
  <ScheduledBadge>
    <Icon name="Calendar" />
    Scheduled for {formatDateTime(scheduledTime)}
  </ScheduledBadge>
  <TargetPlatforms platforms={targetPlatforms} />
  <NoInsightsMessage>
    [Icon: Info] Insights will be available after the post is published.
  </NoInsightsMessage>
</ScheduledInfo>
```

---

### 2.3 Responsive Design

```css
/* Desktop: Side-by-side layout */
@media (min-width: 768px) {
  .modal-content {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
  }
}

/* Mobile: Stacked layout */
@media (max-width: 767px) {
  .modal-content {
    display: flex;
    flex-direction: column;
  }
  .media-preview {
    max-height: 50vh;
  }
}
```

---

## Phần 3: Backend API Design

### 3.1 New Endpoints Cần Tạo

#### A. Get Post Detail with Insights
```
GET /api/posts/:id/detail
```

**Response:**
```typescript
interface PostDetailResponse {
  success: boolean;
  data: {
    // Base post data
    id: string;
    platform: 'facebook' | 'instagram';
    type: 'post' | 'reel' | 'story' | 'scheduled';
    content: string;
    mediaUrl: string;
    mediaUrls?: string[];
    thumbnailUrl?: string;
    createdAt: string;
    
    // Account info
    account: {
      id: string;
      name: string;
      avatarUrl: string;
    };
    
    // Engagement (always available for published)
    engagement: {
      likes: number;
      comments: number;
      shares: number;
      saves?: number; // Instagram only
    };
    
    // Insights (platform-specific)
    insights?: {
      impressions?: number;
      reach?: number;
      clicks?: number;
      engagedUsers?: number;
      reactions?: {
        like: number;
        love: number;
        wow: number;
        haha: number;
        sad: number;
        angry: number;
      };
      // Reel-specific
      plays?: number;
      avgWatchTime?: number;
      retention?: number[];
      // Story-specific
      tapsForward?: number;
      tapsBack?: number;
      exits?: number;
      replies?: number;
    };
    
    // For scheduled posts
    scheduled?: {
      scheduledTime: string;
      targetPlatforms: string[];
      status: 'pending' | 'processing' | 'failed';
    };
    
    permalinkUrl: string;
  };
}
```

---

### 3.2 Service Layer Updates

#### A. Facebook Posts Service (Bổ sung)

```typescript
// server/src/services/platforms/facebook/posts.service.ts

// EXISTING: getPostInsights 
// ADD: getReelInsights
getReelInsights: async (videoId: string, accessToken: string) => {
    const metrics = [
        'total_video_views',
        'total_video_views_unique', 
        'total_video_avg_time_watched',
        'total_video_complete_views',
        'blue_reels_play_count'
    ].join(',');

    const response = await axios.get(`${BASE_URL}/${videoId}/video_insights`, {
        params: { access_token: accessToken, metric: metrics }
    });
    return parseInsightsResponse(response.data);
}
```

#### B. Instagram Service (Bổ sung)

```typescript
// server/src/services/platforms/instagram/instagram.service.ts

// ADD: getMediaInsights
getMediaInsights: async (mediaId: string, accessToken: string, mediaType: string) => {
    // Metrics khác nhau tùy loại media
    let metrics = ['reach', 'saved'];
    
    if (mediaType === 'REELS') {
        metrics = ['reach', 'plays', 'likes', 'comments', 'shares', 'saved', 
                   'ig_reels_avg_watch_time', 'total_interactions'];
    } else if (mediaType === 'STORY') {
        metrics = ['reach', 'impressions', 'exits', 'replies', 'taps_forward', 'taps_back'];
    } else {
        metrics = ['reach', 'impressions', 'engagement', 'saved'];
    }

    const response = await axios.get(`${BASE_URL}/${mediaId}/insights`, {
        params: {
            access_token: accessToken,
            metric: metrics.join(',')
        }
    });
    return parseInsightsResponse(response.data);
}
```

---

### 3.3 Controller Implementation

```typescript
// server/src/controllers/posts/posts.controller.ts

getPostDetail: async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.uid;
    
    // 1. Xác định loại post từ ID prefix
    const postType = getPostType(id); // fb_xxx, ig_xxx, story_xxx, schedule_xxx
    
    // 2. Nếu là scheduled post -> lấy từ Firebase
    if (postType === 'scheduled') {
        const scheduledPost = await postsRepository.getScheduledPost(id);
        return res.json({ success: true, data: formatScheduledPost(scheduledPost) });
    }
    
    // 3. Nếu là published post -> gọi platform API
    const accounts = await socialAccountsService.getUserSocialAccounts(userId);
    
    let postData, insights;
    
    if (postType.startsWith('fb')) {
        postData = await facebookService.getPost(realId, accessToken);
        insights = await facebookService.getPostInsights(realId, accessToken);
    } else if (postType.startsWith('ig')) {
        postData = await instagramService.getInstagramPost(realId, accessToken);
        insights = await instagramService.getMediaInsights(realId, accessToken, postData.media_type);
    }
    
    return res.json({
        success: true,
        data: {
            ...formatPostData(postData),
            insights: formatInsights(insights)
        }
    });
}
```

---

## Phần 4: Frontend Implementation

### 4.1 Component Structure

```
src/features/posts/components/
├── detail/
│   ├── PostDetailModal.jsx          # Main modal container
│   ├── PostDetailSkeleton.jsx       # Loading state
│   ├── MediaPreview.jsx             # Image/Video/Carousel viewer
│   ├── PostInfo.jsx                 # Account + Caption section
│   ├── EngagementMetrics.jsx        # Likes/Comments/Shares
│   ├── InsightsSection.jsx          # Platform-specific insights
│   │   ├── FacebookPostInsights.jsx
│   │   ├── InstagramPostInsights.jsx
│   │   ├── ReelInsights.jsx
│   │   ├── StoryInsights.jsx
│   │   └── ScheduledPostInfo.jsx
│   ├── ReactionsBreakdown.jsx       # Facebook reactions pie chart
│   ├── RetentionGraph.jsx           # Video retention chart
│   └── PostActions.jsx              # View/Edit/Delete buttons
├── PostCard.jsx                      # Existing (add onClick handler)
└── ...
```

### 4.2 State Management

```jsx
// hooks/usePostDetail.js
const usePostDetail = (postId) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!postId) return;
        
        const fetchDetail = async () => {
            try {
                setLoading(true);
                const response = await postsService.getPostDetail(postId);
                setData(response.data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        
        fetchDetail();
    }, [postId]);

    return { data, loading, error };
};
```

### 4.3 Service Layer (Client)

```javascript
// services/postsService.js
export const postsService = {
    // ... existing methods
    
    getPostDetail: async (postId) => {
        const response = await api.get(`/posts/${postId}/detail`);
        return response.data;
    }
};
```

---

## Phần 5: Implementation Checklist

### Phase 1: Backend [Icon: Server]
- [ ] Thêm `getReelInsights` vào `facebook/posts.service.ts`
- [ ] Thêm `getMediaInsights` vào `instagram.service.ts`
- [ ] Thêm `getStoryInsights` vào `instagram.service.ts`
- [ ] Tạo endpoint `GET /posts/:id/detail` trong `posts.controller.ts`
- [ ] Thêm route vào `posts.routes.ts`
- [ ] Test với Postman/Thunder Client

### Phase 2: Frontend Components [Icon: Layout]
- [ ] Tạo `PostDetailModal.jsx` (main container)
- [ ] Tạo `MediaPreview.jsx` với support Image/Video/Carousel
- [ ] Tạo `PostInfo.jsx`
- [ ] Tạo `EngagementMetrics.jsx` 
- [ ] Tạo `InsightsSection.jsx` với conditional rendering

### Phase 3: Platform-Specific Insights [Icon: BarChart3]
- [ ] Tạo `FacebookPostInsights.jsx`
- [ ] Tạo `InstagramPostInsights.jsx`
- [ ] Tạo `ReelInsights.jsx` (shared between FB/IG)
- [ ] Tạo `StoryInsights.jsx`
- [ ] Tạo `ScheduledPostInfo.jsx`

### Phase 4: Advanced Features [Icon: Sparkles]
- [ ] Tạo `ReactionsBreakdown.jsx` (Pie chart)
- [ ] Tạo `RetentionGraph.jsx` (Line chart)
- [ ] Implement caching cho insights (LRU cache 5 phút)
- [ ] Add loading skeleton `PostDetailSkeleton.jsx`

### Phase 5: Integration [Icon: Link]
- [ ] Update `PostCard.jsx` với onClick handler
- [ ] Update `CalendarPostCard.jsx` (nếu có)
- [ ] Tạo `usePostDetail.js` hook
- [ ] Update `postsService.js` 

### Phase 6: Polish [Icon: Wand2]
- [ ] Responsive design testing
- [ ] Error boundary cho modal
- [ ] Empty state cho metrics không có sẵn
- [ ] Animation cho modal open/close

---

## Phần 6: Lưu Ý Quan Trọng

### [Icon: AlertTriangle] API Limitations

1. **Facebook Insights**: Chỉ có cho Pages với >100 likes. Dữ liệu delay 24-48h.

2. **Instagram Story Insights**: CHỈ có trong 24 giờ đầu. Cần webhook để lưu lại.

3. **Rate Limits**: 
   - Facebook: 200 calls/hour/user
   - Instagram: 200 calls/hour/user
   
4. **Deprecated Metrics**: 
   - `impressions` cho Instagram media sau July 2024 sẽ deprecated (April 2025)
   - Cần migrate sang `views` metric

### [Icon: Shield] Permissions Required

```javascript
const REQUIRED_PERMISSIONS = {
  facebook: [
    'pages_show_list',
    'pages_read_engagement',
    'read_insights',
    'pages_manage_posts'
  ],
  instagram: [
    'instagram_basic',
    'instagram_manage_insights'
  ]
};
```

### [Icon: Database] Data Không Gọi API

Cho **FB Schedule** và **IG Schedule**:
- Dữ liệu được lưu trong Firebase Firestore
- Collection: `scheduledPosts`
- Không có insights (chưa publish)
- Chỉ hiển thị: scheduled time, target platforms, content preview

---

## Phần 7: References

### Official Documentation Links

1. **Facebook Graph API - Post Insights**
   - https://developers.facebook.com/docs/graph-api/reference/insights

2. **Facebook Graph API - Video Insights**
   - https://developers.facebook.com/docs/graph-api/reference/video/video_insights

3. **Instagram Graph API - Media Insights**
   - https://developers.facebook.com/docs/instagram-platform/reference/ig-media/insights

4. **Instagram Graph API - IG User Insights**
   - https://developers.facebook.com/docs/instagram-platform/reference/ig-user/insights

5. **Meta API Changelog (Deprecations)**
   - https://developers.facebook.com/docs/graph-api/changelog

---

*Tài liệu được tạo: 2025-12-09*
*Version: 1.0*
