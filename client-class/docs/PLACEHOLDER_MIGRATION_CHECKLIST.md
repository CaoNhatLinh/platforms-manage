# Checklist: Thay đổi Backend & Frontend cho Placeholder System

## [Icon: Server] Backend Changes Required

### 1. **Entity PlaceholderPreset - CẦN CẬP NHẬT**

**File**: `server/src/domain/entities/PlaceholderPreset.ts`

**Thay đổi cần thiết**:

```typescript
// HIỆN TẠI
export interface PlaceholderPresetData {
    userId: string;
    key: string;
    label: string;
    category: string;
    type: 'text' | 'number' | 'date' | 'time';  // ❌ CŨ
    sampleValue: string;
    description?: string | null;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// CẦN THAY ĐỔI THÀNH
export interface PlaceholderPresetData {
    userId: string;
    key: string;
    label: string;
    category: string;
    type: 'static' | 'dynamic';  // ✅ MỚI - Hỗ trợ static/dynamic
    sampleValue: string;
    description?: string | null;
    isSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
}
```

**Lý do**: 
- Frontend giờ phân biệt placeholder theo `static` (giá trị cố định) và `dynamic` (tính toán runtime)
- Type cũ `'text' | 'number' | 'date' | 'time'` không còn phù hợp với kiến trúc mới

### 2. **Validation Rules - CẦN CẬP NHẬT**

**File**: `server/src/application/use-cases/placeholder-presets/CreatePlaceholderPresetUseCase.ts`

**Thêm validation cho dynamic placeholders**:

```typescript
// Validate dynamic type values
if (type === 'dynamic') {
    const validDynamicTypes = [
        'date.now', 'date.today', 'date.tomorrow',
        'time.now',
        'account.name', 'account.id',
        'user.name',
        'random.number'
    ];
    
    if (!validDynamicTypes.includes(sampleValue)) {
        throw new Error(`Invalid dynamic type: ${sampleValue}`);
    }
}
```

### 3. **Migration Script - CẦN TẠO**

**File mới**: `server/src/migrations/migrate-placeholder-types.ts`

```typescript
/**
 * Migration: Chuyển đổi type cũ sang type mới
 * 
 * Mapping:
 * - 'text' → 'static'
 * - 'number' → 'static'
 * - 'date' → 'dynamic' (với sampleValue = 'date.now')
 * - 'time' → 'dynamic' (với sampleValue = 'time.now')
 */
```

### 4. **API Response - ĐÃ TƯƠNG THÍCH ✅**

Backend hiện tại đã trả về đúng format mà frontend cần:
- `id`, `key`, `label`, `category`, `type`, `sampleValue`, `description`, `isSystem`
- Chỉ cần đảm bảo `type` field được cập nhật đúng

---

## [Icon: Code] Frontend Changes Status

### 1. **PlaceholderService - ĐÃ CẬP NHẬT ✅**

**File**: `client-class/src/shared/services/placeholderService.js`

**Đã thêm**:
- Import `dynamicResolver` và `PLACEHOLDER_TYPES`
- Method `resolvePlaceholderValue()` giờ hỗ trợ cả static và dynamic
- Tương thích ngược với legacy code

### 2. **PlaceholderSettings - ĐÃ REFACTOR HOÀN TOÀN ✅**

**File**: `client-class/src/modules/social/pages/PlaceholderSettings.jsx`

**Đã thay đổi**:
- Chỉ hiển thị custom placeholders (filter `!p.isSystem`)
- UI tạo mới với 2 loại: Static / Dynamic
- Dropdown chọn công thức cho Dynamic placeholders
- Icon Lightning Bolt để phân biệt Dynamic

### 3. **PlaceholderPicker - CẦN KIỂM TRA**

**File**: `client-class/src/shared/components/ui/PlaceholderPicker.jsx`

**Trạng thái**: ✅ **ĐÃ TƯƠNG THÍCH**

Component này sử dụng `placeholderService.getSuggestions()` để lấy danh sách placeholders.
Vì `placeholderService` đã được cập nhật, PlaceholderPicker sẽ tự động hiển thị cả static và dynamic placeholders.

**Cải tiến đề xuất** (Optional):
- Thêm icon Lightning Bolt cho dynamic placeholders
- Hiển thị badge "Dynamic" hoặc "Static"

```jsx
// Trong render của item
{item.type === 'dynamic' && (
    <HiOutlineLightningBolt className="w-3 h-3 text-indigo-500" />
)}
```

### 4. **Text Editors - CẦN KIỂM TRA**

Cần kiểm tra các component sử dụng PlaceholderPicker:

#### a. **TemplateCreator** - ĐÃ TÍCH HỢP ✅

**File**: `client-class/src/modules/social/features/library/components/features/components/TemplateCreator.jsx`

**Dòng 305**: Đã sử dụng `<PlaceholderPicker />`

**Trạng thái**: ✅ Tự động tương thích vì sử dụng PlaceholderPicker

#### b. **TemplateForm** - CẦN KIỂM TRA

**File**: `client-class/src/modules/social/features/library/components/features/components/TemplateForm.jsx`

**Cần kiểm tra**:
- Có sử dụng PlaceholderPicker không?
- Có xử lý placeholder replacement không?

#### c. **Composer/PostForm** - CẦN KIỂM TRA

**Cần tìm và kiểm tra**:
- Component tạo/edit post
- Component first comment
- Bất kỳ text editor nào cho phép nhập content

---

## [Icon: CheckCircle] Summary - Những gì CẦN LÀM

### Backend (Priority: HIGH)

1. **Cập nhật Entity PlaceholderPreset**
   - [ ] Thay đổi type từ `'text' | 'number' | 'date' | 'time'` → `'static' | 'dynamic'`
   - [ ] Update TypeScript interfaces
   - [ ] Update validation rules

2. **Tạo Migration Script**
   - [ ] Viết script chuyển đổi data cũ sang format mới
   - [ ] Test trên staging environment
   - [ ] Run migration trên production

3. **Update API Documentation**
   - [ ] Cập nhật Swagger/API docs với type mới
   - [ ] Thêm examples cho dynamic placeholders

### Frontend (Priority: MEDIUM)

1. **Kiểm tra Text Editors**
   - [ ] TemplateForm.jsx - Xác nhận tích hợp PlaceholderPicker
   - [ ] Composer/PostForm - Tìm và kiểm tra
   - [ ] FirstComment editor - Kiểm tra

2. **Cải tiến PlaceholderPicker** (Optional)
   - [ ] Thêm visual indicator cho dynamic placeholders
   - [ ] Thêm tooltip giải thích công thức
   - [ ] Group placeholders theo type (Static/Dynamic)

3. **Testing**
   - [ ] Test tạo static placeholder
   - [ ] Test tạo dynamic placeholder
   - [ ] Test sử dụng trong template
   - [ ] Test preview/render với dynamic values

---

## [Icon: Beaker] Testing Checklist

### Backend Testing

```bash
# 1. Test create static placeholder
POST /api/placeholder-presets
{
  "key": "brand.name",
  "label": "Brand Name",
  "type": "static",
  "sampleValue": "Nike",
  "category": "custom"
}

# 2. Test create dynamic placeholder
POST /api/placeholder-presets
{
  "key": "current.date",
  "label": "Current Date",
  "type": "dynamic",
  "sampleValue": "date.now",
  "category": "custom"
}

# 3. Test get all placeholders
GET /api/placeholder-presets
# Expect: Trả về cả static và dynamic placeholders
```

### Frontend Testing

1. **Settings Page**
   - [ ] Tạo static placeholder → Hiển thị đúng
   - [ ] Tạo dynamic placeholder → Hiển thị icon Lightning
   - [ ] Edit static value → Lưu thành công
   - [ ] Delete placeholder → Xóa thành công

2. **PlaceholderPicker**
   - [ ] Mở picker → Hiển thị đầy đủ placeholders
   - [ ] Search → Filter đúng
   - [ ] Click placeholder → Insert vào editor

3. **Template/Post Content**
   - [ ] Nhập `{brand.name}` → Preview hiển thị "Nike"
   - [ ] Nhập `{current.date}` → Preview hiển thị ngày hiện tại
   - [ ] Publish post → Content được replace đúng

---

## [Icon: AlertTriangle] Breaking Changes

### Đối với data cũ

**Vấn đề**: Placeholders cũ có type `'text'`, `'number'`, `'date'`, `'time'`

**Giải pháp**:
1. Run migration script để convert
2. Hoặc thêm backward compatibility:

```typescript
// Backend
const normalizeType = (oldType: string): 'static' | 'dynamic' => {
    if (oldType === 'date' || oldType === 'time') return 'dynamic';
    return 'static';
};
```

### Đối với API consumers

**Thông báo**: Nếu có external apps/services sử dụng API placeholder:
- Cần update để handle type mới
- Hoặc maintain backward compatibility trong 1 khoảng thời gian

---

## [Icon: Rocket] Deployment Plan

1. **Phase 1: Backend Update**
   - Deploy backend changes
   - Run migration script
   - Verify data integrity

2. **Phase 2: Frontend Update**
   - Deploy frontend changes
   - Monitor for errors
   - Rollback plan ready

3. **Phase 3: Cleanup**
   - Remove legacy code
   - Update documentation
   - Train users on new features

---

## [Icon: QuestionMarkCircle] FAQ

**Q: Placeholders cũ có bị mất không?**
A: Không. Migration script sẽ convert type cũ sang type mới tự động.

**Q: Dynamic placeholders có cache không?**
A: Không. Giá trị được tính toán mỗi lần render để đảm bảo luôn up-to-date.

**Q: Có thể tạo custom dynamic formula không?**
A: Hiện tại chưa. Cần extend `DYNAMIC_VALUE_TYPES` trong constants và `dynamicResolver`.

**Q: PlaceholderPicker có cần update không?**
A: Không bắt buộc. Component đã tương thích. Chỉ cần update nếu muốn thêm visual indicators.
