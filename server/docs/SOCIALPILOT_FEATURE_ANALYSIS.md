# SocialPilot Feature Analysis & Priority Roadmap

> **Mục đích**: Phân tích toàn bộ tính năng của SocialPilot, đánh giá trạng thái và ưu tiên phát triển.  
> **Phạm vi**: Tất cả tính năng trừ Marketing Ads và Inbox.  
> **Updated**: 2026-01-15

---

## Mục lục
1. [Tổng quan trạng thái tính năng](#1-tổng-quan-trạng-thái-tính-năng)
2. [Bảng ưu tiên theo độ khó & phụ thuộc](#2-bảng-ưu-tiên-theo-độ-khó--phụ-thuộc)
3. [Chi tiết từng tính năng](#3-chi-tiết-từng-tính-năng)
4. [Roadmap đề xuất](#4-roadmap-đề-xuất)

---

## 1. Tổng quan trạng thái tính năng

### 1.1 Đã có (Implemented)

| Tính năng | Mô tả | Files chính |
|-----------|-------|-------------|
| Multi-account | Quản lý nhiều tài khoản social | `socialAccounts.routes.ts` |
| Post Scheduling | Đặt lịch đăng bài | `CronScheduler.ts`, `posts.routes.ts` |
| Content Calendar | Lịch trực quan | `calendar.routes.ts` |
| AI Text Enhancement | Rewrite, translate, hashtag | `ai.routes.ts`, `GeminiAdapter.ts` |
| AI Image Generation | Tạo ảnh từ text | `StabilityAdapter.ts` |
| Hashtag Groups | Lưu và tái sử dụng bộ thẻ | `hashtags.routes.ts` |
| Platform Filtering | Lọc theo nền tảng | `HashtagManager.jsx` |
| Save AI Hashtags | Lưu kết quả AI thành group | `BaseEditor.jsx` |
| Analytics Dashboard | Insights cơ bản | `insights.routes.ts` |
| Story/Reel Publishing | Đăng story/reel via Bulk API | `bulk.routes.ts` |
| Notifications | Thông báo real-time | `notifications.routes.ts` |
| Bulk Upload | Upload nhiều bài cùng lúc | `bulk.routes.ts` |

### 1.2 Chưa có (Missing)

| Tính năng | Mô tả | Độ khó |
|-----------|-------|--------|
| **First Comment** | Auto comment sau publish | [Icon: Zap] Dễ |
| **Repeat Post** | Đăng lặp lại theo lịch | [Icon: AlertTriangle] Trung bình |
| **Stagger Post** | Khoảng cách giữa accounts | [Icon: Zap] Dễ |
| **Hashtag Trending** | Tìm hashtag hot | [Icon: AlertTriangle] Trung bình |
| **Hashtag Analytics** | Đo hiệu quả hashtag | [Icon: Flame] Khó |
| **Content Library** | Kho media/caption | [Icon: AlertTriangle] Trung bình |
| **Team Roles** | Phân quyền nhóm | [Icon: Flame] Khó |
| **Client Approval** | Client duyệt bài | [Icon: AlertTriangle] Trung bình |
| **Draft Collaboration** | Cộng tác chỉnh draft | [Icon: Flame] Khó |
| **Canva Integration** | Thiết kế trong app | [Icon: Flame] Khó |
| **RSS Auto-share** | Tự đăng từ blog | [Icon: AlertTriangle] Trung bình |

---

## 2. Bảng ưu tiên theo độ khó & phụ thuộc

### Ma trận ưu tiên

| Tính năng | Độ khó | Phụ thuộc | Điểm ưu tiên | Thứ tự |
|-----------|--------|-----------|--------------|--------|
| **First Comment** | Dễ (1) | Không | **Cao** | **#1** |
| **Stagger Post** | Dễ (1) | Không | Cao | **#2** |
| **Repeat Post** | TB (2) | Không | **Cao** | **#3** |
| **Content Library** | TB (2) | Không | Trung bình | #4 |
| **Hashtag Trending** | TB (2) | API bên thứ 3 | Trung bình | #5 |
| **Client Approval** | TB (2) | Team Roles (nếu có) | Trung bình | #6 |
| **RSS Auto-share** | TB (2) | Không | Thấp | #7 |
| **Hashtag Analytics** | Khó (3) | Phải track qua insights | Trung bình | #8 |
| **Team Roles** | Khó (3) | Schema DB lớn | Thấp | #9 |
| **Draft Collaboration** | Khó (3) | Team Roles | Thấp | #10 |
| **Canva Integration** | Khó (3) | Canva API | Thấp | #11 |

### Giải thích độ khó

| Level | Tiêu chí |
|-------|----------|
| **Dễ (1)** | < 2 ngày, thay đổi nhỏ, không phụ thuộc |
| **Trung bình (2)** | 2-5 ngày, cần thêm API/schema |
| **Khó (3)** | > 5 ngày, thay đổi architecture hoặc cần API bên ngoài phức tạp |

---

## 3. Chi tiết từng tính năng

### 3.1 First Comment [Priority #1]

**Mô tả**: Tự động đăng comment đầu tiên ngay sau khi bài được publish.

**Độ khó**: Dễ (1-2 ngày)

**Lý do ưu tiên cao**:
- Không phụ thuộc tính năng khác
- Tái sử dụng workflow publish hiện tại
- API Facebook/Instagram đã hỗ trợ sẵn

**Thay đổi cần thiết**:
- Thêm field `firstComment` vào Post entity
- Thêm UI input trong Editor
- Gọi API comment sau khi publish thành công

**Platforms hỗ trợ**: Facebook, Instagram (Business), LinkedIn

---

### 3.2 Stagger Post [Priority #2]

**Mô tả**: Đặt khoảng cách thời gian giữa các account khi đăng cùng 1 bài lên nhiều nơi.

**Độ khó**: Dễ (1-2 ngày)

**Thay đổi cần thiết**:
- Thêm field `staggerMinutes` vào Post
- Chỉnh CronScheduler tính thời gian offset cho mỗi account
- UI: Dropdown chọn khoảng cách (15m, 30m, 1h, 2h, 4h)

---

### 3.3 Repeat Post [Priority #3]

**Mô tả**: Lặp lại 1 bài đăng nhiều lần theo tần suất.

**Độ khó**: Trung bình (3-4 ngày)

**Thay đổi cần thiết**:
- Thêm fields: `repeatFrequency`, `repeatUntil`, `parentPostId`
- Khi tạo post repeat → tạo nhiều scheduled posts con
- Hoặc: CronScheduler tự động tạo bản sao khi publish xong

**Platforms**: Tất cả

---

### 3.4 Content Library [Priority #4]

**Mô tả**: Kho lưu trữ media, caption, posts tái sử dụng.

**Độ khó**: Trung bình (4-5 ngày)

**Thay đổi cần thiết**:
- Collection mới: `content_library`
- CRUD endpoints
- UI: Tab riêng trong Editor để browse library
- Upload/import media

---

### 3.5 Hashtag Trending [Priority #5]

**Mô tả**: Tìm hashtag đang hot theo niche/keyword.

**Độ khó**: Trung bình (2-3 ngày)

**Phụ thuộc**: API bên thứ 3 (RiteTag, Hashtagify, hoặc scrape Instagram)

**Thay đổi cần thiết**:
- Tích hợp API trending
- Tab "Trending" trong HashtagManager
- Cache kết quả để tiết kiệm quota

---

## 4. Roadmap đề xuất

### Phase 1: Quick Wins (1-2 tuần)
1. ✅ Hashtag Groups - DONE
2. ✅ Save AI Hashtags - DONE  
3. [Icon: ArrowRight] **First Comment** - NEXT
4. [Icon: Clock] Stagger Post

### Phase 2: Core Enhancements (2-4 tuần)
5. Repeat Post
6. Content Library
7. Hashtag Trending

### Phase 3: Advanced (1-2 tháng)
8. Client Approval
9. Hashtag Analytics
10. RSS Auto-share

### Phase 4: Enterprise (3+ tháng)
11. Team Roles & Permissions
12. Draft Collaboration
13. Canva Integration

---

## Tài liệu tham khảo

- [SocialPilot Official](https://socialpilot.co)
- [SocialPilot Help Center](https://help.socialpilot.co)
- FIRST_COMMENT_FLOW.md (xem file riêng)
