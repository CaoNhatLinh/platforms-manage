# Backend & Frontend Integration - UPDATED

## [Icon: CheckCircle] Giải pháp Production-Grade (Không cần Migration)

### Cách tiếp cận

**KHÔNG tạo migration script** - Vi phạm nguyên tắc Clean Architecture.

**SỬ DỤNG**: Backward compatibility trong Entity layer để tự động normalize data khi read/write.

---

## [Icon: Server] Backend Changes

### 1. Entity PlaceholderPreset - ĐÃ CẬP NHẬT ✅

**File**: `server/src/domain/entities/PlaceholderPreset.ts`

**Thay đổi**:

```typescript
// Type definitions - Hỗ trợ cả old và new
export type PlaceholderTypeOld = 'text' | 'number' | 'date' | 'time';
export type PlaceholderTypeNew = 'static' | 'dynamic';
export type PlaceholderType = PlaceholderTypeOld | PlaceholderTypeNew;

// Tự động normalize khi read từ database
const normalizeType = (type: PlaceholderType): PlaceholderTypeNew => {
    switch (type) {
        case 'date':
        case 'time':
            return 'dynamic';
        case 'text':
        case 'number':
        case 'static':
            return 'static';
        case 'dynamic':
            return 'dynamic';
        default:
            return 'static';
    }
};

// Entity luôn sử dụng normalized type
export class PlaceholderPreset {
    private constructor(
        // ...
        public readonly type: PlaceholderTypeNew, // Luôn là 'static' | 'dynamic'
        // ...
    ) { }

    static fromPersistence(id: string, data: PlaceholderPresetData): PlaceholderPreset {
        // Tự động normalize khi read
        const normalizedType = normalizeType(data.type);
        const normalizedValue = normalizeSampleValue(data.type, data.sampleValue);
        // ...
    }
}
```

**Lợi ích**:
- Data cũ (type = 'text', 'date', etc.) tự động convert khi read
- Data mới (type = 'static', 'dynamic') hoạt động bình thường
- Không cần migration script
- Không cần downtime
- Production-safe

### 2. Use Case - ĐÃ CẬP NHẬT ✅

**File**: `server/src/application/use-cases/placeholder-presets/CreatePlaceholderPresetUseCase.ts`

**Thay đổi**:

```typescript
// Validation cho dynamic formulas
const VALID_DYNAMIC_FORMULAS = [
    'date.now', 'date.today', 'date.tomorrow',
    'time.now',
    'account.name', 'account.id',
    'user.name',
    'random.number'
];

// Validate khi tạo mới
if (type === 'dynamic' && !VALID_DYNAMIC_FORMULAS.includes(input.sampleValue)) {
    throw new Error(`Invalid dynamic formula: ${input.sampleValue}`);
}
```

### 3. API Endpoints - KHÔNG CẦN THAY ĐỔI ✅

- Endpoints giữ nguyên
- Request/Response format giữ nguyên
- Chỉ có internal logic thay đổi

---

## [Icon: Code] Frontend Changes

### 1. Core Services - ĐÃ CẬP NHẬT ✅

#### PlaceholderService
- Đã import `dynamicResolver` và `PLACEHOLDER_TYPES`
- Method `resolvePlaceholderValue()` hỗ trợ cả static và dynamic
- Tương thích ngược với legacy code

#### DynamicResolver
- Service mới xử lý tính toán runtime
- Hỗ trợ 8 loại công thức dynamic

### 2. UI Components - ĐÃ CẬP NHẬT ✅

#### PlaceholderSettings
- Chỉ hiển thị custom placeholders (filter `!p.isSystem`)
- UI tạo mới với 2 loại: Static / Dynamic
- Dropdown chọn công thức cho Dynamic
- Icon Lightning Bolt phân biệt Dynamic

#### PlaceholderPicker
- Tự động tương thích (sử dụng placeholderService)
- Có thể thêm visual indicator (optional)

### 3. Text Editors - CẦN TÍCH HỢP

#### ✅ Đã có PlaceholderPicker
- TemplateCreator (Library)

#### ❌ Cần thêm PlaceholderPicker
- CaptionEditor (Posts/Reels/Stories)
- BaseEditor (Post Composer)
- AIEnhanceModal
- FirstComment Editor

---

## [Icon: Rocket] Deployment Plan (ZERO DOWNTIME)

### Phase 1: Deploy Backend
```bash
cd server
npm run build
npm run deploy
```

**Kết quả**:
- Data cũ vẫn hoạt động (tự động normalize khi read)
- Data mới được tạo với type 'static' hoặc 'dynamic'
- Không có breaking changes

### Phase 2: Deploy Frontend
```bash
cd client-class
npm run build
npm run deploy
```

**Kết quả**:
- UI mới cho phép tạo static/dynamic placeholders
- PlaceholderService xử lý cả 2 loại
- Backward compatible với data cũ

### Phase 3: Monitoring
- Kiểm tra logs
- Verify placeholders hoạt động đúng
- Monitor performance

---

## [Icon: TestTube] Testing

### Backend Testing

```bash
# Test 1: Tạo static placeholder
curl -X POST /api/placeholder-presets \
  -d '{
    "key": "brand.name",
    "type": "static",
    "sampleValue": "Nike"
  }'

# Test 2: Tạo dynamic placeholder
curl -X POST /api/placeholder-presets \
  -d '{
    "key": "current.date",
    "type": "dynamic",
    "sampleValue": "date.now"
  }'

# Test 3: Tạo với old type (backward compatibility)
curl -X POST /api/placeholder-presets \
  -d '{
    "key": "test.text",
    "type": "text",
    "sampleValue": "Hello"
  }'
# Expected: Tự động convert type='text' → 'static'
```

### Frontend Testing

1. Settings → Placeholders
2. Tạo static: `{promo.code}` = `SALE2024`
3. Tạo dynamic: `{today}` = `date.now`
4. Verify hiển thị đúng
5. Test trong template
6. Test preview/render

---

## [Icon: FileText] Files Updated

### Backend
1. ✅ `server/src/domain/entities/PlaceholderPreset.ts`
2. ✅ `server/src/application/use-cases/placeholder-presets/CreatePlaceholderPresetUseCase.ts`

### Frontend
1. ✅ `client-class/src/shared/constants/placeholder.js`
2. ✅ `client-class/src/shared/services/dynamicResolver.js`
3. ✅ `client-class/src/shared/services/placeholderService.js`
4. ✅ `client-class/src/modules/social/pages/PlaceholderSettings.jsx`

### Documentation
1. ✅ `docs/PLACEHOLDER_ARCHITECTURE.md`
2. ✅ `docs/PLACEHOLDER_INTEGRATION_STATUS.md`

---

## [Icon: AlertCircle] Key Points

### Không cần Migration vì:
1. **Backward Compatibility**: Entity tự động normalize khi read
2. **Zero Downtime**: Deploy không ảnh hưởng data cũ
3. **Production-Safe**: Không có breaking changes
4. **Clean Architecture**: Logic nằm trong Domain layer, không phải script riêng

### Data Flow:
```
Database (old type: 'text')
    ↓
fromPersistence() → normalizeType()
    ↓
Entity (new type: 'static')
    ↓
toDTO() → API Response (type: 'static')
    ↓
Frontend (nhận 'static')
```

### Khi tạo mới:
```
Frontend (type: 'dynamic')
    ↓
API Request
    ↓
Use Case → Validate
    ↓
Entity.create() → normalizeType()
    ↓
Database (lưu type: 'dynamic')
```

---

## [Icon: CheckCircle] Kết luận

**Backend**: Đã cập nhật Entity và Use Case với backward compatibility. KHÔNG CẦN migration script.

**Frontend**: Core system hoàn thiện. Cần tích hợp PlaceholderPicker vào các text editors còn lại.

**Deployment**: Zero downtime, production-safe, tuân thủ Clean Architecture.
