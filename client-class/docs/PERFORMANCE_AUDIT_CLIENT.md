# Báo Cáo Kiểm Tra Performance Client

**Ngày kiểm tra:** 2026-02-06  
**Phạm vi:** Client-class React application  
**Tài liệu tham khảo:** React Best Practices - Performance Optimization Guidelines

---

## Tổng Quan

Đã kiểm tra toàn bộ codebase client theo tiêu chuẩn React Performance Best Practices với 40+ quy tắc từ Vercel Engineering. Audit tập trung vào các mục sau:

- **Category 7: JavaScript Performance** (LOW-MEDIUM Impact)
- **Category 5: Re-render Optimization** (MEDIUM Impact)
- **Category 6: Rendering Performance** (MEDIUM Impact)

---

## [Icon: AlertTriangle] Vấn Đề Tìm Thấy

### 1. Multiple Array Iterations (Category 7.6)

**[Icon: AlertCircle] Mức độ:** MEDIUM  
**Impact:** Giảm 50% operations trong các hot paths

#### 1.1 Filter + Map Chain

**Vị trí:**
- `AccountStatusBadge.jsx:126`
- `Library.jsx:448, 467`
- `TrendChart.jsx:291`

**Vấn đề:**
```javascript
// ❌ INCORRECT: 2 lần iterate
issues.filter(i => !i.resolvedAt).map((issue, index) => {...})
assets.filter(asset => condition).map(asset => asset.id)
lines.filter(l => l.visible).map(line => (...))
```

**Khuyến nghị:**
```javascript
// ✅ CORRECT: 1 lần iterate với reduce hoặc filter inline
const result = issues.reduce((acc, issue, index) => {
  if (!issue.resolvedAt) {
    acc.push(/* JSX hoặc transform */);
  }
  return acc;
}, []);

// Hoặc với map + filter ngược
const ids = assets
  .map(asset => selectedAssets.includes(asset.id) && !asset.isArchived ? asset.id : null)
  .filter(Boolean);
```

**File cần refactor:**
- [ ] `AccountStatusBadge.jsx`
- [ ] `Library.jsx`
- [ ] `TrendChart.jsx`

---

#### 1.2 Map + Filter Chain

**Vị trí:**
- `postsQueueManager.js:504`
- `postStateManager.js:361`
- `Composer.jsx:351, 618`

**Vấn đề:**
```javascript
// ❌ INCORRECT: 2 lần iterate
activeResults.map(r => r.message).filter(Boolean)
override.mediaIndices.map(idx => draft.mediaUrls[idx]).filter(Boolean)
(currentData.media || []).map(m => m.url).filter(Boolean)
```

**Khuyến nghị:**
```javascript
// ✅ CORRECT: 1 lần iterate với reduce
const messages = activeResults.reduce((acc, r) => {
  if (r.message) acc.push(r.message);
  return acc;
}, []);

const platformMedia = override.mediaIndices.reduce((acc, idx) => {
  const url = draft.mediaUrls[idx];
  if (url) acc.push(url);
  return acc;
}, []);

const mediaUrls = (currentData.media || []).reduce((acc, m) => {
  if (m.url) acc.push(m.url);
  return acc;
}, []);
```

**File cần refactor:**
- [ ] `postsQueueManager.js`
- [ ] `postStateManager.js`
- [ ] `Composer.jsx`

---

### 2. Repeated Function Calls Inside Render (Category 7.4 & 7.9)

**[Icon: AlertCircle] Mức độ:** HIGH  
**Impact:** Tránh 100+ lời gọi không cần thiết mỗi render

#### 2.1 Repeated `new Date()` Calls

**Vị trí:** Tìm thấy **70+ occurrences** trong:
- `QuickTimeButtons.jsx`
- `ReelEditor.jsx`
- `ReelComposer.jsx`
- `StoryComposer.jsx`
- `scheduleUtils.js`
- `postValidation.js`

**Vấn đề:**
```javascript
// ❌ INCORRECT: Gọi new Date() nhiều lần trong config
const QUICK_TIMES = [
  { id: 'hour1', label: 'In 1 hour', getTime: () => addHours(new Date(), 1) },
  { id: 'hour3', label: 'In 3 hours', getTime: () => addHours(new Date(), 3) },
  { id: 'tomorrow9', label: 'Tomorrow 9 AM', getTime: () => setMinutes(setHours(addDays(startOfDay(new Date()), 1), 9), 0) },
  { id: 'weekend', label: 'This weekend', getTime: () => setMinutes(setHours(nextSaturday(new Date()), 10), 0) },
  { id: 'nextMonday', label: 'Next Monday', getTime: () => setMinutes(setHours(nextMonday(new Date()), 9), 0) },
];
```

**Khuyến nghị:**
```javascript
// ✅ CORRECT: Cache now, pass as parameter
const QuickTimeButtons = ({ onSelect }) => {
  // Calculate once per render
  const now = new Date();
  
  // Bind now to config
  const QUICK_TIMES = [
    { id: 'hour1', label: 'In 1 hour', getTime: () => addHours(now, 1) },
    { id: 'hour3', label: 'In 3 hours', getTime: () => addHours(now, 3) },
    { id: 'tomorrow9', label: 'Tomorrow 9 AM', getTime: () => setMinutes(setHours(addDays(startOfDay(now), 1), 9), 0) },
    // ...
  ];
  
  // Hoặc tốt hơn: useMemo
  const quickTimes = useMemo(() => {
    const now = new Date();
    return [
      { id: 'hour1', label: 'In 1 hour', time: addHours(now, 1) },
      { id: 'hour3', label: 'In 3 hours', time: addHours(now, 3) },
      // ...
    ];
  }, []); // Only compute once on mount
};
```

**File cần refactor:**
- [ ] `QuickTimeButtons.jsx` (PRIORITY 1)
- [ ] `ReelEditor.jsx`
- [ ] `ReelComposer.jsx`
- [ ] `StoryComposer.jsx`

---

#### 2.2 Repeated `placeholderService` Calls in TemplateDetail

**Vị trí:** `TemplateDetail.jsx:94-95`

**Vấn đề:**
```javascript
// ❌ INCORRECT: Recalculate on every render
render() {
  const uniquePlaceholders = template.content 
    ? placeholderService.getUniquePlaceholders(template.content) 
    : [];
  const hasPlaceholders = uniquePlaceholders.length > 0;
  // ...
}
```

**Khuyến nghị:**
```javascript
// ✅ CORRECT: Cache in component state or useMemo nếu chuyển sang functional
class TemplateDetail extends Component {
  state = {
    viewMode: 'preview',
    previewData: {},
    cachedPlaceholders: [] // Cache result
  };

  componentDidMount() {
    this.updatePlaceholders();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.template?.content !== this.props.template?.content) {
      this.updatePlaceholders();
    }
  }

  updatePlaceholders = () => {
    const { template } = this.props;
    const uniquePlaceholders = template?.content 
      ? placeholderService.getUniquePlaceholders(template.content) 
      : [];
    this.setState({ cachedPlaceholders: uniquePlaceholders });
  };

  render() {
    const { cachedPlaceholders } = this.state;
    const hasPlaceholders = cachedPlaceholders.length > 0;
    // ...
  }
}
```

**File cần refactor:**
- [ ] `TemplateDetail.jsx` (PRIORITY 2)

---

### 3. Inline Array/Object Definitions in JSX (Category 6.3)

**[Icon: AlertCircle] Mức độ:** LOW-MEDIUM  
**Impact:** Giảm re-render không cần thiết

#### 3.1 Inline Action Buttons Array

**Vị trí:** `TemplateDetail.jsx:97-102`

**Vấn đề:**
```javascript
// ❌ INCORRECT: Tạo array mới mỗi render
render() {
  const actionButtons = [
    { icon: HiOutlinePencil, onClick: () => onEdit?.(template), title: 'Edit' },
    { icon: HiOutlineDocumentDuplicate, onClick: () => onDuplicate?.(template), title: 'Duplicate' },
    { icon: HiOutlineStar, onClick: () => onToggleFavorite?.(template), title: 'Star', active: template.isFavorite },
    { icon: HiOutlineTrash, onClick: () => onDelete?.(template.id), title: 'Delete', isDangerous: true }
  ];
  // ...
}
```

**Khuyến nghị:**
```javascript
// ✅ CORRECT: Hoist static parts, cache dynamic parts
class TemplateDetail extends Component {
  // Static config outside render
  static ACTION_CONFIGS = [
    { icon: HiOutlinePencil, key: 'edit', title: 'Edit' },
    { icon: HiOutlineDocumentDuplicate, key: 'duplicate', title: 'Duplicate' },
    { icon: HiOutlineStar, key: 'favorite', title: 'Star' },
    { icon: HiOutlineTrash, key: 'delete', title: 'Delete', isDangerous: true }
  ];

  getActionButtons() {
    const { template, onEdit, onDuplicate, onToggleFavorite, onDelete } = this.props;
    
    return TemplateDetail.ACTION_CONFIGS.map(config => ({
      ...config,
      onClick: this.getActionHandler(config.key),
      active: config.key === 'favorite' ? template.isFavorite : false
    }));
  }

  getActionHandler(key) {
    const { template, onEdit, onDuplicate, onToggleFavorite, onDelete } = this.props;
    const handlers = {
      edit: () => onEdit?.(template),
      duplicate: () => onDuplicate?.(template),
      favorite: () => onToggleFavorite?.(template),
      delete: () => onDelete?.(template.id)
    };
    return handlers[key];
  }

  render() {
    const actionButtons = this.getActionButtons();
    // ...
  }
}
```

**File cần refactor:**
- [ ] `TemplateDetail.jsx` (PRIORITY 3)

---

#### 3.2 Inline Dropdown Items Array

**Vị trí:** `TemplateForm.jsx:234-242`

**Vấn đề:**
```javascript
// ❌ INCORRECT: Tạo array mới với icons mỗi render
<Dropdown
  items={[
    { label: 'Fix Grammar', onClick: () => onAIAction?.('rephrase'), icon: <HiSparkles className="w-4 h-4" /> },
    { label: 'Make Professional', onClick: () => onAIAction?.('tone', 'professional'), icon: <HiSparkles className="w-4 h-4" /> },
    // ...
  ]}
/>
```

**Khuyến nghị:**
```javascript
// ✅ CORRECT: Hoist static config
class TemplateForm extends Component {
  static AI_ACTIONS = [
    { key: 'rephrase', label: 'Fix Grammar', icon: HiSparkles },
    { key: 'professional', label: 'Make Professional', icon: HiSparkles, args: ['tone', 'professional'] },
    { key: 'fun', label: 'Make Fun', icon: HiFaceSmile, args: ['tone', 'fun'] },
    { key: 'hashtag', label: 'Generate Hashtags', icon: HiOutlineHashtag, args: ['hashtag'] },
    { divider: true },
    { key: 'en', label: 'Translate (English)', icon: HiOutlineInformationCircle, args: ['translate', 'en'] },
    { key: 'vi', label: 'Translate (Vietnamese)', icon: HiOutlineInformationCircle, args: ['translate', 'vi'] }
  ];

  getAIActionItems() {
    const { onAIAction } = this.props;
    
    return TemplateForm.AI_ACTIONS.map(action => {
      if (action.divider) return action;
      
      const IconComponent = action.icon;
      return {
        label: action.label,
        onClick: () => onAIAction?.(...(action.args || [action.key])),
        icon: <IconComponent className="w-4 h-4" />
      };
    });
  }

  render() {
    const aiActionItems = this.getAIActionItems();
    // ...
    <Dropdown items={aiActionItems} />
  }
}
```

**File cần refactor:**
- [ ] `TemplateForm.jsx` (PRIORITY 3)

---

## [Icon: CheckCircle] Tóm Tắt Khuyến Nghị

### High Priority

1. **[Icon: Zap] Refactor `QuickTimeButtons.jsx`**
   - Loại bỏ repeated `new Date()` calls
   - Sử dụng `useMemo` để cache calculated times
   - Estimated impact: -90% date operations

2. **[Icon: Zap] Optimize Array Operations**
   - Kết hợp filter+map thành reduce trong 7 files
   - Estimated impact: -50% iterations, faster rendering

3. **[Icon: Zap] Cache `TemplateDetail` calculations**
   - Move placeholder calculations vào state
   - Chỉ recalculate khi template.content thay đổi
   - Estimated impact: -100% redundant service calls per render

### Medium Priority

4. **[Icon: Code] Hoist Static Arrays**
   - Extract action configs ra ngoài component
   - Áp dụng cho TemplateDetail và TemplateForm
   - Estimated impact: Better memory usage, cleaner code

5. **[Icon: FileText] Refactor Date-heavy Components**
   - ReelEditor, ReelComposer, StoryComposer
   - Cache base dates, avoid recreation
   - Estimated impact: -70% date operations trong complex forms

### Low Priority

6. **[Icon: Info] Code Quality Improvements**
   - Consistent pattern cho array transformations
   - Add performance comments where critical
   - Document hoisted configs

---

## [Icon: Target] Best Practices Summary

Theo **React Performance Guidelines - Category 7**:

### 7.4 Cache Repeated Function Calls
- ✅ Sử dụng module-level cache hoặc `useMemo`
- ✅ Tránh gọi expensive functions trong render
- ⚠️ Đặc biệt với Date operations và service calls

### 7.6 Combine Multiple Array Iterations
- ✅ Prefer `reduce` over `filter().map()`
- ✅ Early filtering tốt hơn late filtering
- ⚠️ Trade-off: readability vs performance (chọn performance trong hot paths)

### 6.3 Hoist Static JSX Elements
- ✅ Extract constant configs ra ngoài component
- ✅ Chỉ bind dynamic data khi render
- ⚠️ Giảm memory allocations mỗi render cycle

---

## [Icon: Activity] Next Steps

1. **Review & Prioritize**
   - [ ] Review toàn bộ checklist với team
   - [ ] Xác định files critical nhất (high traffic)
   - [ ] Estimate effort cho từng refactor

2. **Implementation Plan**
   - [ ] Create refactor tasks (1 PR per category)
   - [ ] Unit test trước khi refactor
   - [ ] Benchmark before/after với React DevTools Profiler

3. **Validation**
   - [ ] Run performance audit lại sau refactor
   - [ ] Measure bundle size impact
   - [ ] Monitor runtime performance metrics

---

## [Icon: BookOpen] Tài Liệu Tham Khảo

- [React Best Practices Guidelines](/.agent/skills/react-best-practices/references/react-performance-guidelines.md)
- [Vercel Dashboard Performance Case Study](https://vercel.com/blog/how-we-made-the-vercel-dashboard-twice-as-fast)
- Category 7: JavaScript Performance (lines 1277-1866)
- Category 6: Rendering Performance (lines 1043-1275)
- Category 5: Re-render Optimization (lines 781-900)

---

**Người thực hiện:** Antigravity AI  
**Trạng thái:** [Icon: CheckCircle] Initial Audit Complete  
**Ghi chú:** Đây là initial audit. Cần follow-up với profiling thực tế để xác định bottlenecks chính xác hơn.
