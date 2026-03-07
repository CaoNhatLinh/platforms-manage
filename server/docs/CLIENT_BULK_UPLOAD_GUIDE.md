# Client Guide: Bulk Upload với Media Processing

## Tổng Quan Luồng Xử Lý

### 🔄 Flow Diagram

```
┌──────────────────────────────────────────────────────────────┐
│  CLIENT                                                      │
├──────────────────────────────────────────────────────────────┤
│  1. Upload files → GET URLs                                  │
│  2. Build request payload với URLs/files + edit data         │
│  3. Call POST /api/bulk/create                               │
└────────────────┬─────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────┐
│  SERVER - Media Processing Layer                            │
├──────────────────────────────────────────────────────────────┤
│  For each media item:                                        │
│                                                              │
│  Case 1: URL + edit data                                    │
│    → Download → Edit → Upload Cloudinary → New URL          │
│                                                              │
│  Case 2: URL + no edit                                      │
│    → Use original URL                                       │
│                                                              │
│  Case 3: File path + edit data                              │
│    → Edit → Upload Cloudinary → URL                         │
│                                                              │
│  Case 4: File path + no edit                                │
│    → Upload Cloudinary → URL                                │
└────────────────┬─────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────┐
│  SERVER - Platform Publishing                                │
├──────────────────────────────────────────────────────────────┤
│  Publish to Facebook, Instagram, TikTok với URLs đã xử lý   │
└──────────────────────────────────────────────────────────────┘
```

---

## 🎯 Client Implementation Guide

### Option 1: Upload Files Trước (Recommended)

**Ưu điểm:**
- ✅ Kiểm soát tốt hơn
- ✅ Có thể preview media trước khi bulk create
- ✅ Dễ handle errors
- ✅ Có thể reuse URLs

**Luồng:**

```typescript
// Step 1: Upload từng file để lấy URL
async function uploadMediaFiles(files: File[]): Promise<string[]> {
  const urls: string[] = [];
  
  for (const file of files) {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch('/api/media/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });
    
    const result = await response.json();
    urls.push(result.data.url); // Cloudinary URL
  }
  
  return urls;
}

// Step 2: Build bulk request với URLs + edit data
async function createBulkPost() {
  // Upload files trước
  const imageUrls = await uploadMediaFiles([imageFile1, imageFile2]);
  const videoUrls = await uploadMediaFiles([videoFile1]);
  
  // Build payload
  const payload = {
    userId: 'user123',
    posts: [
      {
        clientId: 'post_001',
        title: 'My post',
        media: [
          {
            url: imageUrls[0],  // Cloudinary URL
            type: 'image',
            editData: {
              crop: {
                x: 100,
                y: 50,
                width: 800,
                height: 800
              },
              filters: {
                brightness: 1.2,
                contrast: 1.1
              }
            }
          },
          {
            url: videoUrls[0],  // Cloudinary URL
            type: 'video'
            // No edit data → use original
          }
        ],
        platforms: ['facebook_1', 'instagram_1'],
        platformOverrides: [
          {
            platform: 'facebook_1',
            scheduleAt: '2026-01-07T10:00:00Z'
          },
          {
            platform: 'instagram_1',
            isDraft: true
          }
        ]
      }
    ]
  };
  
  // Step 3: Call bulk create
  const response = await fetch('/api/bulk/create', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  
  return response.json();
}
```

### Option 2: Upload Cùng Lúc (Multipart)

**Ưu điểm:**
- ✅ Một request duy nhất
- ✅ Nhanh hơn cho số lượng nhỏ

**Nhược điểm:**
- ❌ Request size lớn
- ❌ Khó handle errors
- ❌ Không preview được

**Luồng:**

```typescript
async function createBulkPostWithFiles() {
  const formData = new FormData();
  
  // Add files
  formData.append('files', imageFile1);
  formData.append('files', imageFile2);
  formData.append('files', videoFile1);
  
  // Add data payload
  const payload = {
    userId: 'user123',
    posts: [
      {
        clientId: 'post_001',
        title: 'My post',
        media: [
          {
            url: '/uploads/temp/image1.jpg',  // Server file path (sẽ được process)
            type: 'image',
            editData: {
              crop: { x: 100, y: 50, width: 800, height: 800 }
            }
          },
          {
            url: '/uploads/temp/video1.mp4',
            type: 'video'
          }
        ],
        platforms: ['facebook_1']
      }
    ]
  };
  
  formData.append('data', JSON.stringify(payload));
  
  const response = await fetch('/api/bulk/create', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
      // Content-Type sẽ tự động set cho multipart
    },
    body: formData
  });
  
  return response.json();
}
```

---

## 📝 Payload Examples

### Example 1: Mixed Media Sources với Edit Data

```json
{
  "userId": "user123",
  "posts": [
    {
      "clientId": "post_001",
      "title": "Multi-source post",
      "media": [
        {
          "url": "https://cloudinary.com/uploaded-image.jpg",
          "type": "image",
          "editData": {
            "crop": {
              "x": 100,
              "y": 50,
              "width": 800,
              "height": 800
            },
            "filters": {
              "brightness": 1.2,
              "contrast": 1.1,
              "saturation": 1.05
            }
          }
        },
        {
          "url": "https://external-cdn.com/video.mp4",
          "type": "video"
        }
      ],
      "platforms": ["facebook_1", "instagram_1"],
      "platformOverrides": [
        {
          "platform": "facebook_1",
          "media": [
            {
              "url": "/uploads/different-image.jpg",
              "type": "image",
              "editData": {
                "crop": {
                  "x": 0,
                  "y": 0,
                  "width": 1080,
                  "height": 1080
                }
              }
            }
          ]
        }
      ]
    }
  ]
}
```

**Server Processing:**
1. `https://cloudinary.com/uploaded-image.jpg` + edit
   - ✅ Download → Edit (crop + filters) → Upload Cloudinary → New URL
2. `https://external-cdn.com/video.mp4` (no edit)
   - ✅ Use as is
3. `/uploads/different-image.jpg` + edit (FB only)
   - ✅ Edit (crop) → Upload Cloudinary → URL

### Example 2: External URLs với Edit

```json
{
  "userId": "user123",
  "posts": [
    {
      "clientId": "post_002",
      "title": "From external source",
      "media": [
        {
          "url": "https://unsplash.com/photos/xyz/download",
          "type": "image",
          "editData": {
            "crop": {
              "x": 200,
              "y": 100,
              "width": 600,
              "height": 600
            },
            "filters": {
              "brightness": 1.3
            }
          }
        }
      ],
      "platforms": ["instagram_1"]
    }
  ]
}
```

**Server Processing:**
- ✅ Download từ Unsplash → Edit → Upload Cloudinary → Instagram

---

## 🎨 Edit Data Options

### Image Edit Data

```typescript
interface ImageEditData {
  crop?: {
    x: number;        // Top-left X coordinate (pixels)
    y: number;        // Top-left Y coordinate (pixels)
    width: number;    // Crop width (pixels)
    height: number;   // Crop height (pixels)
  };
  filters?: {
    brightness?: number;   // 0.0 - 2.0, default 1.0
    contrast?: number;     // 0.0 - 2.0, default 1.0
    saturation?: number;   // 0.0 - 2.0, default 1.0
  };
  quality?: number;  // 1-100, default 85
}
```

### Video Edit Data

```typescript
interface VideoEditData {
  trim?: {
    start?: number;  // Start time in seconds
    end?: number;    // End time in seconds
  };
  audio?: {
    volume?: number;  // 0-200, default 100
    muted?: boolean;
  };
  filters?: {
    brightness?: number;
    saturation?: number;
  };
}
```

---

## 🚀 Best Practices

### 1. ✅ Upload Files Trước

```typescript
// GOOD: Upload → Get URLs → Build payload
const urls = await uploadFiles(files);
const payload = buildPayload(urls);
await createBulk(payload);
```

```typescript
// AVOID: Upload cùng lúc với large files
const formData = new FormData();
formData.append('files', hugeVideoFile); // ❌ Request quá lớn
```

### 2. ✅ Validate Edit Data Trước Khi Gửi

```typescript
function validateEditData(editData: any): boolean {
  if (editData.crop) {
    const { x, y, width, height } = editData.crop;
    if (x < 0 || y < 0 || width <= 0 || height <= 0) {
      return false;
    }
  }
  
  if (editData.filters) {
    const { brightness, contrast, saturation } = editData.filters;
    if (brightness && (brightness < 0 || brightness > 2)) {
      return false;
    }
    // ... validate others
  }
  
  return true;
}
```

### 3. ✅ Handle Errors Properly

```typescript
try {
  const result = await createBulk(payload);
  
  // Check partial failures
  if (result.data.failureCount > 0) {
    const failed = result.data.details.filter(d => !d.success);
    console.error('Failed items:', failed);
    
    // Show user which platforms failed
    showFailedPlatforms(failed);
    
    // Allow retry
    if (confirm('Retry failed platforms?')) {
      await retryFailed(failed);
    }
  }
} catch (error) {
  console.error('Bulk create failed:', error);
}
```

### 4. ✅ Progress Tracking

```typescript
async function uploadWithProgress(files: File[]) {
  const total = files.length;
  let completed = 0;
  
  const urls = [];
  
  for (const file of files) {
    const url = await uploadFile(file);
    urls.push(url);
    completed++;
    
    updateProgress(completed, total);
  }
  
  return urls;
}
```

### 5. ✅ Preview Before Bulk Create

```typescript
// Show user preview of edited images
async function previewEdits(media: MediaItem[]) {
  for (const item of media) {
    if (item.editData) {
      const preview = await generatePreview(item.url, item.editData);
      showPreview(preview);
    }
  }
  
  const confirmed = await confirmDialog('Proceed with bulk create?');
  if (confirmed) {
    await createBulk(payload);
  }
}
```

---

## 🔧 Complete Client Example (React)

```typescript
import { useState } from 'react';

interface MediaItem {
  url: string;
  type: 'image' | 'video';
  editData?: any;
}

interface Platform {
  id: string;
  name: string;
}

export function BulkUploadForm() {
  const [files, setFiles] = useState<File[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [editData, setEditData] = useState<any>({});
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  // Step 1: Upload files
  async function uploadFiles(files: File[]): Promise<MediaItem[]> {
    const media: MediaItem[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/media/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });
      
      const result = await response.json();
      
      media.push({
        url: result.data.url,
        type: file.type.startsWith('video/') ? 'video' : 'image',
        editData: editData[file.name] // Apply edit data if any
      });
      
      setProgress(((i + 1) / files.length) * 50); // First 50%
    }
    
    return media;
  }

  // Step 2: Create bulk
  async function handleSubmit() {
    setUploading(true);
    setProgress(0);
    
    try {
      // Upload files → get URLs
      const media = await uploadFiles(files);
      
      setProgress(50);
      
      // Build payload
      const payload = {
        userId: 'user123', // Get from auth context
        posts: [
          {
            clientId: `post_${Date.now()}`,
            title: 'Bulk post title',
            content: 'Content here...',
            media: media,
            platforms: platforms.map(p => p.id),
            platformOverrides: platforms.map(p => ({
              platform: p.id,
              isDraft: p.isDraft,
              scheduleAt: p.scheduleAt
            }))
          }
        ]
      };
      
      // Call bulk create
      const response = await fetch('/api/bulk/create', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      
      setProgress(100);
      
      if (result.success) {
        alert(`Success! ${result.data.successCount} posts created`);
      } else {
        alert('Failed');
      }
    } catch (error) {
      console.error(error);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <input 
        type="file" 
        multiple 
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
      />
      
      {/* Platform selection */}
      {/* Edit data inputs */}
      
      <button onClick={handleSubmit} disabled={uploading}>
        {uploading ? `Uploading... ${progress}%` : 'Create Bulk Post'}
      </button>
      
      {uploading && (
        <progress value={progress} max="100" />
      )}
    </div>
  );
}
```

---

## 🎯 Summary

### Client Responsibilities

1. ✅ **Upload files** → GET URLs từ `/api/media/upload`
2. ✅ **Build payload** với URLs + edit data + platform overrides
3. ✅ **Call** `/api/bulk/create` với payload
4. ✅ **Handle results** (success/failures per platform)
5. ✅ **Retry** failed platforms if needed

### Server Responsibilities

1. ✅ **Process media**:
   - URL + edit → download, edit, upload Cloudinary
   - File + edit → edit, upload Cloudinary
   - URL/File no edit → use as is / upload
2. ✅ **Publish** to platforms với processed URLs
3. ✅ **Return** detailed results per platform

### Key Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/media/upload` | POST | Upload file → Get Cloudinary URL |
| `/api/bulk/create` | POST | Bulk create posts/reels/stories |
| `/api/bulk/retry` | POST | Retry failed platforms |

---

## 🚀 Recent Server Improvements (2026-01-27)

### Enhanced Reliability
- **Account-Level Sequential Execution**: Prevents race conditions when publishing to multiple platforms with same account
- **Improved Error Handling**: Better error messages and logging for debugging failed uploads
- **Timing Monitoring**: Track platform publishing vs socket update timing for consistent user experience

### Better Error Recovery
- **Explicit Error Logging**: No more silent failures - all errors are logged with context
- **Partial Failure Handling**: Detailed per-platform success/failure reporting
- **Retry Safety**: Concurrent retry protection prevents duplicate operations

### Performance Optimizations
- **Sequential Account Processing**: Eliminates race conditions while maintaining good performance
- **Socket Update Throttling**: Progress updates throttled to prevent spam (5% increments)
- **Chained Task Updates**: Prevents race conditions in progress tracking

---

**Recommended Flow:** Upload files trước → Get URLs → Build payload → Bulk create 🚀
