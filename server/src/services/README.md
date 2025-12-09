# Cấu trúc thư mục Services

## 📁 `services/platforms/`
**Mục đích**: Chứa logic xử lý cho các nền tảng mạng xã hội

### Files chính:
- **`publisher.service.ts`**: Đăng bài lên nhiều nền tảng (Facebook, Instagram, Google)
- **`postsAggregator.service.ts`**: Lấy và tổng hợp posts từ tất cả nền tảng với lọc/phân trang

### Thư mục con:
### Thư mục con:
- **`meta/`**: 
  - **`common/`**: Shared logic (errors, api config) cho cả FB & IG
  - **`facebook/`**: Facebook Graph API services (`common.ts`, `posts.service.ts`...)
  
- **`instagram/`**: Instagram Business API services (Sẽ move vào `meta/instagram` sau)
- **`google/`**: Google Business Profile API services
  
- **`instagram/`**: Instagram Business API services
- **`google/`**: Google Business Profile API services

---

## 📁 `services/core/` (CÓ THỂ XÓA)
**Lưu ý**: Thư mục này chứa pattern phức tạp (Adapter, Orchestrator) không cần thiết vì đã có `publisher.service.ts` đơn giản hơn.

Các files:
- `platform.adapter.ts` - Interface pattern cho adapters
- `postOrchestrator.service.ts` - Orchestrator phức tạp
- `tokenManager.service.ts` - Token refresh logic (CẦN GIỮ)

**Khuyến nghị**: Giữ lại `tokenManager.service.ts`, xóa 2 file còn lại

---

## 📁 `services/helpers/`
**Mục đích**: Các helper functions tái sử dụng

- `singlePostFetcher.ts` - Lấy 1 post cụ thể theo platform

---

## 📁 `services/adapters/` (CÓ THỂ XÓA)
**Lưu ý**: Các adapter này dùng cho pattern phức tạp trong `core/`, không cần nếu xóa `core/`

---

## 🎯 Tóm tắt quyết định:

### ✅ PHẢI GIỮ:
- `platforms/` - Logic chính cho tất cả platforms
- `platforms/facebook/common.ts` - Được dùng bởi nhiều service
- `platforms/facebook/index.ts` - Entry point quan trọng
- `helpers/` - Tái sử dụng tốt
- `core/tokenManager.service.ts` - Xử lý token refresh

### ❌ CÓ THỂ XÓA:
- `core/platform.adapter.ts` 
- `core/postOrchestrator.service.ts`
- `adapters/` (toàn bộ thư mục)

### 📝 Lý do tổ chức lại:
1. **publisher.service.ts** và **postsAggregator.service.ts** là services chung cho nhiều platform → Để trong `platforms/`
2. **common.ts** vẫn cần vì 4 Facebook services đang import
3. **index.ts** vẫn cần vì là entry point export facebookService
4. Xóa pattern phức tạp không cần thiết (Adapter/Orchestrator)
