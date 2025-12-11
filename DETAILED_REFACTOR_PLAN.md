# 📋 DETAILED REFACTOR PLAN - Media System & Clean Architecture

**Mục tiêu**: Giảm code thừa, thống nhất cấu trúc, clean architecture tối đa

---

## 🔍 PHÂN TÍCH HIỆN TRẠNG

### 1. **Duplicate Functions Analysis**

| Function | Location 1 | Location 2 | Issue | Recommendation |
|----------|-----------|-----------|-------|----------------|
| `formatNumber` | `client-class/src/pages/PageInsights.jsx` (line 170) | `client-class/src/pages/insights/utils/formatters.js` (line 6) | Same logic, different files | ✅ **Keep** `formatters.js`, remove from PageInsights |
| `getMediaSrc` | `Preview.jsx` (line 66) | N/A (inline logic) | Local function in Preview, not reusable | ❌ **Create** unified version in `mediaHelpers.js` |
| `isVideo` | `Preview.jsx` (line 74) | `mediaHelpers.js` (line 92 as `isVideoMedia`) | Different names, same purpose | ✅ **Consolidate** to `isVideoMedia` in helpers |
| `getDisplayMediaUrl` | `utils/mediaHelpers.js` (line 14) | `features/posts/utils/mediaHelpers.js` (export) | Two separate files export same name | ⚠️ **Verify** if duplicate or re-export |
| `isVideoMedia` | `utils/mediaHelpers.js` (line 92) | `features/posts/utils/postValidation.js` (line 2) | Defined in TWO places | ✅ **Keep ONE** in utils/mediaHelpers |

### 2. **Component Rendering Duplication**

| Component | Media Rendering | Carousel Support | Link Preview | Metrics Display |
|-----------|----------------|------------------|--------------|-----------------|
| **PostCard.jsx** | ✅ renderMedia() function (82 lines) | ✅ children.length | ✅ Dedicated link block | ✅ Like/Comment counts |
| **Preview.jsx** | ✅ Inline (Reel/Story/Feed modes) | ✅ Multi-media grid | ✅ Link preview block | ✅ Pub metrics vs Preview UI |
| **PostDetailModal.jsx** | ✅ Facebook/IG feed preview (2 separate renderers) | ✅ Carousel with nav | ✅ Link with hostname | ✅ Engagement breakdown |

**Problem**: 3 components all re-implement:
- Media grid logic (1 item, 2 items, 3 items, 4+ items)
- Video detection & display
- Carousel navigation
- Link preview with thumbnail

### 3. **Data Structure Inconsistencies**

**Backend Provides**:
```typescript
// RawPost from aggregator.orchestrator.ts
{
  media: MediaItem[],        // ✅ Unified array
  mediaType: 'video' | 'carousel' | 'image' | 'link' | 'text',
  sharedLink?: string
}
```

**Frontend Uses**:
```javascript
// Multiple competing fields
post.media              // New unified
post.mediaUrl           // Old single URL
post.mediaUrls          // Old array
post.thumbnailUrl       // Separate thumbnail
post.full_picture       // Facebook-specific (platformSpecific)
post.children           // Instagram carousel
```

**Problem**: Frontend components check ALL fields with complex priority logic instead of using unified `media` array.

### 4. **Architecture Violations**

| Issue | Location | Clean Arch Violation | Fix |
|-------|----------|---------------------|-----|
| **PostCard directly accesses platform fields** | PostCard.jsx line 23-29 | Business logic in UI component | ✅ Move to service layer |
| **Preview has inline getMediaSrc** | Preview.jsx line 66-72 | Helper function inside component | ✅ Extract to utility |
| **PostDetailModal duplicates feed preview** | PostDetailModal.jsx line 400+ | Two separate renderers for FB/IG | ✅ Reuse Preview component |
| **Formatters scattered** | PageInsights, formatters.js | Duplicate number formatting | ✅ Single source of truth |
| **mediaHelpers in TWO locations** | utils/, features/posts/utils/ | Unclear which is canonical | ✅ Consolidate to ONE |

---

## 🎯 PHASE 1: FOUNDATION (Priority: CRITICAL)

### Step 1.1: Create `postNormalizer.js`
**File**: `client-class/src/utils/postNormalizer.js`

**Purpose**: Single source of truth for transforming API data to display-ready format

```javascript
/**
 * Normalize post data from API to unified structure
 * Handles Facebook, Instagram, Google, scheduled posts
 */
export const normalizePost = (rawPost) => {
  // Priority: Use new unified structure first
  const media = rawPost.media || buildLegacyMedia(rawPost);
  const mediaType = rawPost.mediaType || inferMediaType(media, rawPost);
  
  return {
    id: rawPost.id,
    platform: rawPost.platform,
    content: rawPost.message || rawPost.caption || rawPost.content || '',
    
    // Unified media
    media,                    // Array<{ type, url, thumbnailUrl }>
    mediaType,                // 'video' | 'carousel' | 'image' | 'link' | 'text'
    
    // Links
    link: rawPost.link || rawPost.sharedLink || rawPost.permalink_url,
    
    // Account
    account: normalizeAccount(rawPost),
    
    // Engagement
    engagement: normalizeEngagement(rawPost),
    
    // Timestamps
    createdAt: rawPost.created_time || rawPost.createdAt,
    scheduledAt: rawPost.scheduled_publish_time || rawPost.scheduledAt,
    
    // Flags
    isReel: rawPost.isReel || rawPost.media_product_type === 'REELS',
    isStory: rawPost.media_product_type === 'STORY',
    isDraft: rawPost.status === 'DRAFT'
  };
};

// Helper: Build media array from legacy fields
const buildLegacyMedia = (post) => {
  // Facebook children (carousel)
  if (post.children?.length) {
    return post.children.map(child => ({
      type: child.media_type === 'VIDEO' ? 'video' : 'image',
      url: child.media_url,
      thumbnailUrl: child.thumbnail_url || child.media_url
    }));
  }
  
  // mediaUrls array
  if (post.mediaUrls?.length) {
    return post.mediaUrls.map(url => ({
      type: isVideoUrl(url) ? 'video' : 'image',
      url,
      thumbnailUrl: post.thumbnailUrl || url
    }));
  }
  
  // Single mediaUrl
  if (post.mediaUrl) {
    return [{
      type: isVideoUrl(post.mediaUrl) ? 'video' : 'image',
      url: post.mediaUrl,
      thumbnailUrl: post.thumbnailUrl || post.mediaUrl
    }];
  }
  
  // Facebook full_picture
  if (post.platformSpecific?.full_picture || post.full_picture) {
    return [{
      type: 'image',
      url: post.platformSpecific?.full_picture || post.full_picture,
      thumbnailUrl: post.platformSpecific?.full_picture || post.full_picture
    }];
  }
  
  return [];
};

const inferMediaType = (media, post) => {
  if (post.link && media.length === 0) return 'link';
  if (post.isReel) return 'video';
  if (media.length > 1) return 'carousel';
  if (media.length === 1) return media[0].type;
  return 'text';
};

const normalizeAccount = (post) => ({
  name: post.account?.name || post.pageName || 'Unknown',
  avatar: post.account?.avatarUrl || post.account?.avatar,
  platform: post.platform
});

const normalizeEngagement = (post) => ({
  likes: post.engagement?.totalReactions || post.like_count || 0,
  comments: post.engagement?.totalComments || post.comments_count || 0,
  shares: post.engagement?.totalShares || post.shares_count || 0,
  saves: post.engagement?.totalSave || post.save_count || 0
});
```

**Impact**: Eliminates all priority logic scattered across components

---

### Step 1.2: Create Unified `MediaDisplay.jsx`
**File**: `client-class/src/components/MediaDisplay/MediaDisplay.jsx`

**Purpose**: Single reusable component for all media rendering

```jsx
/**
 * Unified Media Display Component
 * Modes: 'grid' | 'single' | 'carousel' | 'story' | 'reel'
 */
const MediaDisplay = ({ 
  media,              // Array<{ type, url, thumbnailUrl }>
  mediaType,          // 'video' | 'carousel' | 'image' | 'link' | 'text'
  mode = 'grid',      // Display mode
  activeIndex = 0,    // Current slide for carousel
  onMediaClick,       // Click handler
  onPrev,             // Carousel prev
  onNext,             // Carousel next
  showNavigation = true,
  className = ''
}) => {
  if (!media || media.length === 0) {
    return mode === 'reel' || mode === 'story' 
      ? <MediaPlaceholder dark /> 
      : <MediaPlaceholder />;
  }

  // Single media
  if (media.length === 1 && mode !== 'carousel') {
    const item = media[0];
    return (
      <div className={`relative ${className}`} onClick={() => onMediaClick?.(0)}>
        {item.type === 'video' ? (
          <video src={item.url} poster={item.thumbnailUrl} controls playsInline />
        ) : (
          <img src={item.url || item.thumbnailUrl} alt="Media" />
        )}
      </div>
    );
  }

  // Carousel/Grid
  if (mode === 'carousel') {
    return <CarouselView media={media} activeIndex={activeIndex} onPrev={onPrev} onNext={onNext} />;
  }

  // Grid layout (2/3/4 items)
  return <GridView media={media} onMediaClick={onMediaClick} />;
};

export default MediaDisplay;
```

**Sub-components**:
- `MediaPlaceholder.jsx` - Empty state
- `CarouselView.jsx` - Slideshow with nav
- `GridView.jsx` - Instagram/FB grid (1/2/3/4 layout logic)

---

### Step 1.3: Consolidate `mediaHelpers.js`
**Actions**:
1. ✅ **Delete** `features/posts/utils/mediaHelpers.js`
2. ✅ **Keep** `utils/mediaHelpers.js` as single source
3. ✅ **Add missing functions** from Preview/PostCard:

```javascript
// utils/mediaHelpers.js

// NEW: Unified media source getter (replaces getMediaSrc in Preview)
export const getMediaSource = (mediaItem) => {
  if (!mediaItem) return '';
  
  // Handle File objects (during upload)
  if (mediaItem instanceof File) {
    return URL.createObjectURL(mediaItem);
  }
  
  // MediaItem object
  return mediaItem.url || mediaItem.thumbnailUrl || '';
};

// KEEP: getDisplayMediaUrl (first media or fallback)
// KEEP: isVideoMedia
// KEEP: postHasVideo
// KEEP: getMediaTypeLabel

// REMOVE duplicate isVideoMedia from postValidation.js
```

4. ✅ **Update imports** across all components to use `utils/mediaHelpers`

---

### Step 1.4: Consolidate Formatters
**Actions**:
1. ✅ **Delete** inline `formatNumber` from `PageInsights.jsx`
2. ✅ **Import** from `pages/insights/utils/formatters.js`
3. ✅ **Export** formatters centrally:

```javascript
// utils/formatters.js (NEW central file)
export { formatNumber, formatDate, formatDateTime } from '@/pages/insights/utils/formatters';

// Future: Add more formatters here
export const formatEngagement = (num) => formatNumber(num);
export const formatPercentage = (val) => `${val.toFixed(1)}%`;
```

---

## 🏗️ PHASE 2: COMPONENT REFACTORING (Priority: HIGH)

### Step 2.1: Refactor `PostCard.jsx`
**File**: `client-class/src/features/posts/components/PostCard.jsx`

**Changes**:
```jsx
import { normalizePost } from '@/utils/postNormalizer';
import MediaDisplay from '@/components/MediaDisplay/MediaDisplay';

const PostCard = ({ post: rawPost }) => {
  const post = normalizePost(rawPost);  // ✅ Normalize once
  
  const typeInfo = getPostTypeInfo(post);  // ✅ Move to helper
  
  return (
    <div className="post-card">
      {/* Account header - unchanged */}
      
      {/* REPLACE entire renderMedia() with: */}
      <MediaDisplay 
        media={post.media}
        mediaType={post.mediaType}
        mode="grid"
        className="aspect-square"
      />
      
      {/* Engagement footer - use normalized data */}
      <div>
        <span>{post.engagement.likes} likes</span>
        <span>{post.engagement.comments} comments</span>
      </div>
    </div>
  );
};
```

**Removed**: 82 lines of `renderMedia()` logic → Replaced with 6-line MediaDisplay

---

### Step 2.2: Refactor `Preview.jsx`
**File**: `client-class/src/features/posts/components/Preview.jsx`

**Changes**:
```jsx
import { normalizePost } from '@/utils/postNormalizer';
import MediaDisplay from '@/components/MediaDisplay/MediaDisplay';

const Preview = ({ data, platform, user, isReel, isStory, activeIndex }) => {
  // ✅ Normalize input data
  const post = normalizePost({ ...data, platform });
  
  // ✅ Remove getMediaSrc (use helper)
  // ✅ Remove isVideo (use helper)
  
  if (isReel || isStory) {
    return (
      <div className="preview-immersive">
        <MediaDisplay 
          media={post.media}
          mediaType={post.mediaType}
          mode={isReel ? 'reel' : 'story'}
          activeIndex={activeIndex}
          showNavigation={post.media.length > 1}
        />
        {/* Overlay UI unchanged */}
      </div>
    );
  }
  
  // Feed preview
  return (
    <div className="preview-feed">
      <MediaDisplay 
        media={post.media}
        mediaType={post.mediaType}
        mode={post.media.length > 1 ? 'grid' : 'single'}
      />
      {/* Rest of feed UI */}
    </div>
  );
};
```

**Removed**: 100+ lines of media rendering → Reuse MediaDisplay

---

### Step 2.3: Refactor `PostDetailModal.jsx`
**File**: `client-class/src/features/planner/components/PostDetailModal.jsx`

**Current**: 1210 lines with separate `renderInstagramFeedPreview` and `renderFacebookFeedPreview`

**Changes**:
```jsx
import Preview from '@/features/posts/components/Preview';

// ✅ DELETE renderInstagramFeedPreview (400 lines)
// ✅ DELETE renderFacebookFeedPreview (350 lines)

// ✅ REPLACE with:
renderFeedPreview = (displayPost, loading) => {
  if (loading) return <PreviewSkeleton />;
  
  return (
    <div className="feed-preview-container">
      <h4>Feed preview</h4>
      <Preview 
        data={displayPost}
        platform={displayPost.platform}
        user={displayPost.account}
        isPublished={true}
        metrics={displayPost.engagement}
      />
    </div>
  );
};
```

**Removed**: 750+ duplicate lines → Reuse Preview component

---

## 🔧 PHASE 3: BACKEND OPTIMIZATION (Priority: MEDIUM)

### Step 3.1: Optimize `post.mapper.ts`
**File**: `server/src/mappers/post.mapper.ts`

**Current Issue**: Re-computes `mediaType` even when `raw.mediaType` exists

**Change**:
```typescript
determineMediaType(raw: RawPostData, media: MediaItemDTO[]): PostDTO['mediaType'] {
  // ✅ Use precomputed value from aggregator if available
  if (raw.mediaType) {
    return raw.mediaType;
  }
  
  // Fallback: compute manually (for legacy data)
  return determineMediaTypeUtil(media, { 
    hasSharedLink: !!raw.sharedLink, 
    isReel: raw.isReel 
  });
}
```

**Impact**: Avoid redundant computation for 100% of posts from aggregator

---

### Step 3.2: Add `mediaType` to Instagram Aggregator
**File**: `server/src/services/orchestrators/aggregator.orchestrator.ts`

**Current**: Facebook & Google have `mediaType`, Instagram missing

**Add**:
```typescript
// In fetchInstagramPosts()
const media = buildMediaFromInstagramPost(p);
const mediaType = determineMediaType(media, { 
  isReel: p.media_product_type === 'REELS' 
});

return {
  // ... existing fields
  media,
  mediaType,  // ✅ ADD
};
```

---

## 🧹 PHASE 4: CLEANUP (Priority: LOW)

### Step 4.1: Remove Duplicate Files
**Delete**:
- ✅ `features/posts/utils/mediaHelpers.js` (if duplicate)
- ✅ Inline `formatNumber` from `PageInsights.jsx`

### Step 4.2: Update All Imports
**Global Find & Replace**:
```
FROM: import { isVideoMedia } from '@/features/posts/utils/postValidation'
TO:   import { isVideoMedia } from '@/utils/mediaHelpers'
```

### Step 4.3: Extract PostCard Type Logic
**Create**: `utils/postTypeHelpers.js`

```javascript
export const getPostTypeInfo = (post) => {
  if (post.isDraft) return { label: 'Draft', icon: FileText, color: '...' };
  if (post.platform === 'instagram') {
    if (post.isReel) return { label: 'Reel', icon: Video, ... };
    if (post.isStory) return { label: 'Story', icon: Layers, ... };
    // etc
  }
  // Facebook logic
};
```

**Use in**: PostCard, CalendarPostCard

---

## 📊 IMPACT SUMMARY

| Metric | Before | After | Reduction |
|--------|--------|-------|-----------|
| **PostCard.jsx** | 233 lines | ~120 lines | **-48%** |
| **Preview.jsx** | 439 lines | ~250 lines | **-43%** |
| **PostDetailModal.jsx** | 1210 lines | ~450 lines | **-63%** |
| **Duplicate functions** | 5 instances | 1 canonical | **-80%** |
| **Media rendering logic** | 3 implementations | 1 component | **-67%** |
| **Total LOC reduction** | ~1882 lines | ~820 lines | **-56%** |

---

## ✅ VERIFICATION CHECKLIST

After each phase:

**Phase 1 (Foundation)**:
- [ ] `postNormalizer.js` handles all API formats (FB, IG, Google, scheduled)
- [ ] `MediaDisplay.jsx` renders single/carousel/grid correctly
- [ ] All imports use `utils/mediaHelpers` (no duplicates)
- [ ] `formatNumber` only in `formatters.js`

**Phase 2 (Components)**:
- [ ] PostCard uses normalizer + MediaDisplay
- [ ] Preview reuses MediaDisplay (Reel/Story/Feed modes)
- [ ] PostDetailModal reuses Preview component
- [ ] No media rendering logic duplicated

**Phase 3 (Backend)**:
- [ ] `post.mapper` uses `raw.mediaType` when available
- [ ] Instagram posts include `mediaType` from aggregator
- [ ] All platforms return consistent RawPost structure

**Phase 4 (Cleanup)**:
- [ ] No duplicate files exist
- [ ] All imports point to canonical helpers
- [ ] Type helpers extracted to shared utility

---

## 🚀 EXECUTION ORDER

1. **Phase 1.1** → Create `postNormalizer.js` (Foundation)
2. **Phase 1.3** → Consolidate `mediaHelpers.js` (Remove duplicates)
3. **Phase 1.2** → Create `MediaDisplay.jsx` (Reusable component)
4. **Phase 1.4** → Consolidate formatters
5. **Phase 2.1** → Refactor PostCard (Quick win)
6. **Phase 2.2** → Refactor Preview (Medium complexity)
7. **Phase 2.3** → Refactor PostDetailModal (High impact)
8. **Phase 3** → Backend optimizations
9. **Phase 4** → Final cleanup

**Estimated Time**:
- Phase 1: 3-4 hours
- Phase 2: 5-6 hours
- Phase 3: 2 hours
- Phase 4: 1 hour
- **Total**: ~12 hours

**Risk Level**: LOW (incremental changes, existing tests verify functionality)
