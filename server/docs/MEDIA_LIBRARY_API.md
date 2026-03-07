# Media Library API Documentation

## Overview

Media Library là kho tài nguyên trung tâm để quản lý hình ảnh, video, GIF và caption templates. Nó **KHÔNG** liên quan đến việc đăng bài - chỉ quản lý resources nội bộ.

## Base URL

```
/api/media-library    - Media assets và folders
/api/caption-templates - Caption templates
```

---

## Media Assets API

### Create Asset
Tạo asset mới từ file đã upload (qua Cloudinary).

```http
POST /api/media-library/assets
```

**Request Body:**
```json
{
    "file": {
        "url": "https://res.cloudinary.com/...",
        "thumbnailUrl": "https://res.cloudinary.com/.../thumb",
        "fileName": "product-image.jpg",
        "fileSize": 1024000,
        "mimeType": "image/jpeg",
        "width": 1920,
        "height": 1080,
        "duration": 30  // for videos only (seconds)
    },
    "caption": "Check out our new product!",
    "hashtags": ["newproduct", "sale", "2024"],
    "tags": ["Product", "Campaign A"],
    "folderId": "folder_abc123"
}
```

**Response:**
```json
{
    "success": true,
    "data": {
        "id": "asset_xyz789",
        "type": "image",
        "url": "https://res.cloudinary.com/...",
        "thumbnailUrl": "https://res.cloudinary.com/.../thumb",
        "fileName": "product-image.jpg",
        "fileSize": "1 MB",
        "mimeType": "image/jpeg",
        "dimensions": "1920x1080",
        "duration": null,
        "aspectRatio": "16:9",
        "caption": "Check out our new product!",
        "hashtags": ["newproduct", "sale", "2024"],
        "tags": ["Product", "Campaign A"],
        "folderId": "folder_abc123",
        "usageCount": 0,
        "createdAt": "2024-01-15T10:30:00Z",
        "updatedAt": "2024-01-15T10:30:00Z",
        "uploadedBy": "user_123"
    }
}
```

---

### List Assets
Lấy danh sách assets với filter và pagination.

```http
GET /api/media-library/assets
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `folderId` | string | Filter by folder ID. Use `root` for root level |
| `type` | string | Filter by type: `image`, `video`, `gif` (comma separated) |
| `tags` | string | Filter by tags (comma separated) |
| `search` | string | Search in filename and caption |
| `sortBy` | string | Sort field: `createdAt`, `fileName`, `fileSize`, `usageCount` |
| `sortDir` | string | Sort direction: `asc`, `desc` |
| `page` | number | Page number (default: 1) |
| `pageSize` | number | Items per page (default: 24) |

**Example:**
```http
GET /api/media-library/assets?folderId=root&type=image,video&tags=Product&page=1&pageSize=24
```

**Response:**
```json
{
    "success": true,
    "data": [...],
    "pagination": {
        "page": 1,
        "pageSize": 24,
        "total": 150,
        "totalPages": 7
    }
}
```

---

### Get Single Asset
```http
GET /api/media-library/assets/:id
```

---

### Update Asset
```http
PATCH /api/media-library/assets/:id
```

**Request Body:**
```json
{
    "caption": "Updated caption",
    "hashtags": ["updated", "hashtags"],
    "tags": ["New Tag"],
    "folderId": "folder_newid"  // null to move to root
}
```

---

### Archive Asset (Soft Delete)
```http
POST /api/media-library/assets/:id/archive
```

---

### Delete Asset (Permanent)
```http
DELETE /api/media-library/assets/:id
```

---

### Batch Move Assets
```http
POST /api/media-library/assets/batch/move
```

**Request Body:**
```json
{
    "assetIds": ["asset_1", "asset_2", "asset_3"],
    "folderId": "folder_target"  // null for root
}
```

---

### Batch Add Tags
```http
POST /api/media-library/assets/batch/tags
```

**Request Body:**
```json
{
    "assetIds": ["asset_1", "asset_2"],
    "tags": ["Tag1", "Tag2"]
}
```

---

### Batch Delete
```http
POST /api/media-library/assets/batch/delete
```

**Request Body:**
```json
{
    "assetIds": ["asset_1", "asset_2"],
    "permanent": false  // true for hard delete
}
```

---

### Record Usage
Ghi nhận khi asset được sử dụng trong post.

```http
POST /api/media-library/assets/:id/usage
```

**Request Body:**
```json
{
    "postId": "post_123",
    "postType": "feed",
    "platform": "facebook"
}
```

---

### Get All Tags
```http
GET /api/media-library/tags
```

**Response:**
```json
{
    "success": true,
    "data": ["Product", "Sale", "UGC", "Reel", "PPS"]
}
```

---

## Folders API

### Create Folder
```http
POST /api/media-library/folders
```

**Request Body:**
```json
{
    "name": "Campaign 2024",
    "parentId": "folder_parent",  // optional
    "color": "#FF5733",
    "icon": "📁"
}
```

---

### Get Folder Tree
Lấy toàn bộ folder tree của user.

```http
GET /api/media-library/folders/tree
```

**Response:**
```json
{
    "success": true,
    "data": [
        {
            "id": "folder_1",
            "name": "Products",
            "parentId": null,
            "color": "#FF5733",
            "icon": "📦",
            "assetCount": 25,
            "children": [
                {
                    "id": "folder_2",
                    "name": "Summer Collection",
                    "parentId": "folder_1",
                    "assetCount": 10,
                    "children": []
                }
            ]
        }
    ]
}
```

---

### Get Folder Path (Breadcrumb)
```http
GET /api/media-library/folders/:id/path
```

**Response:**
```json
{
    "success": true,
    "data": [
        { "id": "folder_1", "name": "Products" },
        { "id": "folder_2", "name": "Summer Collection" }
    ]
}
```

---

### Rename Folder
```http
PATCH /api/media-library/folders/:id
```

**Request Body:**
```json
{
    "name": "New Folder Name"
}
```

---

### Delete Folder
```http
DELETE /api/media-library/folders/:id?moveAssetsTo=folder_target
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `moveAssetsTo` | string | Folder ID to move assets to. Use `root` for root level |

---

## Caption Templates API

### Create Template
```http
POST /api/caption-templates
```

**Request Body:**
```json
{
    "name": "Product Launch Template",
    "content": "🚀 Introducing our latest product!\n\nDiscover the features...",
    "hashtags": ["newproduct", "launch", "2024"],
    "category": "Product",
    "tags": ["Launch", "Marketing"]
}
```

**Response:**
```json
{
    "success": true,
    "data": {
        "id": "caption_abc123",
        "name": "Product Launch Template",
        "content": "🚀 Introducing our latest product!\n\nDiscover the features...",
        "fullCaption": "🚀 Introducing our latest product!\n\nDiscover the features...\n\n#newproduct #launch #2024",
        "preview": "🚀 Introducing our latest product! Discover the features...",
        "hashtags": ["newproduct", "launch", "2024"],
        "category": "Product",
        "tags": ["Launch", "Marketing"],
        "usageCount": 0,
        "isFavorite": false,
        "createdAt": "2024-01-15T10:30:00Z",
        "updatedAt": "2024-01-15T10:30:00Z",
        "lastUsedAt": null
    }
}
```

---

### List Templates
```http
GET /api/caption-templates
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `category` | string | Filter by category |
| `tags` | string | Filter by tags (comma separated) |
| `search` | string | Search in name and content |
| `isFavorite` | boolean | Filter favorites only |
| `sortBy` | string | Sort: `name`, `createdAt`, `usageCount`, `lastUsedAt` |
| `sortDir` | string | Sort direction: `asc`, `desc` |

---

### Get Template
```http
GET /api/caption-templates/:id
```

---

### Update Template
```http
PATCH /api/caption-templates/:id
```

**Request Body:**
```json
{
    "name": "Updated Name",
    "content": "Updated content...",
    "hashtags": ["updated", "tags"],
    "category": "New Category",
    "tags": ["New", "Tags"]
}
```

---

### Delete Template
```http
DELETE /api/caption-templates/:id
```

---

### Toggle Favorite
```http
POST /api/caption-templates/:id/favorite
```

---

### Record Usage
```http
POST /api/caption-templates/:id/usage
```

---

### Duplicate Template
```http
POST /api/caption-templates/:id/duplicate
```

---

### Get All Categories
```http
GET /api/caption-templates/meta/categories
```

---

### Get All Tags
```http
GET /api/caption-templates/meta/tags
```

---

## Firestore Collections

### `media_assets`
```typescript
{
    id: string,           // asset_xxx
    userId: string,
    type: 'image' | 'video' | 'gif',
    url: string,
    thumbnailUrl: string | null,
    metadata: {
        fileName: string,
        fileSize: number,
        mimeType: string,
        dimensions: { width: number, height: number } | null,
        duration: number | null,
        aspectRatio: string | null
    },
    caption: string | null,
    hashtags: string[],
    tags: string[],
    folderId: string | null,
    usageHistory: [{
        postId: string,
        postType: string,
        platform: string | null,
        usedAt: Timestamp
    }],
    isArchived: boolean,
    uploadedBy: string | null,
    createdAt: Timestamp,
    updatedAt: Timestamp
}
```

### `media_folders`
```typescript
{
    id: string,           // folder_xxx
    userId: string,
    name: string,
    parentId: string | null,
    color: string | null,
    icon: string | null,
    assetCount: number,
    createdAt: Timestamp,
    updatedAt: Timestamp
}
```

### `caption_templates`
```typescript
{
    id: string,           // caption_xxx
    userId: string,
    name: string,
    content: string,
    hashtags: string[],
    category: string | null,
    tags: string[],
    usageCount: number,
    isFavorite: boolean,
    createdAt: Timestamp,
    updatedAt: Timestamp,
    lastUsedAt: Timestamp | null
}
```

---

## Integration Flow

### 1. Upload Media to Library
```
Client → Upload to Cloudinary → POST /api/media-library/assets → Asset saved
```

### 2. Use Asset in Post
```
Client → Select asset from library → Include in post payload → POST /api/bulk/create
        ↓
Post /api/media-library/assets/:id/usage (record usage)
```

### 3. Create Post with Template
```
Client → Select caption template → Fill caption field → Create post
        ↓
POST /api/caption-templates/:id/usage (record usage)
```

---

## Error Responses

```json
{
    "success": false,
    "error": "Error message here"
}
```

Common HTTP Status Codes:
- `400` - Bad Request (missing required fields)
- `404` - Not Found
- `500` - Internal Server Error
