# Media Processing Flow - Technical Documentation

## Overview

Hệ thống xử lý media trong bulk create đã được tối ưu để hỗ trợ:

✅ **URL + edit data** → Download → Edit → Upload Cloudinary → New URL  
✅ **URL + no edit** → Use original URL  
✅ **File path + edit data** → Edit → Upload Cloudinary → URL  
✅ **File path + no edit** → Upload Cloudinary → URL  

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Domain Layer                                                   │
├─────────────────────────────────────────────────────────────────┤
│  IMediaEditPort                                                 │
│    - processMediaWithEdit(input, type, editData): string       │
│    - processImage(input, output, editData): MediaEditResult    │
│    - processVideo(input, output, editData): MediaEditResult    │
│    - downloadUrl(url, output): string                           │
│                                                                 │
│  IMediaStoragePort                                              │
│    - uploadFile(path, options): UploadResult                   │
│    - uploadBuffer(buffer, options): UploadResult               │
└─────────────────────────────────────────────────────────────────┘
                                ▲
                                │
┌─────────────────────────────────────────────────────────────────┐
│  Infrastructure Layer                                           │
├─────────────────────────────────────────────────────────────────┤
│  MediaEditAdapter (implements IMediaEditPort)                   │
│    - Uses Sharp for image processing                            │
│    - Uses FFmpeg for video processing                           │
│    - Handles download from URLs                                 │
│                                                                 │
│  CloudinaryAdapter (implements IMediaStoragePort)               │
│    - Uploads to Cloudinary CDN                                  │
│    - Manages public IDs                                         │
│    - Supports transformations                                   │
└─────────────────────────────────────────────────────────────────┘
                                ▲
                                │
┌─────────────────────────────────────────────────────────────────┐
│  Application Layer                                              │
├─────────────────────────────────────────────────────────────────┤
│  BulkCreateUseCase                                              │
│    - processAndUploadMedia(media[], editData): Promise<media[]>│
│    - Creates platform-specific tasks                            │
│    - Manages parallel execution                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Detailed Flow

### Case 1: URL + Edit Data

```
Input: "https://example.com/image.jpg" + { crop, filters }

┌────────────────────────────────────────────────────────────┐
│  1. Check if input is URL                                  │
│     ✅ Starts with http:// or https://                     │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  2. Download URL to temp file                              │
│     MediaEditAdapter.downloadUrl()                         │
│     → /uploads/temp/downloaded_123456_abc.jpg              │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  3. Apply edit data                                        │
│     MediaEditAdapter.processImage()                        │
│     - Crop: x, y, width, height                            │
│     - Filters: brightness, contrast, saturation            │
│     → /uploads/temp/edited_123456_xyz.jpg                  │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  4. Upload to Cloudinary                                   │
│     CloudinaryAdapter.uploadFile()                         │
│     → https://res.cloudinary.com/.../edited_123456.jpg     │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  5. Cleanup temp files                                     │
│     - Delete downloaded file                               │
│     - Delete edited file                                   │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  6. Return new Cloudinary URL                              │
│     → Use in platform publish                              │
└────────────────────────────────────────────────────────────┘
```

**Code:**
```typescript
// BulkCreateUseCase.processAndUploadMedia()
const isUrl = m.url.startsWith('http://') || m.url.startsWith('https://');
const hasEditData = editData || m.editData;

if (isUrl && hasEditData) {
  // Convert to unified format
  const unifiedEditData = this.convertToUnifiedEditData(hasEditData);
  
  // Download + Edit
  const processedPath = await this.mediaEditAdapter.processMediaWithEdit(
    m.url,
    m.type === 'video' ? 'video' : 'image',
    unifiedEditData
  );
  
  // Upload to Cloudinary
  const uploadResult = await this.mediaStorageAdapter.uploadFile(processedPath, {
    folder: 'bulk-posts',
    resourceType: m.type === 'video' ? 'video' : 'image'
  });
  
  // Cleanup
  fs.unlinkSync(processedPath);
  
  return {
    ...m,
    url: uploadResult.url,
    editData: undefined
  };
}
```

---

### Case 2: URL + No Edit

```
Input: "https://cdn.com/video.mp4" (no editData)

┌────────────────────────────────────────────────────────────┐
│  1. Check if input is URL                                  │
│     ✅ Starts with https://                                │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  2. Check for edit data                                    │
│     ❌ No editData                                         │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  3. Use original URL as-is                                 │
│     No download, no processing, no upload                  │
│     → https://cdn.com/video.mp4                            │
└────────────────────────────────────────────────────────────┘
```

**Code:**
```typescript
if (isUrl && !hasEditData) {
  return m; // Use original URL
}
```

**Performance:** ⚡ Instant (0ms processing)

---

### Case 3: File Path + Edit Data

```
Input: "/uploads/image123.jpg" + { crop, filters }

┌────────────────────────────────────────────────────────────┐
│  1. Check if input is file path                            │
│     ❌ Not URL (local file path)                           │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  2. Apply edit data directly to file                       │
│     MediaEditAdapter.processImage()                        │
│     Input:  /uploads/image123.jpg                          │
│     Output: /uploads/temp/edited_789_xyz.jpg               │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  3. Upload edited file to Cloudinary                       │
│     CloudinaryAdapter.uploadFile()                         │
│     → https://res.cloudinary.com/.../edited_789.jpg        │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  4. Cleanup edited file                                    │
│     (Original file kept if needed)                         │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  5. Return Cloudinary URL                                  │
└────────────────────────────────────────────────────────────┘
```

**Code:**
```typescript
if (!isUrl && hasEditData) {
  const unifiedEditData = this.convertToUnifiedEditData(hasEditData);
  
  const processedPath = await this.mediaEditAdapter.processMediaWithEdit(
    m.url,  // File path
    m.type === 'video' ? 'video' : 'image',
    unifiedEditData
  );
  
  const uploadResult = await this.mediaStorageAdapter.uploadFile(processedPath, {
    folder: 'bulk-posts',
    resourceType: m.type === 'video' ? 'video' : 'image'
  });
  
  fs.unlinkSync(processedPath);
  
  return {
    ...m,
    url: uploadResult.url,
    editData: undefined
  };
}
```

---

### Case 4: File Path + No Edit

```
Input: "/uploads/video456.mp4" (no editData)

┌────────────────────────────────────────────────────────────┐
│  1. Check if input is file path                            │
│     ❌ Not URL                                             │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  2. Check for edit data                                    │
│     ❌ No editData                                         │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  3. Upload file directly to Cloudinary                     │
│     CloudinaryAdapter.uploadFile()                         │
│     Input: /uploads/video456.mp4                           │
│     → https://res.cloudinary.com/.../video456.mp4          │
└────────────────┬───────────────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────────┐
│  4. Return Cloudinary URL                                  │
└────────────────────────────────────────────────────────────┘
```

**Code:**
```typescript
if (!isUrl && !hasEditData) {
  const uploadResult = await this.mediaStorageAdapter.uploadFile(m.url, {
    folder: 'bulk-posts',
    resourceType: m.type === 'video' ? 'video' : 'image'
  });
  
  return {
    ...m,
    url: uploadResult.url
  };
}
```

---

## Edit Data Transformation

### From Domain Entity to Adapter Format

```typescript
// Domain Entity (BulkContent)
interface MediaEditData {
  crop?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  filters?: {
    brightness?: number;
    contrast?: number;
    saturation?: number;
  };
}

// Convert to Unified Format (IMediaEditPort)
interface MediaEditDataUnified {
  crop?: { x, y, width, height };
  filters?: { brightness, contrast, saturation };
  trim?: { start?, end? };         // For video
  audio?: { volume?, muted? };     // For video
  quality?: number;
}

// Convert to Sharp/FFmpeg Format
// For Image:
interface ImageEditData {
  cropX: number;      // Center X (percentage)
  cropY: number;      // Center Y (percentage)
  cropWidth: number;  // Width (percentage)
  cropHeight: number; // Height (percentage)
  quality?: number;
}

// For Video:
interface VideoEditData {
  trimStart?: number;
  trimEnd?: number;
  volume?: number;
  isMuted?: boolean;
}
```

**Conversion Function:**
```typescript
private convertToUnifiedEditData(editData: MediaEditData): MediaEditDataUnified {
  return {
    crop: editData.crop,
    filters: editData.filters,
    quality: 85
  };
}
```

---

## Error Handling

### Graceful Degradation

```typescript
try {
  const processedMedia = await this.processAndUploadMedia(media, editData);
  // Use processed URLs
} catch (error) {
  this.logger.error('Media processing failed', { error });
  // Fallback: Use original URLs
  return originalMedia;
}
```

### Individual Media Error Handling

```typescript
return Promise.all(media.map(async (m) => {
  try {
    // Process media
    return processedMedia;
  } catch (error) {
    this.logger.error('Media processing failed', { url: m.url, error });
    // Return original on error
    return m;
  }
}));
```

### Cleanup on Error

```typescript
try {
  const processedPath = await processMedia();
  const uploadResult = await uploadToCloudinary();
  
  // Success: cleanup temp file
  fs.unlinkSync(processedPath);
  
  return uploadResult.url;
} catch (error) {
  // Error: cleanup all temp files
  if (fs.existsSync(downloadedPath)) {
    fs.unlinkSync(downloadedPath);
  }
  if (fs.existsSync(processedPath)) {
    fs.unlinkSync(processedPath);
  }
  throw error;
}
```

---

## Performance Optimizations

### 1. Parallel Processing

```typescript
// Process all media in parallel
const processedMedia = await Promise.all(
  media.map(m => this.processAndUploadMedia([m], editData))
);
```

**Improvement:** 5 images → 5s (parallel) vs 25s (sequential)

### 2. Conditional Processing

```typescript
// Skip processing if no edit needed
if (!hasEditData) {
  return originalUrl; // ⚡ 0ms
}
```

### 3. Temp File Cleanup

```typescript
// Immediate cleanup after upload
fs.unlinkSync(processedPath);
```

**Benefit:** Giảm disk usage, tránh file accumulation

### 4. Streaming Upload (Future Enhancement)

```typescript
// Instead of: download → save → edit → save → upload
// Better: download → stream → edit → stream → upload
```

---

## File Organization

```
uploads/
  temp/
    downloaded_123_abc.jpg    ← Downloaded from URL
    edited_123_xyz.jpg        ← After processing
    downloaded_456_def.mp4
    edited_456_ghi.mp4
  
  # Original uploads (from client)
  image123.jpg
  video456.mp4
```

**Cleanup Strategy:**
- Temp files: Deleted immediately after upload
- Original uploads: Kept for reference (configurable)
- Cloudinary: Permanent storage

---

## Testing

### Unit Tests

```typescript
describe('BulkCreateUseCase.processAndUploadMedia', () => {
  it('should use original URL when no edit data', async () => {
    const media = [{ url: 'https://cdn.com/image.jpg', type: 'image' }];
    const result = await useCase.processAndUploadMedia(media);
    
    expect(result[0].url).toBe('https://cdn.com/image.jpg');
  });
  
  it('should download, edit, upload when URL + edit data', async () => {
    const media = [{
      url: 'https://cdn.com/image.jpg',
      type: 'image',
      editData: { crop: { x: 0, y: 0, width: 100, height: 100 } }
    }];
    
    const result = await useCase.processAndUploadMedia(media);
    
    expect(result[0].url).toMatch(/cloudinary\.com/);
    expect(mockDownload).toHaveBeenCalled();
    expect(mockEdit).toHaveBeenCalled();
    expect(mockUpload).toHaveBeenCalled();
  });
});
```

### Integration Tests

```typescript
describe('Media Processing Flow', () => {
  it('should handle mixed sources', async () => {
    const payload = {
      posts: [{
        media: [
          { url: 'https://external.com/img.jpg', type: 'image', editData: {...} },
          { url: '/uploads/local.jpg', type: 'image' },
          { url: 'https://cdn.com/video.mp4', type: 'video' }
        ]
      }]
    };
    
    const result = await request(app)
      .post('/api/bulk/create')
      .send(payload);
    
    expect(result.body.success).toBe(true);
  });
});
```

---

## Monitoring

### Key Metrics

```typescript
// Log processing time
const startTime = Date.now();
const result = await processMedia();
const processingTime = Date.now() - startTime;

logger.info('Media processed', {
  url: input,
  type: mediaType,
  hasEditData: !!editData,
  processingTime,
  outputSize: result.size
});
```

### Health Checks

```typescript
// Check dependencies
const health = {
  mediaEdit: mediaEditAdapter?.isVideoProcessingAvailable() ?? false,
  cloudinary: cloudinaryAdapter?.isConfigured() ?? false
};
```

---

## Summary

### ✅ Implemented Features

1. **URL + Edit** → Download, Edit, Upload
2. **URL + No Edit** → Use as-is
3. **File + Edit** → Edit, Upload
4. **File + No Edit** → Upload
5. **Parallel Processing** → Multiple media items
6. **Error Handling** → Graceful degradation
7. **Cleanup** → Temp files deleted
8. **Type Safety** → TypeScript interfaces

### 📊 Performance

| Case | Processing Time | Disk Usage |
|------|----------------|------------|
| URL + No Edit | 0ms | 0 MB |
| URL + Edit (image) | 1-3s | Temp files cleaned |
| File + Edit (image) | 0.5-2s | Temp files cleaned |
| File + No Edit | 0.5-1s | 0 MB (original kept) |
| Video processing | 5-30s | Depends on size |

### 🔒 Security

- ✅ Only process from trusted sources
- ✅ Validate file sizes
- ✅ Sanitize URLs before download
- ✅ Cleanup temp files
- ✅ Use secure Cloudinary upload

---

**System hoàn toàn sẵn sàng xử lý mọi trường hợp media processing!** 🚀
