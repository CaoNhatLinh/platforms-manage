# Kế hoạch Triển khai Instagram Insights
**Instagram API with Facebook Login**

## 📋 Tổng quan

Kế hoạch này triển khai tính năng insights (phân tích) cho Instagram, tuân thủ đúng kiến trúc clean architecture hiện tại của backend và client, tích hợp với hệ thống insights đã có cho Facebook Pages.

## 🎯 Mục tiêu

1. **Insights cấp tài khoản** - Metrics profile, tăng trưởng follower, reach, impressions
2. **Insights cấp media** - Hiệu suất bài đăng/Reel/Story
3. **Phân tích đối tượng** - Nhân khẩu học, xu hướng tăng trưởng, mức độ tương tác
4. **Giao diện thống nhất** - Mở rộng component PageInsights hiện tại để hỗ trợ Instagram

---

## 📊 Các Metrics Instagram Insights API

### 1. Insights Tài khoản (IG User)

**Endpoint:** `GET /{ig-user-id}/insights`

**Metrics chính:**

| Metric | Period | Mô tả | Yêu cầu Followers |
|--------|--------|-------|-------------------|
| `impressions` | day, week, days_28 | Tổng lượt xem nội dung | Bất kỳ |
| `reach` | day, week, days_28 | Số tài khoản duy nhất xem nội dung | Bất kỳ |
| `profile_views` | day, week, days_28 | Lượt xem profile | Bất kỳ |
| `follower_count` | day | Số follower hiện tại | Bất kỳ |
| `website_clicks` | day | Nhấp vào link website | 100+ |
| `audience_gender_age` | lifetime | Phân bố giới tính/độ tuổi | 100+ |
| `audience_country` | lifetime | Quốc gia hàng đầu | 100+ |
| `online_followers` | lifetime | Follower online theo giờ | 100+ |

### 2. Insights Media (Bài đăng)

**Metrics theo loại media:**

#### IMAGE / CAROUSEL / VIDEO
- `engagement` - Tổng tương tác (likes + comments + saves)
- `impressions` - Tổng lượt xem
- `reach` - Số tài khoản tiếp cận
- `saved` - Lượt lưu
- `likes`, `comments`, `shares`
- `total_interactions` - Tổng tương tác

#### REELS
- `plays` - Số lượt phát
- `reach`, `likes`, `comments`, `shares`, `saved`
- `total_interactions`

#### STORY
- `impressions`, `reach`
- `exits` - Swipe-away
- `replies`, `taps_forward`, `taps_back`

---

## 🏗️ Kiến trúc Backend

### Phase 1: Service Layer

#### File cần tạo/sửa:

**1. `server/src/types/instagram.types.ts`** (Mới)
```typescript
export interface InstagramAccountInsights {
  impressions: number;
  reach: number;
  profileViews: number;
  followerCount: number;
  websiteClicks?: number;
}

export interface InstagramAccountInfo {
  id: string;
  username: string;
  followersCount: number;
  mediaCount: number;
  // ...
}

export interface InstagramMediaWithInsights {
  id: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REELS';
  insights: {
    engagement?: number;
    impressions?: number;
    reach?: number;
    // ...
  };
}
```

**2. `server/src/services/platforms/meta/instagram/ig.insights.ts`** (Mở rộng)

Thêm các methods mới:
- ✅ `getMediaInsights()` - Đã có, giữ nguyên
- ✅ `getStoryWithInsights()` - Đã có, giữ nguyên
- ➕ `getAccountInsights()` - Metrics tài khoản
- ➕ `getAccountInfo()` - Thông tin profile
- ➕ `getRecentMediaWithInsights()` - Media gần đây kèm insights
- ➕ `getAudienceDemographics()` - Nhân khẩu học (cần 100+ followers)
- ➕ `getFollowerGrowth()` - Dữ liệu time-series follower

### Phase 2: Handler Layer

**File:** `server/src/handlers/insights.handler.ts`

Thêm methods mới:
- `getInstagramAccountInsights()` - Insights tổng quan với trends
- `getInstagramAccountOverview()` - Dữ liệu dashboard đầy đủ
- `getInstagramMediaInsights()` - Insights cho 1 media

### Phase 3: Controller Layer

**File:** `server/src/controllers/features/insights/insights.controller.ts`

Sửa các methods hiện có để hỗ trợ Instagram:
- `getPageInsights()` - Thêm logic cho Instagram
- `getPageOverview()` - Thêm logic cho Instagram
- `getPostInsights()` - Thêm hỗ trợ Instagram media

Thêm method mới:
- `getInstagramAudienceDemographics()` - Endpoint riêng cho demographics

### Phase 4: Routes

**File:** `server/src/routes/insights.routes.ts`

Thêm route mới:
```typescript
router.get('/instagram/:accountId/audience', 
  insightsController.getInstagramAudienceDemographics
);
```

---

## 🎨 Kiến trúc Frontend

### Phase 5: Client Services

**File:** `client-class/src/common/services/insightsService.js`

**Không cần sửa!** Các methods hiện tại đã platform-agnostic:
- ✅ `getPageOverview(accountId)` - Hoạt động cho cả FB và IG
- ✅ `getPageInsights(accountId, period)` - Hoạt động cho cả FB và IG
- ✅ `getPostInsights(postId, accountId)` - Hoạt động cho cả FB và IG

Tùy chọn thêm:
```javascript
getInstagramAudience: async (accountId) => {
  const response = await api.get(`/api/insights/instagram/${accountId}/audience`);
  return response.data;
}
```

### Phase 6: UI Components

**File:** `client-class/src/pages/PageInsights.jsx`

**Thay đổi chính:**

1. **Phát hiện platform từ account data**
```jsx
this.state = {
  platform: null, // 'facebook' | 'instagram'
  // ...
}
```

2. **Tab điều kiện theo platform**
- Instagram: Overview, Media, Audience
- Facebook: Overview, Posts, Stories, Audience

3. **Labels theo platform**
- Instagram: "Followers" thay vì "Page Likes"
- Instagram: "Accounts Reached" thay vì "Reach"

4. **Charts riêng cho Instagram**
- Follower Growth Chart (AreaChart)
- Reach vs Impressions (BarChart)
- Gender & Age Distribution (BarChart)
- Top Countries (Progress bars)
- Online Followers by Hour (LineChart)

5. **Instagram Media Grid** (Posts/Media tab)
```jsx
renderInstagramMediaGrid = () => {
  // Grid 3 cột hiển thị media với insights summary
  // Click vào media để xem chi tiết
}
```

6. **Audience Demographics** (Audience tab)
```jsx
renderInstagramAudience = () => {
  // Gender/Age chart
  // Top Countries list
  // Online Followers timeline
  // Warning nếu < 100 followers
}
```

---

## 📋 Checklist Triển khai

### Backend

#### Service Layer
- [ ] Tạo `server/src/types/instagram.types.ts` với các interfaces
- [ ] Mở rộng `ig.insights.ts` với 5 methods mới
- [ ] Update `instagram/index.ts` export methods

#### Handler Layer
- [ ] Thêm `getInstagramAccountInsights()` vào `insights.handler.ts`
- [ ] Thêm `getInstagramAccountOverview()`
- [ ] Thêm `getInstagramMediaInsights()`

#### Controller Layer
- [ ] Sửa `getPageInsights()` hỗ trợ Instagram
- [ ] Sửa `getPageOverview()` hỗ trợ Instagram
- [ ] Sửa `getPostInsights()` hỗ trợ Instagram media
- [ ] Thêm `getInstagramAudienceDemographics()` mới

#### Routes
- [ ] Thêm route `/api/insights/instagram/:accountId/audience`

### Frontend

#### Services
- [ ] (Tùy chọn) Thêm `getInstagramAudience()` vào `insightsService.js`

#### Components
- [ ] Thêm state `platform` vào `PageInsights.jsx`
- [ ] Tạo `getTabs()` cho tabs theo platform
- [ ] Update `MetricCard` với labels theo platform
- [ ] Thêm `renderInstagramCharts()` - Charts riêng IG
- [ ] Thêm `renderInstagramMediaGrid()` - Grid media
- [ ] Thêm `renderInstagramAudience()` - Demographics
- [ ] Thêm helper `parseGenderAgeData()`
- [ ] Update `render()` với conditional rendering

#### Testing
- [ ] Test Instagram insights page
- [ ] Test Facebook insights page (đảm bảo không bị ảnh hưởng)
- [ ] Test chuyển đổi giữa FB và IG accounts
- [ ] Test charts render đúng cho cả 2 platforms
- [ ] Test audience demographics (100+ followers)
- [ ] Test xử lý graceful cho < 100 followers

---

## 🧪 Chiến lược Testing

### Backend Testing
1. **Unit Tests** - Test service methods
2. **Integration Tests** - Test API endpoints
3. **Manual Tests** - Postman với Instagram Business Account thật

### Frontend Testing
1. **Visual Testing** - Kiểm tra giao diện
2. **Cross-Platform Testing** - Chuyển đổi FB/IG
3. **Edge Cases** - No media, < 100 followers, API errors

---

## ⚠️ Lưu ý quan trọng

### Giới hạn API
1. **Yêu cầu Followers**
   - Audience demographics cần 100+ followers
   - Xử lý gracefully với thông báo rõ ràng

2. **Lưu trữ dữ liệu**
   - Metrics chỉ lưu 90 ngày
   - Không query được insights > 90 ngày

3. **Rate Limits**
   - Tôn trọng Facebook Graph API rate limits
   - Implement caching khi cần
   - Dùng batch requests khi fetch nhiều media

4. **Stories Insights**
   - Stories chỉ available 24h sau khi đăng
   - Sau 24h, story biến mất và insights không còn
   - Xử lý expired story gracefully

### Yêu cầu Access
- **Access Level:** Advanced Access nếu phục vụ accounts không phải của bạn
- **Permissions:** `instagram_basic`, `instagram_manage_insights`
- **Account Type:** Instagram Business hoặc Creator (không phải Personal)

---

## 📚 Tài liệu tham khảo

- [Instagram Insights API Documentation](https://developers.facebook.com/docs/instagram-platform/insights/)
- [IG User Reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user)
- [IG Media Reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media)

---

**Phiên bản:** 1.0  
**Cập nhật:** 11/12/2024  
**Trạng thái:** Sẵn sàng triển khai
