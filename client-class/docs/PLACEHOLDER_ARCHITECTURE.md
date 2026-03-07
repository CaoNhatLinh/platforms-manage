# Kiến trúc Placeholder - Hệ thống hoàn toàn linh động

## Tổng quan

Hệ thống Placeholder đã được xây dựng lại hoàn toàn để loại bỏ dữ liệu hardcoded và cho phép người dùng tự do tạo và quản lý placeholders của riêng mình.

## Đặc điểm chính

### 1. **Không có System Placeholders**
- Trang Settings chỉ hiển thị placeholders do người dùng tự tạo
- Không còn placeholders hệ thống cứng từ backend
- Người dùng có toàn quyền kiểm soát dữ liệu

### 2. **Hai loại Placeholder**

#### **Static Placeholder**
- Giá trị cố định do người dùng nhập
- Ví dụ:
  - Key: `brand.name` → Value: `Nike`
  - Key: `promo.code` → Value: `SALE2024`
  - Key: `contact.email` → Value: `hello@example.com`

#### **Dynamic Placeholder**
- Giá trị tính toán tự động khi runtime
- Hỗ trợ các công thức:
  - `date.now` → Ngày hiện tại (DD/MM/YYYY)
  - `date.today` → Ngày hôm nay (định dạng đầy đủ)
  - `date.tomorrow` → Ngày mai
  - `time.now` → Giờ hiện tại
  - `account.name` → Tên account đang chọn
  - `account.id` → ID account
  - `user.name` → Tên người dùng
  - `random.number` → Số ngẫu nhiên (1-1000)

## Cấu trúc dữ liệu

```javascript
{
  id: "uuid",
  key: "brand.name",           // Key để sử dụng trong template
  label: "Brand Name",         // Nhãn hiển thị
  type: "static",              // "static" hoặc "dynamic"
  value: "Nike",               // Giá trị (static) hoặc công thức (dynamic)
  description: "Tên thương hiệu", // Mô tả (optional)
  createdAt: "timestamp",
  updatedAt: "timestamp"
}
```

## Cách sử dụng

### 1. **Tạo Placeholder mới**

#### Static Placeholder
1. Vào **Settings** → **Placeholders**
2. Click **Tạo Placeholder**
3. Chọn loại: **Static**
4. Nhập:
   - Key: `brand.name`
   - Label: `Brand Name`
   - Giá trị: `Nike`
   - Mô tả: `Tên thương hiệu` (optional)
5. Click **Tạo mới**

#### Dynamic Placeholder
1. Vào **Settings** → **Placeholders**
2. Click **Tạo Placeholder**
3. Chọn loại: **Dynamic** ⚡
4. Nhập:
   - Key: `current.date`
   - Label: `Current Date`
   - Công thức: Chọn `date.now` từ dropdown
   - Mô tả: `Ngày hiện tại` (optional)
5. Click **Tạo mới**

### 2. **Sử dụng trong Template**

Trong template, sử dụng placeholder bằng cách gõ `{key}`:

```
🎉 Flash Sale hôm nay {current.date}!

Thương hiệu {brand.name} giảm giá đến 50%
Mã giảm giá: {promo.code}

⏰ Chỉ còn đến {time.now}
```

Kết quả khi render:

```
🎉 Flash Sale hôm nay 06/02/2026!

Thương hiệu Nike giảm giá đến 50%
Mã giảm giá: SALE2024

⏰ Chỉ còn đến 09:30
```

### 3. **Chỉnh sửa giá trị**

- **Static**: Click vào ô giá trị để chỉnh sửa trực tiếp
- **Dynamic**: Không thể chỉnh sửa (giá trị tự động tính toán)

### 4. **Xóa Placeholder**

- Hover vào placeholder
- Click icon 🗑️ ở góc phải
- Xác nhận xóa

## Kiến trúc Technical

### Files chính

1. **Constants**
   - `src/shared/constants/placeholder.js` - Định nghĩa types và schemas
   
2. **Services**
   - `src/shared/services/placeholderService.js` - Service chính xử lý placeholders
   - `src/shared/services/dynamicResolver.js` - Xử lý tính toán giá trị động
   - `src/shared/services/placeholderPresetService.js` - API calls

3. **Components**
   - `src/modules/social/pages/PlaceholderSettings.jsx` - UI quản lý placeholders

### Flow hoạt động

```
User tạo placeholder
    ↓
PlaceholderSettings → placeholderPresetService.createPreset()
    ↓
Backend lưu vào database
    ↓
placeholderService.loadPresets() refresh cache
    ↓
User sử dụng trong template: {key}
    ↓
placeholderService.resolvePlaceholderValue()
    ↓
    ├─ Static → Trả về value trực tiếp
    └─ Dynamic → dynamicResolver.resolve() tính toán runtime
    ↓
Giá trị được inject vào content
```

## Best Practices

1. **Đặt tên Key rõ ràng**
   - ✅ `brand.name`, `promo.discount`, `contact.phone`
   - ❌ `x`, `temp`, `data1`

2. **Sử dụng Dynamic cho dữ liệu thay đổi**
   - Ngày tháng → `date.now`
   - Thời gian → `time.now`
   - Số ngẫu nhiên → `random.number`

3. **Sử dụng Static cho dữ liệu cố định**
   - Tên thương hiệu
   - Mã khuyến mãi
   - Thông tin liên hệ

4. **Thêm mô tả chi tiết**
   - Giúp team hiểu rõ mục đích sử dụng
   - Tránh tạo duplicate placeholders

## Migration từ hệ thống cũ

Nếu bạn đang sử dụng system placeholders cũ:

1. Xác định placeholders nào bạn thực sự cần
2. Tạo lại chúng trong Settings với type phù hợp
3. Cập nhật templates để sử dụng key mới
4. Test kỹ trước khi deploy

## Troubleshooting

### Placeholder không hiển thị giá trị
- Kiểm tra key có đúng format không: `{key.name}`
- Đảm bảo placeholder đã được tạo trong Settings
- Refresh cache: `placeholderService.refresh()`

### Dynamic placeholder trả về giá trị sai
- Kiểm tra công thức đã chọn đúng chưa
- Xem console log để debug
- Kiểm tra context data có đầy đủ không

### Không tạo được placeholder mới
- Kiểm tra key không trùng với placeholder đã có
- Đảm bảo key chỉ chứa chữ, số, dấu chấm và gạch dưới
- Kiểm tra kết nối backend
