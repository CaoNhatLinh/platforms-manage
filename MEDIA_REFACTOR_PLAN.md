# Kế hoạch Refactor Chi Tiết: Clean Code & Unified Media System

## 1. Mục Tiêu & Tầm Nhìn
Kế hoạch này nhắm tới việc giải quyết nợ kỹ thuật (tech debt) liên quan đến hiển thị Media và Preview bài viết.

### A. Tối ưu & Tái sử dụng `Preview` Component
Mục tiêu là biến `Preview.jsx` thành một "Smart Component" có khả năng thích ứng cao, phục vụ cho 2 ngữ cảnh chính:
1.  **Create Post Context (Creation Mode)**:
    -   Dữ liệu đầu vào: Raw input từ form (Text, File object, Link string).
    -   Trạng thái: Chưa publish, dữ liệu thay đổi liên tục.
    -   Hỗ trợ: Facebook (Standard, Reel, Story), Instagram (Feed, Reel, Story).
2.  **Post Detail Context (View Mode)**:
    -   Dữ liệu đầu vào: API response object (đã chuẩn hóa).
    -   Trạng thái: Đã publish, dữ liệu tĩnh (Read-only).
    -   Hỗ trợ: Hiển thị lại y hệt như lúc tạo, kèm theo các metrics thực tế (Views, Likes, Comments).

### B. Clean Code & Utils deduplication
Loại bỏ hoàn toàn các logic bị lặp lại nằm rải rác trong `PostCard`, `Preview`, `PostDetailModal` và các file utils.

---

## 2. Phân Tích Utils & Constants Hiện Tại

### Utils cần kiểm tra và gộp
| File hiện tại | Hàm/Logic | Vấn đề | Giải pháp |
| :--- | :--- | :--- | :--- |
| `Preview.jsx` | `getMediaSrc(file)` | Logic convert File -> Blob URL bị hardcode | Chuyển vào `mediaHelpers.js` |
| `Preview.jsx` | `isVideo(file)` | Logic check mime type bị lặp | Merge với `mediaHelpers.isVideoMedia` |
| `mediaHelpers.js`| `getDisplayMediaUrl`| Logic phức tạp, nhiều case if/else | Tối ưu hóa trong `normalizePost` (chỉ trả về list media chuẩn) |
| `PostCard.jsx` | `getPostTypeInfo` | Logic xác định loại post (Reel/Story/Photo) | Chuyển thành `getPostType(post)` trong `postHelpers.js` |
| `PageInsights` | `formatNumber` | Format K/M | Đưa vào `formatters.js` dùng chung |

### Đề xuất Constants Mới (`src/constants/postConstants.js`)
Để tránh hardcode string ('video', 'image', 'reel'...)
```javascript
export const POST_TYPES = {
    FACEBOOK_FEED: 'facebook_feed',
    FACEBOOK_REEL: 'facebook_reel',
    FACEBOOK_STORY: 'facebook_story',
    INSTAGRAM_FEED: 'instagram_feed',
    INSTAGRAM_REEL: 'instagram_reel',
    INSTAGRAM_STORY: 'instagram_story',
};

export const MEDIA_TYPES = {
    IMAGE: 'image',
    VIDEO: 'video',
    ALBUM: 'album', // Carousel
    LINK: 'link'
};
```

---

## 3. Kiến Trúc Mới cho `Preview`

Tách `Preview.jsx` khổng lồ hiện tại thành thư mục `src/features/posts/components/preview/`:

1.  **`UnifiedPreview.jsx` (Wrapper chính)**
    -   Nhận props: `data` (normalized), `platform`, `mode` ('create' | 'view').
    -   Quyết định render layout nào dựa trên `postType` (Feed vs Story/Reel).

2.  **`FeedPreviewLayout.jsx` (Facebook/Instagram Standard)**
    -   Header (User info)
    -   Content (Text content)
    -   **`MediaDisplay`** (Component dùng chung quan trọng nhất)
    -   Stats/Action Bar (Like/Comment buttons)

3.  **`ImmersivePreviewLayout.jsx` (Reel/Story)**
    -   Full height layout.
    -   Overlay controls.

4.  **`MediaDisplay.jsx`** (`src/features/posts/components/MediaDisplay.jsx`)
    -   Component "ngu" (Dumb component) chỉ nhận list media và hiển thị.
    -   Grid layout thông minh (tự chia ô 1, 2, 3, 4+).
    -   Video Player tích hợp.

---

## 4. Các Bước Thực Hiện Chi Tiết (Phases)

### Phase 1: Chuẩn hóa Utils & Data (Foundation)
*Mục đích: Xây móng vững chắc, đảm bảo dữ liệu đầu vào chuẩn xác.*
1.  **Audit Utils**: Review toàn bộ `src/utils/`, xóa hàm thừa, merge hàm trùng. Tạo `formatters.js` và `postConstants.js`.
2.  **Create `postNormalizer.js`**: Viết hàm `normalizePostInput(data, source)` để chuyển đổi cả API Data và Form Data về một cấu trúc thống nhất:
    ```javascript
    {
        author: { name, avatar },
        content: string,
        media: [{ type, url, thumbnail, aspectRatio }],
        stats: { like, comment, share }, // null nếu là mode create
        type: 'reel' | 'story' | 'feed',
        platform: 'facebook' | 'instagram'
    }
    ```
3.  **Review Phase 1**: Kiểm tra input/output của hàm normalize với các mẫu dữ liệu thực tế.

### Phase 2: Xây dựng `MediaDisplay` (Component Core)
*Mục đích: Có một component hiển thị media chuẩn để dùng ở mọi nơi.*
1.  Tạo `MediaDisplay.jsx`.
2.  Implement Logic Grid (Facebook style) và Carousel (Instagram style).
3.  Test với các case: 1 ảnh, 4 ảnh, 1 video, mix ảnh/video (nếu hỗ trợ).
4.  **Review Phase 2**: Demo component này hoạt động độc lập (có thể thay thế thử vào 1 PostCard).

### Phase 3: Refactor `PostCard.jsx`
*Mục đích: Fix lỗi hiển thị hiện tại và clean code PostCard.*
1.  Update `PostCard` dùng `postNormalizer` để lấy data.
2.  Thay thế khối render media loằng ngoằng cũ bằng `<MediaDisplay />`.
3.  **Review Phase 3**: Kiểm tra lại danh sách bài viết (Calendar/Feed), đảm bảo ảnh/video hiện lên đúng, không còn lỗi "trắng trơn".

### Phase 4: Refactor & Modularize `Preview`
*Mục đích: Tái sử dụng cho Create & Detail modal.*
1.  Tách `Preview.jsx` thành các sub-components như kiến trúc mục 3.
2.  Cập nhật `Preview` để nhận prop `mode` ('create' | 'view').
    -   Nếu `view`: Hiển thị stats thật, thời gian thật.
    -   Nếu `create`: Hiển thị "Just now", stats giả (hoặc ẩn).
3.  Update `PostDetailModal.jsx` để dùng `UnifiedPreview`.
4.  Update trang Create Post để dùng `UnifiedPreview`.

### Phase 5: Final Cleanup
1.  Xóa các file cũ, code thừa đã comment.
2.  Kiểm tra toàn bộ flow từ Tạo bài -> Xem danh sách -> Xem chi tiết.

---

## 5. Quy trình làm việc
Sau mỗi Phase, tôi sẽ dừng lại, báo cáo:
-   Những file đã thay đổi.
-   Kết quả đạt được (đã fix được gì, clean được gì).
-   Hỏi ý kiến bạn trước khi sang Phase tiếp theo.
