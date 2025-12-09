# Kế hoạch Kiểm tra và Hoàn thiện Hệ thống API & UI

## 1. Danh sách API Backend Cần Kiểm Tra

Cần đảm bảo các endpoint sau đã tồn tại và hoạt động đúng:

### Posts (Standard & Reels)
- [ ] `POST   /api/posts` (Tạo bài viết/Reel mới)
- [ ] `GET    /api/posts` (Lấy danh sách bài viết)
- [ ] `GET    /api/posts/:id` (Chi tiết bài viết)
- [ ] `PATCH  /api/posts/:id` (Cập nhật nội dung bài viết)
- [ ] `DELETE /api/posts/:id` (Xóa bài viết)
- [ ] `POST   /api/posts/bulk-import-reels` (Bulk Import Reels)
- [ ] `POST   /api/posts/update-facebook-post` (Cập nhật bài viết FB)

### Scheduling (Posts)
- [ ] `GET    /api/posts/scheduled` (Lấy danh sách bài đang lên lịch)
- [ ] `PUT    /api/posts/scheduled/:id` (Cập nhật bài viết đang lên lịch)
- [ ] `DELETE /api/posts/scheduled/:id` (Xóa bài viết đang lên lịch)
- [ ] `PATCH  /api/posts/:id/schedule` (Chỉ cập nhật thời gian lên lịch)

### Drafts (Posts)
- [ ] `GET    /api/posts/drafts` (Lấy danh sách nháp)
- [ ] `GET    /api/posts/drafts?type=reel` (Lấy drafts theo loại)
- [ ] `POST   /api/posts/drafts` (Tạo nháp mới)
- [ ] `PUT    /api/posts/drafts/:id` (Cập nhật nháp)
- [ ] `DELETE /api/posts/drafts/:id` (Xóa nháp)

### Stories
- [ ] `POST   /api/stories` (Tạo Story mới)
- [ ] `GET    /api/stories` (Lấy danh sách Stories)
- [ ] `GET    /api/stories/:id` (Chi tiết Story)
- [ ] `DELETE /api/stories/:id` (Xóa Story)
- [ ] `POST   /api/stories/publish` (Publish Stories)

### Scheduling (Stories)
- [ ] `GET    /api/stories/scheduled` (Lấy danh sách story đang lên lịch)
- [ ] `PUT    /api/stories/scheduled/:id` (Cập nhật story đang lên lịch)
- [ ] `DELETE /api/stories/scheduled/:id` (Xóa story đang lên lịch)
- [ ] `PATCH  /api/stories/:id/schedule` (Cập nhật lịch đăng story)

### Drafts (Stories)
- [ ] `GET    /api/stories/drafts` (Lấy danh sách story nháp)
- [ ] `POST   /api/stories/drafts` (Tạo story nháp mới)
- [ ] `PUT    /api/stories/drafts/:id` (Cập nhật story nháp)
- [ ] `DELETE /api/stories/drafts/:id` (Xóa story nháp)

### Calendar
- [ ] `GET    /api/calendar` (Lấy dữ liệu calendar theo tháng)
- [ ] `GET    /api/calendar?month=12&year=2024` (Filter theo tháng/năm)

### Accounts (Quản lý tài khoản kết nối)
- [ ] `GET    /api/accounts` (Lấy danh sách tài khoản đã kết nối)
- [ ] `POST   /api/accounts/facebook/connect` (Kết nối tài khoản Facebook)
- [ ] `POST   /api/accounts/instagram/connect` (Kết nối tài khoản Instagram)
- [ ] `POST   /api/accounts/google/connect` (Kết nối tài khoản Google Business)
- [ ] `DELETE /api/accounts/:id` (Ngắt kết nối tài khoản)
- [ ] `POST   /api/accounts/:id/refresh` (Refresh token tài khoản)

### Media Upload
- [ ] `POST   /api/upload` (Upload media lên Cloudinary)
- [ ] `DELETE /api/upload/:publicId` (Xóa media từ Cloudinary)

### AI Features
- [ ] `POST   /api/ai/enhance` (AI enhance text)
- [ ] `POST   /api/ai/hashtags` (AI generate hashtags)
- [ ] `POST   /api/ai/caption` (AI suggest caption)

---

## 2. Các Quy Tắc & Tính Năng Cần Thực Hiện/Kiểm Tra

### A. Authentication & Authorization
- [ ] **Middleware Auth:** Tất cả API (trừ login/register) phải qua middleware xác thực JWT.
- [ ] **User Isolation:** User chỉ thao tác được với data của chính họ (kiểm tra `userId` trước khi CRUD).
- [ ] **Token Refresh:** Xử lý refresh token khi access token hết hạn.
- [ ] **Error Response:** Token invalid/expired trả về status 401.

### B. Quản lý Draft (Nháp)
- [ ] **Hệ thống Draft:** Backend hỗ trợ lưu draft cho cả 3 loại: Standard Post, Reel, Story.
- [ ] **Query Filter:** API drafts hỗ trợ filter theo:
    - `type` (post, reel, story)
    - `userId` (chỉ lấy drafts của user hiện tại)
- [ ] **UI Filter:** Khi vào trang Create của từng loại, bấm nút "Drafts" chỉ hiện draft của **đúng loại đó** và **đúng người dùng**.
- [ ] **Auto-save Draft:** Tự động lưu draft sau mỗi 30 giây khi có thay đổi (optional).

### C. Quản lý Lịch Đăng (Scheduling)
- [ ] **Tạo Lịch:**
    - Validate thời gian >= now + 10 phút (Post/Reel)
    - Validate thời gian >= now + 20 phút (Story)
    - Validate thời gian <= now + 29 ngày (Giới hạn API FB)
- [ ] **Sửa Lịch (Update Time):**
    - Facebook (API chính chủ): Gọi API update `scheduled_publish_time`
    - Instagram (qua Firebase/Cron): Update thời gian trong DB/Firebase
- [ ] **Xóa Lịch:**
    - Xóa trong DB
    - Hủy job/cron nếu có
    - Facebook: Gọi API delete scheduled post
- [ ] **Cleanup sau khi đăng:** Sau khi Worker đăng thành công, **phải xóa** node tương ứng trên Firebase.

### D. Calendar (Lịch hiển thị)
- [ ] **Hiển thị đầy đủ:** Grid calendar hiển thị: Standard Post, Reel, và Story.
- [ ] **Phân biệt loại:**
    - Post: Màu xanh dương
    - Reel: Màu tím
    - Story: Màu cam/vàng (có icon riêng)
- [ ] **Trạng thái:**
    - Scheduled: Viền đứt nét
    - Published: Viền liền nét
    - Draft: Màu nhạt/opacity thấp
- [ ] **Drag & Drop (Kéo thả):**
    - Hỗ trợ kéo card sang ngày/giờ khác
    - **Rule Validation:**
        - **Max:** Không quá 29 ngày kể từ hiện tại
        - **Min (Post/Reel):** Tối thiểu 10 phút kể từ hiện tại
        - **Min (Story):** Tối thiểu 20 phút kể từ hiện tại
- [ ] **Click Detail:** Click vào card hiển thị modal chi tiết bài viết.

### E. Bulk Import (Reels)
- [ ] **Giao diện:** Danh sách (Table/Grid) các video đã chọn.
- [ ] **Tùy chỉnh từng dòng:** Mỗi dòng (video) cho phép chỉnh:
    - Schedule Time (hoặc để trống để đăng ngay/draft)
    - Save as Draft (checkbox)
    - Title/Description riêng
- [ ] **Group Setting:** Checkbox chọn nhiều dòng, apply chung setting.
- [ ] **Validation:**
    - Chỉ accept file video (mp4, mov, webm)
    - File size <= 1GB
    - Duration: 3 giây - 15 phút

### F. Edit Mode (Chỉnh sửa bài đã lên lịch)
- [ ] **Không được đổi:**
    - Media (Video/Ảnh)
    - Tài khoản (Facebook/Instagram)
    - Tab (Loại bài)
- [ ] **Được đổi:**
    - Content (với Standard Post)
    - Title/Description (với Reel)
    - Schedule Time (Thời gian đăng)
- [ ] **Validation:**
    - Không cho xóa bài đã **Published** từ UI
    - Không cho edit bài đã **Published**

### G. Media Upload (Cloudinary)
- [ ] **Validate File Type:**
    - Image: jpg, jpeg, png, gif, webp
    - Video: mp4, mov, webm, avi
- [ ] **Validate File Size:**
    - Image: <= 10MB
    - Video: <= 1GB (Cloudinary limit)
- [ ] **Upload Flow:**
    - Client upload trực tiếp lên Cloudinary
    - Trả về URL và public_id
    - Lưu URL vào database
- [ ] **Cleanup:** Xóa media trên Cloudinary khi xóa post (optional).

### H. Platform-specific Rules

#### Facebook
- [ ] **Character Limit:** 63,206 ký tự
- [ ] **Image:** Tối đa 80 ảnh/post
- [ ] **Video:** Tối đa 4GB, duration <= 240 phút
- [ ] **Scheduled Post:** 10 phút - 29 ngày từ hiện tại
- [ ] **Link Preview:** Tự động generate preview cho link

#### Instagram
- [ ] **Yêu cầu bắt buộc:** Phải có ít nhất 1 media (image/video)
- [ ] **Caption Limit:** 2,200 ký tự
- [ ] **Hashtag Limit:** 30 hashtags
- [ ] **Image Ratio:** 4:5 đến 1.91:1
- [ ] **Reel Duration:** 15 giây - 15 phút
- [ ] **Carousel:** Tối đa 10 ảnh/video

#### Google Business
- [ ] **Post Types:** What's New, Event, Offer
- [ ] **Character Limit:** 1,500 ký tự
- [ ] **Image Required:** Khuyến nghị có ảnh
- [ ] **Call-to-Action:** Hỗ trợ CTA buttons

### I. Error Handling
- [ ] **Error Response Format:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      { "field": "content", "message": "Content is required" }
    ]
  }
}
```
- [ ] **HTTP Status Codes:**
    - 200: Success
    - 201: Created
    - 400: Bad Request (Validation Error)
    - 401: Unauthorized
    - 403: Forbidden
    - 404: Not Found
    - 500: Internal Server Error
- [ ] **Logging:** Log errors với stack trace (development), log message only (production).

### J. Accounts Management
- [ ] **Connect Flow:**
    - OAuth redirect to Facebook/Google
    - Callback xử lý token
    - Lưu access_token và refresh_token vào DB
- [ ] **Disconnect Flow:**
    - Revoke token (optional)
    - Xóa account khỏi DB
    - Cleanup related data (optional)
- [ ] **Token Refresh:**
    - Facebook: Long-lived token (60 ngày)
    - Instagram: Qua Facebook token
    - Google: Refresh token khi access token hết hạn
- [ ] **Token Expiry Warning:** Thông báo user khi token sắp hết hạn.

---

## 3. Kế hoạch Thực hiện (Next Steps)

### Phase 1: Backend Review & Fix
1. [ ] Soát lại toàn bộ Controller/Service xem đã có đủ các hàm xử lý.
2. [ ] Test thử luồng lưu draft và query draft theo `type` và `userId`.
3. [ ] Viết/Kiểm tra logic update schedule time (validate Rules 10p/20p/29 ngày).
4. [ ] Chuẩn hóa error response format.

### Phase 2: Calendar & Scheduling
5. [ ] Bổ sung hiển thị Story trên Calendar.
6. [ ] Implement Drag & Drop update time với validation.
7. [ ] Test luồng xóa/sửa scheduled posts.

### Phase 3: UI Improvements
8. [ ] Refactor Bulk Import UI để hỗ trợ Group Setting.
9. [ ] Thêm validation warnings cho Instagram (yêu cầu media).
10. [ ] Cải thiện Edit Mode với các restrictions.

### Phase 4: Token & Account Management
11. [ ] Implement token refresh flow.
12. [ ] Thêm thông báo token expiry.
13. [ ] Test connect/disconnect accounts.

---

## 4. Notes & Considerations

### API Rate Limits
- **Facebook:** 200 calls/user/hour
- **Instagram:** 200 calls/user/hour
- **Google Business:** 10,000 calls/day

### Caching Strategy
- [ ] Cache account info (5 phút)
- [ ] Cache calendar data (1 phút)
- [ ] Invalidate cache sau mỗi CRUD operation

### Webhook Integration (Future)
- [ ] Facebook Webhooks cho realtime updates
- [ ] Notification khi post published/failed
