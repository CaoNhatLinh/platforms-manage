# PROJECT ANALYSIS — Social Module

> **Scan date**: auto-generated  
> **Stack**: React 16.x class components · Vite · No TypeScript · No hooks directory  
> **Root**: `client-class/src/modules/social/`

---

## 1. SCREEN → FEATURE MAP

Đọc bảng này là biết ngay: **màn hình nào dùng component folder nào**.

| Page (Screen) | Lines | Methods | Component Folders Used | Services Used |
|---|---|---|---|---|
| `PostManagement.jsx` | 861 | 66 | `post`, `post-management`, `planner`, `feedback`, `ui` | postsService, postsQueueManager, socketService, accountService |
| `Library.jsx` | 787 | 51 | `library`, `ui` | mediaLibraryService, captionTemplateService |
| `Accounts.jsx` | 630 | 26 | `account`, `modals`, `filter`, `ui` | accountService, accountGroupsService |
| `Insights.jsx` | 616 | 17 | `insights`, `planner` (PostDetailModal), `feedback` | insightsService, accountGroupsService, accountService |
| `Approval.jsx` | 540 | 27 | `approval`, `composer`, `badges`, `filter`, `ui` | approvalService, postsService, accountService, socketService |
| `SocialCalendar.jsx` | 356 | 14 | `planner`, `composer`, `post`, `filter` | postsService, accountService, scheduleGroupsService |
| `Settings.jsx` | 77 | 1 | `ai` (AISettings), `settings` | — (delegated) |
| `Login.jsx` | 122 | 3 | — | authService |
| `FacebookCallback.jsx` | 153 | 1 | — | — (URL params) |
| `GoogleCallback.jsx` | 50 | 0 | — | — |
| `TikTokCallback.jsx` | 53 | 0 | — | — |

---

## 2. COMPONENT FOLDER INVENTORY

### ✅ Đã restructure (feature-root pattern với subfolders)
| Folder | Files | Subfolders | Screen |
|---|---|---|---|
| `library/` | 5 root + barrel | `panels/` `templates/` `modals/` `items/` `preview/` `utils/` | Library |
| `approval/` | 1 root + barrel | `panels/` `toolbar/` `modals/` `items/` `preview/` `chat/` `utils/` | Approval |
| `planner/` | barrel | `components/calendar/` `drag-drop/` `modals/` `preview/` `quick-schedule/` | SocialCalendar, PostManagement |
| `post/` | 17 root + barrel | `components/` | PostManagement |

### ❌ Chưa restructure — FILE PHẲNG (cần refactor)
| Folder | Files | Phân loại cần tạo | Screen |
|---|---|---|---|
| **`insights/`** | **23 flat** + utils + barrel | `tabs/` `charts/` `cards/` `selectors/` `modals/` `utils/` | Insights |
| **`editor/`** | 14 flat + `base-editor/` `caption-template/` | `toolbar/` `caption/` `hashtag/` `ai/` `utils/` | Composer/Reel/Story (shared) |
| **`media/`** | 13 flat + barrel | `editors/` `display/` `upload/` `dnd/` | Composer/Library (shared) |
| **`reel/`** | 6 flat + `reel-editor/` | `editor/` `scheduling/` `settings/` | PostManagement (via Composer) |
| **`composer/`** | 7 flat + barrel | `panels/` `footer/` `header/` | PostManagement/SocialCalendar/Approval |
| **`story/`** | 3 flat | `editor/` `media/` | PostManagement (via Composer) |
| **`account/`** | 11 flat + barrel | `groups/` `status/` `connect/` | Accounts |
| **`scheduling/`** | 5 flat + barrel | `time-buttons/` `suggestions/` | Composer/Reel/Story (shared) |
| **`ai/`** | 6 flat + barrel | `enhance/` `settings/` `toolbar/` | Editor/Settings (shared) |
| **`settings/`** | 3 flat + barrel | — (nhỏ, chưa cần split) | Settings |
| **`feedback/`** | 5 flat + barrel | — | PostManagement (error/notification) |
| **`post-management/`** | 3 flat + barrel | — (nhỏ) | PostManagement |
| **`filter/`** | 2 flat + barrel | — | nhiều screens (shared) |
| **`badges/`** | 2 flat + barrel | — | nhiều screens (shared) |
| **`modals/`** | 3 flat + barrel | — | shared |
| **`preview/`** | 3 flat | — | shared |
| **`layout/`** | 1 file | — | app shell |
| **`ui/`** | 31 files + barrel | — (design system, ko cần subfolder theo feature) | everywhere |

---

## 3. CODE SMELLS

### 3.1. FAT PAGES — "God Components"
Các page chứa quá nhiều business logic, nên thuộc về service/utils:

| Page | State Props | Methods | Severity |
|---|---|---|---|
| **PostManagement** | ~81 | **66** | 🔴 CRITICAL — quản lý posts, filters, pagination, bulk ops, modals, settings, socket |
| **Library** | ~105 | **51** | 🔴 CRITICAL — quản lý assets, folders, tags, templates, modals, pagination |
| **Approval** | ~72 | **27** | 🟡 HIGH — approval flow, chat, review, filter |
| **Accounts** | ~47 | **26** | 🟡 HIGH — accounts, groups, connect/disconnect, search |
| **Insights** | ~44 | **17** | 🟢 MODERATE — mostly delegates to components |
| **SocialCalendar** | ~55 | **14** | 🟢 MODERATE — thin wrapper, delegates to CalendarGrid |

### 3.2. FAT COMPONENTS (>500 lines)
| File | Lines | Issue |
|---|---|---|
| `reel/ReelComposer.jsx` | 833 | Composer + Editor + Media + Scheduling in 1 file |
| `planner/calendar/CalendarGrid.jsx` | 767 | Calendar + DnD + filtering + CRUD in 1 file |
| `story/StoryComposer.jsx` | 763 | Giống ReelComposer — composer + editor + scheduling |
| `ai/AIEnhanceModal.jsx` | 734 | AI prompt + preview + settings in 1 modal |
| `reel/ReelEditor.jsx` | 722 | Video editing + platform options |
| `feedback/PostsQueueNotification.jsx` | 701 | Notification list + queue management |
| `post/GroupEditModal.jsx` | 694 | Group edit form + validation + preview |
| `editor/CaptionTemplateManager.jsx` | 692 | Template CRUD + categories + filtering |

### 3.3. SERVICE CALLS IN COMPONENTS (42 files!)
Components should **not** call services directly — that's the page/container's job.

**Worst offenders** (multiple services in 1 component):
- `composer/Composer.jsx` → postsService, postValidationService, scheduleGroupsService, accountGroupsService, aiService
- `editor/BaseEditor.jsx` → captionTemplateService, hashtagService, aiService, placeholderService
- `reel/ReelComposer.jsx` → postsService, mediaLibraryService, scheduleGroupsService
- `story/StoryComposer.jsx` → postsService, mediaLibraryService
- `planner/CalendarGrid.jsx` → calendarService, postsService, postsQueueManager, scheduleGroupsService
- `library/` (8 files) → mediaLibraryService, captionTemplateService, aiService

### 3.4. CROSS-FEATURE COUPLING
Components that import from many other feature folders (spaghetti):

| Component | Imports From |
|---|---|
| `editor/BaseEditor.jsx` | `media`, `ai`, `post` |
| `reel/ReelComposer.jsx` | `library`, `composer`, `editor`, `media`, `scheduling` |
| `story/StoryComposer.jsx` | `library`, `media`, `scheduling`, `composer`, `editor` |
| `editor/StandardPostEditor.jsx` | `composer`, `post` |
| `post-management/PostModals.jsx` | `composer`, `planner`, `post` |
| `planner/CalendarGrid.jsx` | `preview`, `drag-drop`, `quick-schedule` |

---

## 4. SHARED RESOURCES ANALYSIS

### 4.1. Utils (35 files) — Cần phân loại
| Category | Files | Used By |
|---|---|---|
| **OAuth** | facebookOAuth, googleOAuth, tiktokOAuth, oauthHandler | Accounts page |
| **Post Logic** | postStateManager, postActionHandler, postFilter, postUtils, postValidation, payloadBuilder, payloadHelpers, platformOverrideBuilder, multipartPayloadBuilder, draftPayloadBuilder | Composer, Post, Reel, Story |
| **Media** | mediaProcessor, mediaUtils | Library, Composer, Editor |
| **Text** | textUtils, formatters, markdownToHtml, mentionUtils | Editor |
| **Platform** | platformUtils, insightsPlatformConfig | Insights, Post |
| **Date/Time** | dateUtils, scheduleUtils | Planner, Scheduling |
| **DnD** | dndUtils | Planner, Library |
| **Infra** | logger, errorHandler, memoization, compose, urlUtils, accountUtils, uiUtils | everywhere |

### 4.2. Services (30+ files) — Domain grouping
| Domain | Services |
|---|---|
| **Account** | accountService, accountGroupsService, accountHealthService |
| **Post** | postsService, postQueryService, postServiceHelpers, postValidationService, postLifecycleService, scheduledPostService, bulkTaskService |
| **Media** | mediaLibraryService, cloudinaryService |
| **Content** | captionTemplateService, hashtagService |
| **AI** | aiService |
| **Insights** | insightsService |
| **Scheduling** | scheduleGroupsService, calendarService |
| **Approval** | approvalService |
| **Queue** | postsQueueManager, queue/ |
| **Placeholder** | placeholderService, placeholderPresetService |
| **Notification** | notificationsService, socketService |
| **Auth** | authService |
| **Infra** | dynamicResolver, domains/, _shared/ |

### 4.3. Constants (19 files) — Feature-aligned
| Constant File | Feature |
|---|---|
| postManagement.js | PostManagement page |
| library.js | Library page |
| insights.js | Insights page |
| approvalStatus.js | Approval page |
| ai.config.js | AI features |
| platformConfig.js | Cross-cutting |
| colors.js, dateFormats.js, time.js | Cross-cutting |
| dndConstants.js | Planner/Library |
| accountGroupConstants.js, accountStatus.js | Accounts |
| settings.js | Settings page |
| placeholder.js | Placeholder feature |
| handlerConstants.js | Post handlers |
| config.js, sentry.config.js, apiLimitations.js, reactions.js | Infra |

---

## 5. REFACTOR PRIORITY — Lộ trình

### Phase 1: HIGH IMPACT — Feature-Root cho 3 folders lớn nhất chưa restructure

#### 5.1. `insights/` (23 files → subfolders)
```
insights/
  index.js              ← barrel (giữ nguyên API hiện tại)
  insightsUtils.js      → utils/insightsUtils.js
  
  tabs/                 ← Tab-level containers
    OverviewTab.jsx
    ResultsTab.jsx
    InsightsContentTab.jsx
    MainTabsNav.jsx
    ContentTabs.jsx
  
  charts/               ← Visualization components
    TrendChart.jsx
    EngagementBreakdownChart.jsx
    ContentFormatsChart.jsx
    InstagramBreakdownChart.jsx
    ViewsBreakdown.jsx
    FormatColumn.jsx
  
  cards/                ← Data display cards
    InsightsMetricCard.jsx
    MetricsRow.jsx
    ContentCard.jsx
    TopContentGrid.jsx
    ProfileCard.jsx
    StatCard → (nếu có)
  
  selectors/            ← Input/filter components
    InsightsAccountSelector.jsx
    InsightsDateRangePicker.jsx
    InsightsCalendar.jsx
    PresetList.jsx
  
  modals/               ← Modals
    TikTokWarningModal.jsx
  
  placeholders/         ← Empty states
    NoAccountPlaceholder.jsx
  
  utils/
    insightsUtils.js
```

#### 5.2. `editor/` (14 files → subfolders)
```
editor/
  index.js              ← barrel
  PostEditor.jsx        ← root entry (đã đúng)
  
  base/                 ← core editor
    BaseEditor.jsx
    RichTextEditor.jsx
    RichTextEditor.scss
    StandardPostEditor.jsx
    baseEditorAIActions.js (from base-editor/)
    FirstCommentSection.jsx (from base-editor/)
  
  toolbar/
    EditorToolbar.jsx
    FloatingAIMenu.jsx
    LinkInput.jsx
  
  caption/
    SmartCaptionEditor.jsx
    CaptionTemplateManager.jsx
    TemplateFilters.js
    TemplateItem.jsx
    TemplateCategorySidebar.jsx (from caption-template/)
    TemplateForm.jsx (from caption-template/)
    TemplatePreviewPanel.jsx (from caption-template/)
  
  hashtag/
    HashtagManager.jsx
```

#### 5.3. `media/` (13 files → subfolders)
```
media/
  index.js
  
  display/
    MediaDisplay.jsx
    CarouselView.jsx
    GridView.jsx
    MediaPlaceholder.jsx
  
  editors/
    ImageEditor.jsx
    VideoEditor.jsx
    MediaEditorModal.jsx
    VideoPreviewPanel.jsx
    CustomVideoPlayer.jsx
  
  upload/
    MediaUploader.jsx
  
  dnd/
    DraggableMediaList.jsx
    DraggableMediaRow.jsx
```

### Phase 2: MEDIUM IMPACT — Feature-Root cho folders trung bình

#### 5.4. `reel/` (6 files + reel-editor/)
```
reel/
  index.js
  ReelComposer.jsx      ← root entry
  ReelCard.jsx
  
  editor/
    ReelEditor.jsx
    ReelGroupSchedulePanel.jsx (from reel-editor/)
    reelScheduleUtils.js (from reel-editor/)
    reelTabUtils.js (from reel-editor/)
  
  scheduling/
    ReelItemSchedulePopup.jsx
    ReelSchedulingPopup.jsx
  
  settings/
    ReelSettingsSidebar.jsx
```

#### 5.5. `account/` (11 files)
```
account/
  index.js
  AccountTable.jsx       ← main display
  AccountAvatar.jsx      ← shared atom
  
  groups/
    AccountGroupManager.jsx
    AccountGroupForm.jsx
    AccountGroupList.jsx
    AccountGroupSelector.jsx
    AccountGroupBadge.jsx
  
  status/
    AccountStatusBadge.jsx
    AccountHealthBadge.jsx
    ReconnectPrompt.jsx
  
  connect/
    ConnectAccountButton.jsx
```

#### 5.6. `composer/` (7 files)
```
composer/
  index.js
  Composer.jsx           ← root entry
  
  panels/
    ComposerPreviewPanel.jsx
    PlatformTabs.jsx
    PlatformWarnings.jsx
  
  layout/
    ComposerHeader.jsx
    ComposerFooter.jsx
```

### Phase 3: LOW IMPACT — Nhỏ, giữ nguyên hoặc gom nhẹ

| Folder | Files | Action |
|---|---|---|
| `story/` | 3 files | Thêm barrel, ko cần subfolder |
| `scheduling/` | 5 files | Thêm barrel, ko cần subfolder |
| `ai/` | 6 files | Thêm barrel, ko cần subfolder |
| `settings/` | 3 files | Giữ nguyên |
| `feedback/` | 5 files | Giữ nguyên |
| `filter/` | 2 files | Giữ nguyên |
| `badges/` | 2 files | Giữ nguyên |
| `modals/` | 3 files | Giữ nguyên |
| `preview/` | 3 files | Giữ nguyên |
| `post-management/` | 3 files | Giữ nguyên |
| `layout/` | 1 file | Giữ nguyên |
| `ui/` | 31 files | Design system — structure riêng nếu cần |

---

## 6. DISCOVERABILITY RULES

### 6.1. Naming Convention
```
[Feature][Role].jsx

Roles:
  - Root/Composer/Manager  = root-level entry component
  - Tab/Panel/Sidebar      = layout section
  - Card/Item/Row          = list item
  - Modal/Dialog           = overlay
  - Chart/Graph            = visualization
  - Toolbar/Header/Footer  = toolbar
  - Button/Input/Picker    = interactive control
  - Utils/Helpers          = pure functions (not JSX)
```

### 6.2. Folder-to-Screen Quick Reference
```
components/
  library/      → Library.jsx (page)
  approval/     → Approval.jsx (page)
  insights/     → Insights.jsx (page)
  account/      → Accounts.jsx (page)
  planner/      → SocialCalendar.jsx + PostManagement.jsx (pages)
  post/         → PostManagement.jsx (page)
  post-management/ → PostManagement.jsx (page)
  
  composer/     → SHARED: PostManagement, SocialCalendar, Approval
  editor/       → SHARED: Composer, Reel, Story
  media/        → SHARED: Composer, Library, Reel, Story
  reel/         → PostManagement (via Composer modal)
  story/        → PostManagement (via Composer modal)
  scheduling/   → SHARED: Composer, Reel, Story
  ai/           → SHARED: Editor, Settings
  
  ui/           → GLOBAL design system
  feedback/     → GLOBAL error/notification
  filter/       → GLOBAL search inputs
  badges/       → GLOBAL badges
  modals/       → GLOBAL modals (ConfirmModal, etc.)
  preview/      → GLOBAL post preview
  layout/       → GLOBAL app shell
  settings/     → Settings.jsx (page)
```

### 6.3. Barrel Export Pattern (mỗi subfolder)
```js
// insights/tabs/index.js
export { default as OverviewTab } from './OverviewTab';
export { default as ResultsTab } from './ResultsTab';
// ...

// insights/index.js (feature barrel)
export * from './tabs';
export * from './charts';
export * from './cards';
export * from './selectors';
export * from './modals';
export * from './placeholders';
export * from './utils';
```

### 6.4. File Discovery Cheat Sheet
> **"Tôi muốn tìm chức năng X"** → tra theo bảng này:

| Muốn tìm... | Vào folder |
|---|---|
| Tạo/sửa/xóa bài đăng | `components/post/` + `services/postsService` |
| Calendar kéo thả | `components/planner/components/calendar/` + `services/calendarService` |
| Upload ảnh/video | `components/media/` + `services/mediaLibraryService` |
| Thư viện media | `components/library/` + `services/mediaLibraryService` |
| Phê duyệt bài | `components/approval/` + `services/approvalService` |
| AI enhance | `components/ai/` + `services/aiService` |
| Soạn bài (composer) | `components/composer/` + `components/editor/` |
| Reel | `components/reel/` |
| Story | `components/story/` |
| Insights/thống kê | `components/insights/` + `services/insightsService` |
| Quản lý tài khoản | `components/account/` + `services/accountService` |
| Caption template | `components/editor/caption-template/` + `services/captionTemplateService` |
| Placeholder | `components/settings/` + `services/placeholderService` |
| Hashtag | `components/editor/HashtagManager` + `services/hashtagService` |
| Hàng đợi/queue | `components/feedback/PostsQueueNotification` + `services/postsQueueManager` |
| Lên lịch đăng | `components/scheduling/` + `services/scheduleGroupsService` |
| Kết nối Facebook/Google/TikTok | `utils/facebookOAuth`, `googleOAuth`, `tiktokOAuth` |

---

## 7. IMPLEMENTATION ORDER

Thứ tự **ưu tiên** theo impact × effort:

| # | Task | Impact | Effort | Notes |
|---|---|---|---|---|
| 1 | **insights/** → subfolders | HIGH | MEDIUM | 23 files, phẳng hoàn toàn |
| 2 | **editor/** → subfolders | HIGH | MEDIUM | 14 files, shared bởi 3 features |
| 3 | **media/** → subfolders | HIGH | MEDIUM | 13 files, shared bởi 4 features |
| 4 | **reel/** → subfolders | MEDIUM | LOW | 6+4 files |
| 5 | **account/** → subfolders | MEDIUM | LOW | 11 files |
| 6 | **composer/** → subfolders | MEDIUM | LOW | 7 files |
| 7 | Fat page extraction (PostManagement, Library) | HIGH | HIGH | Extract methods → utils/services |

---

## 8. FEATURE GENERATOR TEMPLATE

Khi tạo feature mới, dùng cấu trúc này:

```
components/[feature-name]/
  index.js              ← re-export tất cả public API
  [Feature]Root.jsx     ← main entry component
  
  panels/               ← if has sidebars/panels
    [Feature]Sidebar.jsx
    [Feature]DetailPanel.jsx
  
  items/                ← if has lists/grids
    [Feature]Card.jsx
    [Feature]ListItem.jsx
  
  modals/               ← if has dialogs
    [Feature]CreateModal.jsx
    [Feature]EditModal.jsx
  
  toolbar/              ← if has toolbar/header actions
    [Feature]Toolbar.jsx
    [Feature]Header.jsx
  
  utils/                ← feature-specific helpers
    [feature]Utils.js
    [feature]Formatters.js
```

Page pattern:
```
pages/[Feature].jsx
  - Import từ components/[feature]/ barrel
  - Import services/[feature]Service
  - Chứa state management + event handlers
  - Delegate rendering cho components
```
