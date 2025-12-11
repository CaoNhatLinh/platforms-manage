# Unified Insights Dashboard - Complete Technical Specification

**Last Updated:** December 11, 2025  
**Status:** Ready for implementation  
**Estimated Timeline:** 18 days (6 phases)  
**Feasibility:** 85% achievable with platform-specific adjustments

---

## I. Executive Summary

### Mục Tiêu
Xây dựng dashboard insights thống nhất cho cả Facebook và Instagram, với giao diện giống Meta Business Suite. Sử dụng reusable components để tối ưu code và đảm bảo tính nhất quán.

### Primary Challenge
Instagram API limitations (period support, metric availability)

### Strategy
Unified component architecture with platform-aware rendering

---

## II. Platform API Comparison

### Facebook Page Insights [Full Support]
| Feature | Status | Notes |
|---------|--------|-------|
| Period support | day, week, days_28, days_90 | Full support |
| Organic/Paid breakdown | Available | |
| Video analytics | Full support | Retention graphs |
| Reactions breakdown | Available | like, love, wow, haha, sad, angry |
| Date range | Max 90 days | |
| Requirements | 100+ page likes | |
| Data refresh | Every 24 hours | |

### Instagram Business Insights [Limited Support]
| Feature | Status | Notes |
|---------|--------|-------|
| Account metrics | **ONLY `period: 'day'`** | v22.0+ restriction |
| `profile_views` | Incompatible with week/days_28 | |
| `metric_type` param | Required | `total_value` or `time_series` |
| Organic/Paid breakdown | **Not available** | |
| Video watch time | **Not available** | |
| Reactions breakdown | **Not available** | Only total likes |
| Media insights | Available | impressions, reach, engagement |
| Demographics | Available | Requires 100+ followers |
| Date range | Max 30 days recommended | |
| Data refresh | May delay up to 48 hours | |

---

## III. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         PageInsights.jsx                                │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────┐  ┌──────────────────────────────────────┐  │
│  │ AccountSelector         │  │ DateRangePicker                      │  │
│  │ [My FB Page ▼]          │  │ [This week: Dec 7 - Dec 11, 2025 ▼] │  │
│  │ ├─ Facebook Pages       │  └──────────────────────────────────────┘  │
│  │ │  └─ My FB Page        │                                            │
│  │ └─ Instagram Accounts   │                                            │
│  │    └─ @my_ig_account    │                                            │
│  └─────────────────────────┘                                            │
├─────────────────────────────────────────────────────────────────────────┤
│  ContentOverview                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ Tabs: [All] [Posts] [Stories] [Reels] [Live]                     │   │
│  ├──────────────────────────────────────────────────────────────────┤   │
│  │ MetricsRow                                                       │   │
│  │ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐      │   │
│  │ │ Views      │ │ 3s views   │ │ Interactions│ │ Watch time │      │   │
│  │ │ 130 ↓49.2% │ │ 18 ↑200%   │ │ 38 ↑850%   │ │ 5m 49s     │      │   │
│  │ └────────────┘ └────────────┘ └────────────┘ └────────────┘      │   │
│  ├──────────────────────────────────────────────────────────────────┤   │
│  │ TrendChart                          │ ViewsBreakdown             │   │
│  │ ┌────────────────────────────────┐  │ ┌─────────────────────┐    │   │
│  │ │     60 ┤        *              │  │ │ Dec 7 - Dec 11      │    │   │
│  │ │        │      *   *            │  │ │ Total: 130 ↓49.2%   │    │   │
│  │ │     40 ┤    *       *          │  │ │ Organic: 130 ↓49.2% │    │   │
│  │ │        │  *           *        │  │ │ Ads: 0 0%           │    │   │
│  │ │     20 ┤*               *      │  │ │ Viewers: 3 0%       │    │   │
│  │ │        │                  *    │  │ └─────────────────────┘    │   │
│  │ │      0 ┼──────────────────────│  │                             │   │
│  │ │        Dec7 Dec8 Dec9 Dec10   │  │                             │   │
│  │ └────────────────────────────────┘  │                             │   │
│  └──────────────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────────────┤
│  TopContentGrid                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ [Top content by views]             [Boost content] [See all]     │   │
│  │ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐  [→]      │   │
│  │ │ thumb  │ │ thumb  │ │ thumb  │ │ thumb  │ │ thumb  │           │   │
│  │ ├────────┤ ├────────┤ ├────────┤ ├────────┤ ├────────┤           │   │
│  │ │Dec 8   │ │Dec 8   │ │Dec 9   │ │Dec 8   │ │Dec 8   │           │   │
│  │ │👁12 ❤2 │ │👁12 ❤2 │ │👁11 ❤1 │ │👁9  ❤2 │ │👁9  ❤2 │           │   │
│  │ │💬3 📤0 │ │💬2 📤0 │ │💬1 📤0 │ │💬0 📤0 │ │💬1 📤0 │           │   │
│  │ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘           │   │
│  └──────────────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────────────┤
│  ContentFormatsChart                                                    │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ [Top content formats]                           [Export ▼]       │   │
│  │ ┌────────────────┐ ┌────────────────┐ ┌────────────────┐         │   │
│  │ │Published content│ │Views           │ │Interactions    │         │   │
│  │ │-64.7% vs prev  │ │-49.2% vs prev  │ │+850% vs prev   │         │   │
│  │ ├────────────────┤ ├────────────────┤ ├────────────────┤         │   │
│  │ │Stories ████ 5  │ │Reels █████ 54  │ │Reels █████ 33  │         │   │
│  │ │Reels   █   1   │ │Photos ███  30  │ │Stories ██  5   │         │   │
│  │ └────────────────┘ └────────────────┘ └────────────────┘         │   │
│  └──────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## IV. Reusable Components

### 1. DateRangePicker
**File:** `src/features/insights/components/DateRangePicker.jsx`

```typescript
interface DateRangePickerProps {
  startDate: Date;
  endDate: Date;
  platform: 'facebook' | 'instagram';
  onChange: (range: { startDate: Date; endDate: Date }) => void;
}
```

**Presets:**
| Label | Facebook | Instagram |
|-------|----------|-----------|
| Last 7 days | ✓ | ✓ |
| Last 14 days | ✓ | ✓ |
| Last 28 days | ✓ | ✓ |
| Last 90 days | ✓ | ✗ (max 30) |
| This week | ✓ | ✓ |
| Last week | ✓ | ✓ |
| This month | ✓ | ✗ |
| Last month | ✓ | ✗ |
| Custom | ✓ | ✓ |

**Validation:**
```javascript
const validateDateRange = (start, end, platform) => {
  const maxDays = platform === 'facebook' ? 90 : 30;
  const daysDiff = Math.floor((end - start) / 86400000);
  return daysDiff <= maxDays;
};
```

---

### 2. MetricsRow
**File:** `src/features/insights/components/MetricsRow.jsx`

```typescript
interface MetricsRowProps {
  metrics: MetricItem[];
  loading?: boolean;
}

interface MetricItem {
  id: string;
  label: string;
  value: number | string;
  trend?: number;           // -49.2 (percent change)
  trendDirection?: 'up' | 'down' | 'neutral';
  selected?: boolean;
}
```

**Platform Metrics:**

| Metric | Facebook API | Instagram API | Notes |
|--------|-------------|---------------|-------|
| Views | `page_impressions` | `reach` | IG uses reach |
| 3-second views | `page_video_views` | N/A | FB only |
| 30-second views | `page_video_complete_views_30s` | N/A | FB only |
| Content interactions | `page_post_engagements` | `accounts_engaged` | |
| Watch time | `page_video_view_time` | N/A | FB only |
| Followers | `page_fans` | `follower_count` | |
| Profile views | N/A | `profile_views` | IG day only |

---

### 3. TrendChart
**File:** `src/features/insights/components/TrendChart.jsx`

```typescript
interface TrendChartProps {
  title: string;
  data: ChartDataPoint[];
  lines: LineConfig[];
  breakdown?: BreakdownConfig;
}
```

**Platform Differences:**
- **Facebook:** Multi-line (Total, Organic, Paid)
- **Instagram:** Single line (Reach only, no organic/paid breakdown)

---

### 4. TopContentGrid
**File:** `src/features/insights/components/TopContentGrid.jsx`

```typescript
interface TopContentItem {
  id: string;
  platform: 'facebook' | 'instagram';
  type: 'post' | 'photo' | 'video' | 'reel' | 'story' | 'carousel';
  thumbnail: string | null;
  caption: string | null;
  createdTime: string;
  permalink: string;
  metrics: {
    views: number;        // FB: impressions, IG: reach
    engagement: number;
    likes: number;
    comments: number;
    shares: number | null;     // FB only
    saves: number | null;      // IG only
    videoViews?: number;
    reactions?: object;        // FB only
  };
}
```

---

### 5. ContentFormatsChart
**File:** `src/features/insights/components/ContentFormatsChart.jsx`

**Content Types by Platform:**
| Type | Facebook | Instagram |
|------|----------|-----------|
| Stories | ~Approximate (insights only) | Active only (<24h) |
| Videos | ✓ | ✓ |
| Photos | ✓ | ✓ |
| Text posts | ✓ | N/A |
| Links | ✓ | N/A |
| Reels | N/A | ✓ |
| Carousels | N/A | ✓ |

---

## V. File Structure

```
client-class/src/
├── features/
│   └── insights/
│       ├── components/
│       │   ├── DateRangePicker/
│       │   │   ├── DateRangePicker.jsx
│       │   │   ├── Calendar.jsx
│       │   │   ├── PresetList.jsx
│       │   │   └── index.js
│       │   ├── MetricsRow/
│       │   │   ├── MetricsRow.jsx
│       │   │   ├── MetricCard.jsx
│       │   │   └── index.js
│       │   ├── TrendChart/
│       │   │   ├── TrendChart.jsx
│       │   │   ├── ChartLegend.jsx
│       │   │   ├── ViewsBreakdown.jsx
│       │   │   └── index.js
│       │   ├── TopContentGrid/
│       │   │   ├── TopContentGrid.jsx
│       │   │   ├── ContentCard.jsx
│       │   │   └── index.js
│       │   └── ContentFormatsChart/
│       │       ├── ContentFormatsChart.jsx
│       │       ├── FormatColumn.jsx
│       │       └── index.js
│       ├── hooks/
│       │   ├── useInsightsData.js
│       │   ├── useDateRange.js
│       │   └── usePlatformConfig.js
│       ├── utils/
│       │   ├── platformConfig.js    # Single source of truth
│       │   ├── metricsMapper.js
│       │   └── formatters.js
│       └── index.js
└── pages/
    └── PageInsights.jsx             [REFACTOR: <500 lines]

server/src/
├── handlers/
│   └── insights.handler.ts          [MODIFY]
└── services/platforms/meta/
    ├── facebook/
    │   └── insights.service.ts      [MODIFY]
    └── instagram/
        └── ig.insights.ts           [MODIFY]
```

---

## VI. Backend API

### Existing Endpoints
```
GET /api/insights/page/:accountId?period=day|week|days_28
GET /api/insights/page/:accountId/overview
```

### New Endpoints Required
```typescript
// Top content with unified response
GET /api/insights/page/:accountId/top-content
  ?since=1733443200
  &until=1733875199
  &limit=10
  &sortBy=views|engagement

// Content distribution statistics
GET /api/insights/page/:accountId/content-stats
  ?since=1733443200
  &until=1733875199
```

### Enhanced Endpoints
```typescript
// Add date range support
GET /api/insights/page/:accountId
  ?period=custom
  &since=1733443200
  &until=1733875199
```

### Instagram Aggregation Strategy (Recommended)
Since Instagram only supports `period: 'day'`, use **cached daily snapshots**:

```typescript
// Cron job: Run daily at midnight UTC
async function captureInstagramSnapshots() {
  const accounts = await getAllInstagramAccounts();
  for (const account of accounts) {
    const insights = await ig.getAccountInsights(
      account.providerId,
      account.accessToken,
      ['reach', 'accounts_engaged', 'profile_views'],
      'day'
    );
    await db.insightsSnapshots.create({
      accountId: account.id,
      platform: 'instagram_business',
      date: new Date(),
      metrics: insights
    });
  }
}

// Query aggregated data
async function getAggregatedInsights(accountId, days) {
  const snapshots = await db.insightsSnapshots.find({
    accountId,
    date: { $gte: new Date(Date.now() - days * 86400000) }
  });
  return {
    reach: sum(snapshots, 'metrics.reach'),
    accounts_engaged: sum(snapshots, 'metrics.accounts_engaged')
  };
}
```

---

## VII. Implementation Phases

### Phase 1: Platform Configuration (2 days)
- [ ] Create `platformConfig.js` with all definitions
- [ ] Define metric mappings (FB ↔ IG)
- [ ] Define feature flags per platform
- [ ] Create `usePlatformConfig` hook

### Phase 2: Backend Enhancements (3 days)
- [ ] Create `insightsSnapshots` collection
- [ ] Implement daily cron job for IG
- [ ] Add `/top-content` endpoint
- [ ] Add `/content-stats` endpoint
- [ ] Add `since/until` support

### Phase 3: Shared Components (5 days)
- [ ] DateRangePicker component
- [ ] MetricsRow component
- [ ] TrendChart component
- [ ] TopContentGrid component
- [ ] ContentFormatsChart component

### Phase 4: Data Layer (3 days)
- [ ] Create `useInsightsData` hook
- [ ] Create `useDateRange` hook
- [ ] Implement metrics normalization
- [ ] Add loading/error states

### Phase 5: Refactor PageInsights (2 days)
- [ ] Remove duplicate render methods (~700 lines)
- [ ] Replace with shared components
- [ ] Simplify to orchestrator role
- [ ] Test both platforms

### Phase 6: Testing & Polish (3 days)
- [ ] Facebook Page (100+ likes) - all date ranges
- [ ] Instagram Business (100+ followers) - max 30 days
- [ ] Edge cases (low followers, token expiration)
- [ ] Performance (page load <2s)
- [ ] Responsive design (mobile/tablet/desktop)

---

## VIII. Known Limitations

### Cannot Implement (API Restrictions)
1. Instagram organic/paid breakdown
2. Instagram 1-minute video views
3. Instagram watch time metrics
4. Instagram reactions breakdown
5. Accurate historical stories count
6. Instagram week/days_28 for `profile_views`
7. Instagram account metrics for periods other than `day`

### Workarounds Implemented
1. Use `reach` instead of `views` for IG
2. Show "30s views" instead of "1m views" for FB
3. Cache daily snapshots for IG aggregation
4. Show "Stories (~approximate)" or "Stories (active only)"
5. Hide `profile_views` when period != 'day' for IG
6. Single-line chart for IG (no organic/paid split)
7. Normalize metric names (impressions → views, reach → views)

---

## IX. Success Criteria

### Performance
- Page load < 2s (first paint)
- Chart render < 500ms
- API response < 1s (cached) / < 3s (real-time)

### Functionality
- Support 30-day range (IG) / 90-day range (FB)
- Accurate metric calculations
- Platform-specific features properly hidden/shown
- Graceful handling of API limitations

### Code Quality
- PageInsights.jsx < 500 lines (from 1775)
- 80%+ component reusability between platforms
- Single source of truth for platform config

---

## X. Dependencies

### NPM Packages
```json
{
  "recharts": "^2.x",         // Already installed
  "date-fns": "^2.x",         // Date manipulation
  "react-datepicker": "^4.x"  // Optional
}
```

### Icons (Lucide React)
- Calendar, ChevronLeft, ChevronRight
- TrendingUp, TrendingDown
- Eye, Heart, MessageCircle, Share, Bookmark
- Download, Filter

---

## XI. Notes & Considerations

1. **API Rate Limits:** Instagram API có giới hạn 200 calls/hour. Cần cache data.
2. **Time Zone:** Meta Business Suite hiển thị "Pacific Time". Cần xử lý timezone conversion.
3. **Data Availability:** Instagram chỉ có data cho 30 ngày gần nhất cho một số metrics.
4. **Previous Period Comparison:** Cần fetch 2 time ranges để tính trend %.
5. **Requirements:** Facebook 100+ page likes, Instagram 100+ followers for insights.
