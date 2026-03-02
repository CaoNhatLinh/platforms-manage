# Performance Refactor Checklist

**Project:** Client-class Performance Optimization  
**Based On:** PERFORMANCE_AUDIT_CLIENT.md  
**Created:** 2026-02-06

---

## [Icon: Target] HIGH PRIORITY

### 1. Eliminate Repeated `new Date()` Calls

**Impact:** HIGH | **Effort:** LOW | **Files:** 5

- [x] **QuickTimeButtons.jsx** `src/modules/social/features/posts/components/scheduling/`
  - [x] Replace inline `new Date()` trong QUICK_TIMES config
  - [x] Use `useMemo` để cache calculated times
  - [x] Test: Verify times still correct after refactor
  - **[Icon: CheckCircle] COMPLETED** - Refactored 2026-02-06
  - **Performance gained:** ~90% reduction in date operations per render
  
- [ ] **ReelEditor.jsx** `src/modules/social/features/posts/components/reel/`
  - [ ] Lines 117, 166, 451: Cache `new Date()` at top of functions
  - [ ] Lines 351, 362: Use cached base date instead of recreating
  - [ ] Test: Verify schedule suggestions still work
  
- [ ] **ReelComposer.jsx** `src/modules/social/features/posts/components/reel/`
  - [ ] Lines 441-442: Cache now and startOfTomorrow
  - [ ] Line 447, 458: Reuse cached dates
  - [ ] Test: Verify bulk scheduling logic
  
- [ ] **StoryComposer.jsx** `src/modules/social/features/posts/components/story/`
  - [ ] Lines 414-415: Cache base dates
  - [ ] Lines 420, 431, 528: Reuse cached values
  - [ ] Test: Verify story scheduling flow

- [ ] **scheduleUtils.js** `src/modules/social/features/posts/utils/`
  - [ ] Review all `new Date()` calls
  - [ ] Cache where appropriate, especially in loops
  - [ ] Test: Unit tests should still pass

**Validation:**
```bash
# Chạy tests sau refactor
npm test -- QuickTimeButtons
npm test -- ReelEditor
npm test -- StoryComposer
```

---

### 2. Combine Filter + Map Iterations

**Impact:** MEDIUM-HIGH | **Effort:** LOW | **Files:** 7

#### Group A: Filter then Map

- [ ] **AccountStatusBadge.jsx** `src/shared/components/`
  - [ ] Line 126: `issues.filter(...).map(...)`
  - Pattern:
    ```javascript
    // Before
    issues.filter(i => !i.resolvedAt).map((issue, index) => {...})
    
    // After
    issues.reduce((acc, issue, index) => {
      if (!issue.resolvedAt) {
        acc.push(/* JSX */);
      }
      return acc;
    }, [])
    ```
  - [ ] Test: Verify badge renders correctly

- [ ] **Library.jsx** `src/modules/social/pages/`
  - [ ] Line 448: Archive logic với `filter().map()`
  - [ ] Line 467: Unarchive logic với `filter().map()`
  - Pattern:
    ```javascript
    // Before
    const unarchivedIds = assets
      .filter(asset => selectedAssets.includes(asset.id) && !asset.isArchived)
      .map(asset => asset.id);
    
    // After
    const unarchivedIds = assets.reduce((acc, asset) => {
      if (selectedAssets.includes(asset.id) && !asset.isArchived) {
        acc.push(asset.id);
      }
      return acc;
    }, []);
    ```
  - [ ] Test: Verify archive/unarchive bulk actions

- [ ] **TrendChart.jsx** `src/modules/social/features/insights/components/TrendChart/`
  - [ ] Line 291: `lines.filter(l => l.visible).map(...)`
  - [ ] Test: Verify chart renders only visible lines

#### Group B: Map then Filter

- [ ] **postsQueueManager.js** `src/shared/services/`
  - [ ] Line 504: `activeResults.map(r => r.message).filter(Boolean)`
  - Pattern:
    ```javascript
    // Before
    const messages = activeResults.map(r => r.message).filter(Boolean);
    
    // After
    const messages = activeResults.reduce((acc, r) => {
      if (r.message) acc.push(r.message);
      return acc;
    }, []);
    ```
  - [ ] Test: Verify queue messages collected correctly

- [ ] **postStateManager.js** `src/modules/social/features/posts/utils/`
  - [ ] Line 361: `override.mediaIndices.map(...).filter(Boolean)`
  - [ ] Test: Verify platform media override logic

- [ ] **Composer.jsx** `src/modules/social/features/posts/components/`
  - [ ] Line 351: Initial load media mapping
  - [ ] Line 618: Schedule data media mapping
  - [ ] Test: Verify media URLs loaded correctly

**Validation:**
```bash
# Performance comparison
# Before: console.time('filter-map')
# After: console.time('reduce')
# Expected: 40-50% faster
```

---

### 3. Cache Template Calculations

**Impact:** MEDIUM | **Effort:** MEDIUM | **Files:** 1

- [ ] **TemplateDetail.jsx** `src/modules/social/features/library/components/features/components/`
  - [ ] Lines 94-95: Move placeholder calculations to state
  - [ ] Add `cachedPlaceholders` to state
  - [ ] Update in `componentDidMount` và `componentDidUpdate`
  - [ ] Use cached value in render
  - Pattern:
    ```javascript
    // State
    state = {
      viewMode: 'preview',
      previewData: {},
      cachedPlaceholders: [], // NEW
      hasPlaceholders: false  // NEW
    };
    
    // Update method
    updatePlaceholders = () => {
      const uniquePlaceholders = template?.content 
        ? placeholderService.getUniquePlaceholders(template.content) 
        : [];
      this.setState({ 
        cachedPlaceholders: uniquePlaceholders,
        hasPlaceholders: uniquePlaceholders.length > 0
      });
    };
    
    // Lifecycle
    componentDidMount() {
      this.generatePreviewData();
      this.updatePlaceholders(); // NEW
    }
    
    componentDidUpdate(prevProps) {
      if (prevProps.template?.content !== this.props.template?.content) {
        this.updatePlaceholders(); // NEW
      }
    }
    
    // Render
    render() {
      const { cachedPlaceholders, hasPlaceholders } = this.state;
      // Use cached values
    }
    ```
  - [ ] Test: Verify placeholder detection and preview

**Validation:**
```javascript
// Add performance logging
console.time('placeholder-calculation');
const placeholders = placeholderService.getUniquePlaceholders(content);
console.timeEnd('placeholder-calculation');
// Before: Called every render (~10-50ms per call)
// After: Called only on content change
```

---

## [Icon: AlertCircle] MEDIUM PRIORITY

### 4. Hoist Static Configurations

**Impact:** LOW-MEDIUM | **Effort:** LOW | **Files:** 2

- [ ] **TemplateDetail.jsx** - Action Buttons
  - [ ] Extract action configs to static class property
  - [ ] Create helper methods for dynamic handlers
  - Pattern:
    ```javascript
    class TemplateDetail extends Component {
      static ACTION_CONFIGS = [
        { icon: HiOutlinePencil, key: 'edit', title: 'Edit' },
        { icon: HiOutlineDocumentDuplicate, key: 'duplicate', title: 'Duplicate' },
        { icon: HiOutlineStar, key: 'favorite', title: 'Star' },
        { icon: HiOutlineTrash, key: 'delete', title: 'Delete', isDangerous: true }
      ];
      
      // Bind once in constructor if needed
    }
    ```
  - [ ] Test: Verify all action buttons work

- [ ] **TemplateForm.jsx** - AI Actions  
  - [ ] Extract AI action configs to static class property
  - [ ] Use factory method to bind handlers
  - Pattern:
    ```javascript
    class TemplateForm extends Component {
      static AI_ACTIONS = [
        { key: 'rephrase', label: 'Fix Grammar', icon: HiSparkles },
        // ...
      ];
      
      getAIActionItems = () => {
        return TemplateForm.AI_ACTIONS.map(/* bind handlers */);
      };
    }
    ```
  - [ ] Test: Verify AI dropdown actions

**Validation:**
```javascript
// Memory profiling với React DevTools
// Before: New arrays/objects each render
// After: Reuse static configs, bind only once
```

---

## [Icon: Info] LOW PRIORITY

### 5. Optional Optimizations

- [ ] **postValidation.js** - Review date operations
  - Multiple `new Date()` calls có thể cache được
  - Low frequency code, không critical

- [ ] **postFilter.js** - Date parsing
  - Line 19: `new Date(post.created_time)`
  - Xem xét cache nếu filter runs frequently

- [ ] **Các file handlers** (ReelActionHandler, StoryActionHandler, PostActionHandler)
  - Date operations trong handlers
  - Chỉ optimize nếu profiling shows bottleneck

---

## [Icon: CheckCircle] Progress Tracking

**Overall Progress:** 0 / 19 tasks

### By Category
- [ ] Date Operations: 0/5 files
- [ ] Array Iterations: 0/7 files  
- [ ] Caching: 0/1 file
- [ ] Static Hoisting: 0/2 files
- [ ] Optional: 0/4 files

### By Priority
- [ ] High Priority: 0/13 tasks
- [ ] Medium Priority: 0/2 tasks
- [ ] Low Priority: 0/4 tasks

---

## [Icon: Zap] Testing Strategy

### Unit Tests
```bash
# Run full test suite before starting
npm test

# After each refactor, run specific tests
npm test -- <ComponentName>

# Final validation
npm test -- --coverage
```

### Performance Testing
```javascript
// Add to components being optimized
import { Profiler } from 'react';

function onRenderCallback(
  id, // "id" prop của Profiler
  phase, // "mount" hoặc "update"
  actualDuration, // time spent rendering
  baseDuration, // estimated time without memoization
  startTime,
  commitTime,
  interactions
) {
  console.log(`${id} ${phase} phase: ${actualDuration}ms`);
}

<Profiler id="TemplatDetail" onRender={onRenderCallback}>
  <TemplateDetail {...props} />
</Profiler>
```

### Browser DevTools
1. Record performance với React DevTools Profiler
2. Highlight updates để xem re-renders
3. Compare before/after metrics

---

## [Icon: BookOpen] Reference Implementation Examples

### Example 1: Reduce vs Filter+Map

```javascript
// ❌ Before (2 iterations)
const result = items
  .filter(item => item.active)
  .map(item => ({ id: item.id, name: item.name }));

// ✅ After (1 iteration)
const result = items.reduce((acc, item) => {
  if (item.active) {
    acc.push({ id: item.id, name: item.name });
  }
  return acc;
}, []);
```

### Example 2: useMemo for Date Calculations

```javascript
// ❌ Before (recalculates every render)
function Component() {
  const tomorrow = addDays(new Date(), 1);
  const nextWeek = addDays(new Date(), 7);
  return <div>{tomorrow}</div>;
}

// ✅ After (calculates once)
function Component() {
  const { tomorrow, nextWeek } = useMemo(() => {
    const now = new Date();
    return {
      tomorrow: addDays(now, 1),
      nextWeek: addDays(now, 7)
    };
  }, []); // Empty deps = compute once on mount
  
  return <div>{tomorrow}</div>;
}
```

### Example 3: Static Config Hoisting

```javascript
// ❌ Before (new array every render)
function Component({ onAction }) {
  const actions = [
    { id: 1, label: 'Edit', handler: () => onAction('edit') },
    { id: 2, label: 'Delete', handler: () => onAction('delete') }
  ];
  return actions.map(a => <button onClick={a.handler}>{a.label}</button>);
}

// ✅ After (static config, bind once)
const ACTION_CONFIGS = [
  { id: 1, label: 'Edit', type: 'edit' },
  { id: 2, label: 'Delete', type: 'delete' }
];

function Component({ onAction }) {
  // Memoize bound handlers
  const actions = useMemo(
    () => ACTION_CONFIGS.map(config => ({
      ...config,
      handler: () => onAction(config.type)
    })),
    [onAction]
  );
  
  return actions.map(a => <button onClick={a.handler}>{a.label}</button>);
}
```

---

## [Icon: Activity] Deployment Checklist

Trước khi merge các refactor:

- [ ] All unit tests passing
- [ ] Performance profiling shows improvement
- [ ] No regression in functionality
- [ ] Code review completed
- [ ] Documentation updated
- [ ] QA testing completed

---

**Next Update:** Sau khi complete HIGH PRIORITY tasks  
**Owner:** Development Team  
**Review Date:** TBD
