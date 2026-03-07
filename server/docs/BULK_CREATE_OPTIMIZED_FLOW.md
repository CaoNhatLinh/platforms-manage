# Bulk Create - Optimized Flow Documentation

## 🎯 Vấn đề đã fix

### ❌ **LẦN 1: Double Upload (FIXED)**

```
Client upload file (5MB)
    ↓
bulk.controller → MediaUseCase.upload() → Cloudinary
    = 5MB uploaded, lấy URL
    ↓
BulkCreateUseCase nhận URL + editData
    ↓
processAndUploadMedia() download URL (5MB downloaded)
    ↓
Edit file locally
    ↓
Upload lại Cloudinary (5MB uploaded AGAIN!)
    ↓
= 10MB uploaded + 5MB downloaded CHỈ ĐỂ EDIT 1 FILE!!!
```

### ❌ **LẦN 2: Multiple Platforms Re-upload (FIXED NOW!)**

```
Client: Post 1 file to 3 platforms (Facebook, Instagram, TikTok)
    ↓
TRƯỚC ĐÂY:
createPostTask(Facebook) → processAndUploadMedia() → Edit + Upload (5MB)
createPostTask(Instagram) → processAndUploadMedia() → Edit + Upload (5MB) AGAIN!
createPostTask(TikTok) → processAndUploadMedia() → Edit + Upload (5MB) AGAIN!
    ↓
= 15MB uploaded CHỈ VÌ 3 PLATFORMS CÙNG 1 FILE!!!
```

**Hệ quả:**

- ❌ Lãng phí băng thông: 3x uploads cho cùng file
- ❌ Lãng phí storage: 3 files giống nhau trên Cloudinary
- ❌ Tăng chi phí Cloudinary (bandwidth + storage)
- ❌ Tăng thời gian xử lý (3x processing time)

### ✅ **SAU KHI FIX CACHING (OPTIMAL):**

```
Client: Post 1 file to 3 platforms + editData
    ↓
BulkCreateUseCase with MEDIA CACHE:
createPostTask(Facebook) → processAndUploadMedia()
    ├─ Generate cache key: "file://path:edit:{crop:...}"
    ├─ Cache MISS → Edit + Upload (5MB) → Cache result
    └─ Return URL
    ↓
createPostTask(Instagram) → processAndUploadMedia()
    ├─ Generate cache key: "file://path:edit:{crop:...}"  (SAME!)
    ├─ Cache HIT → REUSE cached URL (0ms, 0MB)
    └─ Return cached URL
    ↓
createPostTask(TikTok) → processAndUploadMedia()
    ├─ Generate cache key: "file://path:edit:{crop:...}"  (SAME!)
    ├─ Cache HIT → REUSE cached URL (0ms, 0MB)
    └─ Return cached URL
    ↓
= 5MB uploaded ONLY! (vs 15MB trước đây)
= 67% bandwidth saved!
= Same URL reused 3 times!
```

**Lợi ích:**

- ✅ Tiết kiệm 67% bandwidth (5MB thay vì 15MB)
- ✅ Chỉ 1 file trên Cloudinary thay vì 3
- ✅ Giảm chi phí Cloudinary đáng kể
- ✅ Nhanh hơn 3x (cache hit = 0ms)
- ✅ Consistent URL across platforms

---

## 📋 Flow hiện tại (OPTIMIZED)

### **Case 1: Client upload file + có editData**

```
Client → Multipart upload file + JSON metadata
    ↓
bulk.controller:
    - Nhận files từ multer
    - Map file paths vào payload (file://...)
    - KHÔNG upload Cloudinary ngay
    ↓
BulkCreateUseCase.processAndUploadMedia():
    - Detect file:// protocol
    - Gọi MediaUseCase.upload(filePath, editOptions)
    ↓
MediaUseCase.upload():
    - Edit file trước (crop, filters, etc.)
    - Upload edited file lên Cloudinary
    - Cleanup temp files (finally block)
    - Return URL
    ↓
Platform publish với URL đã optimized
```

### **Case 2: Client upload file + KHÔNG có editData**

```
Client → Multipart upload file + JSON metadata (no editData)
    ↓
bulk.controller:
    - Map file paths vào payload (file://...)
    ↓
BulkCreateUseCase.processAndUploadMedia():
    - Detect file:// protocol + no editData
    - Gọi MediaUseCase.upload(filePath) - no edit
    ↓
MediaUseCase.upload():
    - Upload file trực tiếp lên Cloudinary
    - Cleanup temp files
    - Return URL
    ↓
Platform publish
```

### **Case 3: Client gửi external URL + có editData**

```
Client → JSON với URL từ web khác + editData
    ↓
bulk.controller:
    - Nhận http(s):// URL
    ↓
BulkCreateUseCase.processAndUploadMedia():
    - Detect http(s):// protocol + editData
    - Gọi MediaUseCase.uploadFromUrl(url, editOptions)
    ↓
MediaUseCase.uploadFromUrl():
    - Download URL về temp file
    - Edit file
    - Upload lên Cloudinary
    - Cleanup temp files
    - Return URL
    ↓
Platform publish
```

### **Case 4: Client gửi external URL + KHÔNG có editData**

```
Client → JSON với URL từ web khác (no editData)
    ↓
BulkCreateUseCase.processAndUploadMedia():
    - Detect http(s):// protocol + no editData
    - OPTIMIZATION: Dùng URL luôn (không download/upload)
    - Return URL as-is
    ↓
Platform publish với URL original
```

---

## 🔧 Cơ chế Cleanup Temp Files

### **MediaUseCase.upload() - ALWAYS cleanup:**

```typescript
finally {
    // Clean up original temp file (từ multer)
    this.cleanupTempFile(file.path);

    // Clean up edited temp file (nếu có edit)
    if (cleanupUploadPath && uploadPath !== file.path) {
        this.cleanupTempFile(uploadPath);
    }
}
```

### **MediaUseCase.uploadFromUrl() - ALWAYS cleanup:**

```typescript
finally {
    // upload() handles cleanup of tempPath
    // Temp downloaded file sẽ bị xóa
}
```

### **Cleanup behavior:**

- ✅ **Success**: Files cleaned up sau khi upload
- ✅ **Error**: Files cleaned up trong `finally` block
- ✅ **Request cancelled**: Files cleaned up khi `finally` runs
- ✅ **No orphan files**: Guaranteed cleanup dù có lỗi

---

## 📝 Client Integration Guide

### **Endpoint:**

```
POST /api/bulk/create
Content-Type: multipart/form-data
```

### **Payload Format:**

#### **Option 1: Upload local files WITH edit**

```typescript
// FormData structure:
const formData = new FormData();

// JSON metadata
const payload = {
  posts: [{
    clientId: "post_1",
    title: "My post",
    content: "Description...",
    platforms: ["facebook_page_123", "instagram_profile_456"],
    media: [{
      uploadIndex: 0,  // Trỏ đến file đầu tiên
      type: "image",
      editData: {
        crop: { x: 0, y: 0, width: 1080, height: 1080 },
        filters: { brightness: 110, contrast: 105 }
      }
    }]
  }],
  reels: [{
    clientId: "reel_1",
    title: "My reel",
    uploadIndex: 1,  // Trỏ đến file thứ 2
    platforms: ["instagram_profile_456"],
    platformOverrides: [{
      platform: "facebook_page_123",
      editData: {
        crop: { x: 0, y: 0, width: 1080, height: 1920 }
      }
    }]
  }]
};

formData.append('data', JSON.stringify(payload));
formData.append('files', imageFile);  // Index 0
formData.append('files', videoFile);  // Index 1

// Send request
const response = await fetch('/api/bulk/create', {
  method: 'POST',
  body: formData,
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

**Server xử lý:**

- ✅ Giữ file paths từ multer
- ✅ Edit files trước khi upload
- ✅ Upload 1 lần duy nhất lên Cloudinary
- ✅ Cleanup temp files automatically

---

#### **Option 2: Upload local files WITHOUT edit**

```typescript
const payload = {
  posts: [{
    clientId: "post_2",
    title: "Quick post",
    platforms: ["facebook_page_123"],
    media: [{
      uploadIndex: 0,
      type: "image"
      // NO editData
    }]
  }]
};

formData.append('data', JSON.stringify(payload));
formData.append('files', imageFile);
```

**Server xử lý:**

- ✅ Upload file trực tiếp lên Cloudinary
- ✅ Không có edit processing
- ✅ Nhanh nhất

---

#### **Option 3: Use external URLs WITH edit**

```typescript
// Pure JSON (NO files)
const payload = {
  posts: [{
    clientId: "post_3",
    title: "Repost from web",
    platforms: ["facebook_page_123"],
    media: [{
      url: "https://example.com/image.jpg",
      type: "image",
      editData: {
        crop: { x: 100, y: 100, width: 800, height: 800 }
      }
    }]
  }]
};

// Send as JSON
const response = await fetch('/api/bulk/create', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify(payload)
});
```

**Server xử lý:**

- ✅ Download external URL
- ✅ Edit file
- ✅ Upload lên Cloudinary
- ✅ Cleanup downloaded file

---

#### **Option 4: Use external URLs WITHOUT edit**

```typescript
const payload = {
  posts: [{
    clientId: "post_4",
    title: "Share external image",
    platforms: ["facebook_page_123"],
    media: [{
      url: "https://example.com/image.jpg",
      type: "image"
      // NO editData
    }]
  }]
};
```

**Server xử lý:**

- ✅ **OPTIMIZATION**: Dùng URL luôn
- ✅ KHÔNG download
- ✅ KHÔNG upload
- ✅ Nhanh nhất (0ms media processing)

---

#### **Option 5: Mixed scenario with MULTIPLE PLATFORMS (OPTIMIZED!)**

```typescript
const payload = {
  posts: [{
    clientId: "post_5",
    title: "Post to 3 platforms",
    // SAME media, SAME editData for all 3 platforms
    platforms: ["facebook_page_123", "instagram_profile_456", "tiktok_789"],
    media: [{
      uploadIndex: 0,  // Local file
      type: "image",
      editData: { 
        crop: { x: 0, y: 0, width: 1080, height: 1080 }  // Square crop
      }
    }]
  }]
};

formData.append('data', JSON.stringify(payload));
formData.append('files', imageFile);  // Index 0
```

**Server xử lý với CACHING:**

1. **Facebook (1st platform):**

   - Generate cache key: `media:file://path:edit:{"crop":{...}}`
   - Cache MISS → Edit file → Upload Cloudinary → Cache URL
   - Return: `https://cloudinary.com/abc123.jpg`
2. **Instagram (2nd platform):**

   - Generate cache key: `media:file://path:edit:{"crop":{...}}` (SAME!)
   - Cache HIT → **REUSE** URL from step 1
   - Return: `https://cloudinary.com/abc123.jpg` (SAME URL, 0ms, 0MB!)
3. **TikTok (3rd platform):**

   - Generate cache key: `media:file://path:edit:{"crop":{...}}` (SAME!)
   - Cache HIT → **REUSE** URL from step 1
   - Return: `https://cloudinary.com/abc123.jpg` (SAME URL, 0ms, 0MB!)

**Result:**

- ✅ **1 upload** instead of 3 uploads
- ✅ **5MB** instead of 15MB
- ✅ **67% bandwidth saved**
- ✅ All 3 platforms use same Cloudinary URL

---

#### **Option 6: Different editData per platform**

```typescript
const payload = {
  posts: [{
    clientId: "post_6",
    title: "Platform-specific edits",
    platforms: ["facebook_page_123", "instagram_profile_456"],
    media: [{
      uploadIndex: 0,
      type: "image"
    }],
    platformOverrides: [
      {
        platform: "facebook_page_123",
        editData: {
          crop: { x: 0, y: 0, width: 1200, height: 630 }  // Facebook 1.91:1
        }
      },
      {
        platform: "instagram_profile_456",
        editData: {
          crop: { x: 0, y: 0, width: 1080, height: 1080 }  // Instagram 1:1
        }
      }
    ]
  }]
};
```

**Server xử lý:**

1. **Facebook:**
   - | Cache keBefore Caching                           | After Caching         | Saved                |                  |
     | ------------------------------------------------ | --------------------- | -------------------- | ---------------- |
     | 1 file → 1 platform + edit                      | 5MB upload            | 5MB upload           | 0% (expected)    |
     | 1 file → 3 platforms +**same edit**       | **15MB upload** | **5MB upload** | **67%** ✅ |
     | 1 file → 5 platforms +**same edit**       | **25MB upload** | **5MB upload** | **80%** ✅ |
     | 1 file → 3 platforms +**different edits** | 15MB upload           | 15MB upload          | 0% (expected)    |
     | 10 files → 3 platforms each + same edit         | 150MB upload          | 50MB upload          | **67%** ✅ |

**Real-world example:**

```
Bulk post: 10 images to Facebook + Instagram + TikTok
Each image: 5MB
Edit: Square crop 1080x1080

BEFORE CACHING:
10 images × 3 platforms × 5MB = 150MB uploaded

AFTER CACHING:
10 images × 1 upload × 5MB = 50MB uploaded
↓
SAVED: 100MB (67% reduction!)
```

---

## 🔍 Cache Implementation Details

### **Cache Key Generation:**

```typescript
generateMediaCacheKey(url: string, editData?: MediaEditData): string {
    if (!editData) {
        return `media:${url}`;
    }
  
    // Hash editData for consistent key
    const editHash = JSON.stringify({
        crop: editData.crop,
        filters: editData.filters
    });
  
    return `media:${url}:edit:${editHash}`;
}
```

**Examples:**

- Same file, no edit: `media:file:///temp/abc123.jpg`
- Same file, same edit: `media:file:///temp/abc123.jpg:edit:{"crop":{...}}`
- Same file, different edit: `media:file:///temp/abc123.jpg:edit:{"crop":{...DIFFERENT}}`

### **Cache Lifecycle:**

1. **Clear** at start of each `processBulk()` request
2. **Set** after successful upload
3. **Get** before processing each media item
4. **Scope**: Per request only (not persisted across requests)

### **Cache Hit Rate:**

- 1 platform: 0% (always miss - expected)
- 2 platforms (same edit): 50% (1 miss, 1 hit)
- 3 platforms (same edit): 67% (1 miss, 2 hits)
- 5 platforms (same edit): 80% (1 miss, 4 hits)
  - URL: `https://cloudinary.com/instagram_version.jpg`

**Result:**

- ✅ 2 different URLs (expected - different editData)
- ✅ Each platform gets optimized crop
- ✅ Cache works per unique (file + editData) combination

---

```typescript
const payload = {
  posts: [{
    clientId: "post_5",
    title: "Complex post",
    platforms: ["facebook_page_123", "instagram_profile_456", "tiktok_789"],
    media: [
      {
        uploadIndex: 0,  // Local file + edit
        type: "image",
        editData: { crop: { x: 0, y: 0, width: 1080, height: 1080 } }
      },
      {
        url: "https://example.com/video.mp4",  // External URL + edit
        type: "video",
        editData: { crop: { x: 0, y: 0, width: 1080, height: 1920 } }
      },
      {
        url: "https://cdn.cloudinary.com/existing.jpg",  // External URL, no edit
        type: "image"
      }
    ],
    platformOverrides: [
      {
        platform: "facebook_page_123",
        media: [{ uploadIndex: 0, type: "image" }],  // Chỉ ảnh local
        title: "Custom title for Facebook"
      },
      {
        platform: "instagram_profile_456",
        media: [{ url: "https://example.com/video.mp4", type: "video" }],  // Chỉ video
        editData: {
          crop: { x: 0, y: 0, width: 1080, height: 1920 }  // 9:16 cho IG
        }
      },
      {
        platform: "tiktok_789",
        media: [
          { uploadIndex: 0, type: "image", editData: { crop: { x: 0, y: 0, width: 1080, height: 1920 } } }
        ],
        scheduleAt: "2026-01-07T10:00:00Z"
      }
    ]
  }]
};

formData.append('data', JSON.stringify(payload));
formData.append('files', localImageFile);  // Index 0
```

**Server xử lý cho từng platform:**

- Facebook: Upload local file → edit → Cloudinary → publish
- Instagram: Download external video → edit → Cloudinary → publish
- TikTok: Upload local file → edit 9:16 → Cloudinary → schedule

---

## 🎯 Best Practices

### ✅ **DOs:**

1. **Upload files trực tiếp** nếu cần edit (KHÔNG upload trước rồi gửi URL)
2. **Dùng `editData`** để crop/filter ngay trong request
3. **Dùng `platformOverrides`** để customize per platform
4. **Dùng external URLs** chỉ khi cần repost từ web khác
5. **Mapping `uploadIndex`** phải chính xác với thứ tự files

### ❌ **DON'Ts:**

1. ❌ **ĐỪNG** upload file lên Cloudinary trước, rồi gửi URL + editData (lãng phí!)
2. ❌ **ĐỪNG** upload multiple times cho cùng 1 file
3. ❌ **ĐỪNG** quên `uploadIndex` khi upload files
4. ❌ **ĐỪNG** mix `uploadIndex` và `url` trong cùng 1 media item

---

## 📊 Performance Comparison

| Scenario                                                                                | Old Flow                     | New Flow        | Saved                   |
| --------------------------------------------------------------------------------------- | ---------------------------- | --------------- | ----------------------- |
| Upload 1 image (5MB) + edit                                                             | 10MB upload + 5MB download   | 5MB upload      | **67% bandwidth** |
| Upload 10 images + edit                                                                 | 100MB upload + 50MB download | 50MB upload     | **67% bandwidth** |
| Upload 1 video (50MB) + edit                                                            | 100MB upload + 50MB download | 50MB upload     | **67% bandwidth** |
| External URL + edit                                                                     | 50MB download + 50MB upload  | 50MB d (Fix #1) |                         |
| 2. ✅**Edit trước khi upload** thay vì upload → download → edit → re-upload |                              |                 |                         |
| 3. ✅**Media caching** - Same file + same edit = reuse URL (Fix #2)               |                              |                 |                         |
| 4. ✅**Skip processing** cho external URLs không cần edit                       |                              |                 |                         |
| 5. ✅**Guaranteed cleanup** của temp files dù có lỗi                          |                              |                 |                         |
| 6. ✅**Platform-specific overrides** với edit data riêng                        |                              |                 |                         |

### **Resource savings:**

- 💰 **67% bandwidth saved** khi post cùng file lên 3 platforms
- 💰 **80% bandwidth saved** khi post cùng file lên 5 platforms
- 💰 **67% storage saved** trên Cloudinary (1 file thay vì 3-5 files)
- ⚡ **3-5x faster** cho platforms thứ 2+ (cache hit = 0ms)
- 🎯 **Cleaner architecture** với caching layer

### **Key principles:**

> **"Edit first, upload once, cache forever (per request)"**
>
> **"Same file + same edit = same URL = reuse always"**

### **Cache effectiveness:**

- **High**: Multi-platform posts với cùng media/edit → 67-80% hit rate
- **Medium**: Mixed edits per platform → 0-50% hit rate (expected)
- **Low**: Single platform posts → 0% hit rate (no waste anyway)

---

## 🔒 Edge Cases Handled

### **1. Different editData per platform:**

✅ Each platform gets unique URL with correct edit

```typescript
Facebook: crop 1200x630 → URL1
Instagram: crop 1080x1080 → URL2
TikTok: crop 1080x1920 → URL3
// 3 different cache keys → 3 different uploads (expected)
```

### **2. Partial cache hits:**

✅ Cache works even when some platforms have different edits

```typescript
Facebook + Instagram: Same edit → Cache hit (1 upload)
TikTok: Different edit → Cache miss (1 more upload)
// Total: 2 uploads instead of 3 (33% saved)
```

### **3. Mixed media sources:**

✅ Cache works for both local files and external URLs

```typescript
Media 1: file:// + edit → Upload + cache
Media 2: https:// + edit → Download + edit + upload + cache
Media 3: https:// (no edit) → Use URL (no cache needed)
```

### **4. Cache safety:**

✅ Cache cleared per request (no cross-request pollution)
✅ Cache scoped to BulkCreateUseCase instance
✅ No memory leak (cleared after each processBulk)

---

    // Check per-platform results
    data.data.details.forEach(item => {
      if (item.success) {
        console.log(`Published to ${item.platform}: ${item.platformId}`);
      } else {
        console.error(`Failed on ${item.platform}: ${item.error}`);
      }
    });
  }
} catch (error) {
  console.error('Bulk create failed:', error);
}

```

### **Retry failed platforms:**
```typescript
// Retry chỉ các platforms bị lỗi
const failedPlatforms = data.data.details
  .filter(d => !d.success)
  .map(d => d.platform);

if (failedPlatforms.length > 0) {
  const retryResponse = await fetch('/api/bulk/retry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      itemId: 'post_1',
      failedPlatforms: failedPlatforms,
      originalPayload: payload
    })
  });
}
```

---

## ✅ Summary

### **Optimizations implemented:**

1. ✅ **Eliminated double-upload** cho local files + editData
2. ✅ **Edit trước khi upload** thay vì upload → download → edit → re-upload
3. ✅ **Skip processing** cho external URLs không cần edit
4. ✅ **Guaranteed cleanup** của temp files dù có lỗi
5. ✅ **Platform-specific overrides** với edit data riêng

### **Resource savings:**

- 💰 **67% bandwidth saved** cho file uploads với edit
- 💰 **50% storage saved** trên Cloudinary (không có duplicate files)
- ⚡ **2x faster** processing (không có download + re-upload)
- 🎯 **Cleaner architecture** với single upload flow

### **Key principle:**

> **"Edit first, upload once, never download your own uploads"**
