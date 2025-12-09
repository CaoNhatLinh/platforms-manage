# API Documentation - Social Media Management Platform

## 📋 Table of Contents
- [Authentication APIs](#authentication-apis)
- [Social Accounts APIs](#social-accounts-apis)
- [Posts Management APIs](#posts-management-apis)
- [Facebook APIs](#facebook-apis)
- [Instagram APIs](#instagram-apis)
- [Sounds APIs](#sounds-apis)
- [User APIs](#user-apis)

---

## 🔐 Authentication APIs

Base URL: `/api/auth`

### 1. Verify Authentication Token

**Endpoint:** `GET /api/auth/verify`

**Description:** Verify if the current Firebase authentication token is valid

**Authentication:** Required (Bearer Token)

**Request:**
```http
GET /api/auth/verify
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "uid": "FyJkFDBJKEg0bstofqvM4eBjxt62",
    "email": "user@example.com",
    "displayName": "John Doe"
  }
}
```

---

## 👥 Social Accounts APIs

Base URL: `/api/accounts`

### 1. Initiate Facebook OAuth

**Endpoint:** `GET /api/accounts/auth/facebook`

**Description:** Redirects user to Facebook OAuth consent screen

**Authentication:** Not Required (Public endpoint)

**Request:**
```http
GET /api/accounts/auth/facebook
Query Parameters:
  state?: string  // Optional state parameter for CSRF protection
```

**Response:** HTTP 302 Redirect to Facebook OAuth URL

---

### 2. Handle Facebook OAuth Callback

**Endpoint:** `GET /api/accounts/auth/facebook/callback`

**Description:** Handles the callback from Facebook OAuth flow

**Authentication:** Not Required (Public endpoint)

**Request:**
```http
GET /api/accounts/auth/facebook/callback
Query Parameters:
  code: string      // OAuth authorization code
  state?: string    // State parameter
```

**Response:** HTTP 302 Redirect to client app with success/error

---

### 3. Initiate Google OAuth

**Endpoint:** `GET /api/accounts/auth/google`

**Description:** Redirects user to Google OAuth consent screen

**Authentication:** Not Required (Public endpoint)

**Request:**
```http
GET /api/accounts/auth/google
Query Parameters:
  state?: string  // Optional state parameter
```

**Response:** HTTP 302 Redirect to Google OAuth URL

---

### 4. Handle Google OAuth Callback

**Endpoint:** `GET /api/accounts/auth/google/callback`

**Description:** Handles the callback from Google OAuth flow

**Authentication:** Not Required (Public endpoint)

**Request:**
```http
GET /api/accounts/auth/google/callback
Query Parameters:
  code: string      // OAuth authorization code
  state?: string    // State parameter
```

**Response:** HTTP 302 Redirect to client app

---

### 5. Get All Connected Accounts

**Endpoint:** `GET /api/accounts`

**Description:** Get all social media accounts connected by the authenticated user

**Authentication:** Required

**Request:**
```http
GET /api/accounts
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "ZoXJUJZusJ7sGBNAseC8",
      "userId": "FyJkFDBJKEg0bstofqvM4eBjxt62",
      "platform": "facebook",
      "accountType": "page",
      "providerId": "17841478683239208",
      "username": "My Page Name",
      "profilePicture": "https://...",
      "accessToken": "encrypted_token",
      "expiresAt": "2025-03-04T00:00:00.000Z",
      "isActive": true,
      "connectedAt": "2025-12-01T00:00:00.000Z"
    }
  ]
}
```

---

### 6. Connect Facebook Account (SDK Method)

**Endpoint:** `POST /api/accounts/connect/facebook`

**Description:** Connect a Facebook account using client-side SDK access token

**Authentication:** Required

**Request:**
```http
POST /api/accounts/connect/facebook
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "accessToken": "EAABwzLixzx...",  // Facebook user access token from SDK
  "expiresIn": 5183944               // Token expiration in seconds (optional)
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accounts": [
      {
        "id": "account_id_1",
        "platform": "facebook",
        "accountType": "page",
        "username": "Page Name",
        "providerId": "123456789"
      }
    ],
    "message": "Successfully connected 2 Facebook pages"
  }
}
```

---

### 7. Connect Google Account

**Endpoint:** `POST /api/accounts/connect/google`

**Description:** Connect a Google/YouTube account

**Authentication:** Required

**Request:**
```http
POST /api/accounts/connect/google
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "authorizationCode": "4/0AY0..."  // OAuth authorization code
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "google_account_id",
    "platform": "google",
    "username": "My YouTube Channel",
    "providerId": "UC..."
  }
}
```

---

### 8. Disconnect Account

**Endpoint:** `DELETE /api/accounts/:accountId`

**Description:** Disconnect/remove a social media account

**Authentication:** Required

**Request:**
```http
DELETE /api/accounts/ZoXJUJZusJ7sGBNAseC8
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Account disconnected successfully"
}
```

---

### 9. Refresh Google Access Token

**Endpoint:** `POST /api/accounts/:accountId/refresh-google-token`

**Description:** Refresh an expired Google account access token

**Authentication:** Required

**Request:**
```http
POST /api/accounts/ZoXJUJZusJ7sGBNAseC8/refresh-google-token
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "newAccessToken": "ya29.a0AfH6SM...",
    "expiresAt": "2025-12-04T23:00:00.000Z"
  }
}
```

---

## 📝 Posts Management APIs

Base URL: `/api/posts`

### 1. Create/Publish Post

**Endpoint:** `POST /api/posts`

**Description:** Create and publish a post to selected social media accounts

**Authentication:** Required

**Request:**
```http
POST /api/posts
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "content": "Check out this awesome photo!",
  "mediaUrls": [
    "https://res.cloudinary.com/..."
  ],
  "facebookTargets": [
    {
      "accountId": "facebook_page_id",
      "accountName": "My Page"
    }
  ],
  "instagramTargets": [
    {
      "accountId": "instagram_account_id",
      "accountName": "my_instagram"
    }
  ],
  "postType": "image",           // "image", "video", "reel", "carousel"
  "scheduledTime": null,          // ISO string or null for immediate
  "isReel": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": "post_id_1",
        "platform": "facebook",
        "platformPostId": "page_id_post_id",
        "status": "PUBLISHED",
        "link": "https://facebook.com/..."
      },
      {
        "id": "post_id_2",
        "platform": "instagram",
        "platformPostId": "ig_media_id",
        "status": "PUBLISHED",
        "link": "https://instagram.com/p/..."
      }
    ],
    "successCount": 2,
    "failureCount": 0
  }
}
```

---

### 2. Get All Posts

**Endpoint:** `GET /api/posts`

**Description:** Get all posts created by the authenticated user with optional filters

**Authentication:** Required

**Request:**
```http
GET /api/posts
Headers:
  Authorization: Bearer <firebase_id_token>
Query Parameters:
  accountId?: string         // Filter by specific account
  platform?: string          // Filter by platform (facebook, instagram)
  status?: string            // Filter by status (PUBLISHED, SCHEDULED, DRAFT, FAILED)
  startDate?: string         // ISO date string
  endDate?: string           // ISO date string
  limit?: number             // Number of posts to return (default: 50)
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "ig_17863585677453036",
      "userId": "FyJkFDBJKEg0bstofqvM4eBjxt62",
      "content": "haha",
      "mediaUrl": "https://scontent.cdninstagram.com/...",
      "mediaUrls": ["https://..."],
      "link": "https://www.instagram.com/p/DR0ltWMEjyw/",
      "status": "PUBLISHED",
      "platform": "instagram",
      "socialAccountIds": ["account_id"],
      "createdAt": "2025-12-04T00:38:28.000Z",
      "updatedAt": "2025-12-04T00:38:28.000Z",
      "isReel": false,
      "platformSpecific": {
        "id": "17863585677453036",
        "caption": "haha",
        "media_type": "IMAGE",
        "like_count": 0,
        "comments_count": 0
      },
      "accountName": "caonhatlinh1312",
      "like_count": 0,
      "comments_count": 0,
      "mediaType": "image"
    }
  ]
}
```

---

### 3. Get Post by ID

**Endpoint:** `GET /api/posts/:id`

**Description:** Get detailed information about a specific post

**Authentication:** Required

**Request:**
```http
GET /api/posts/ig_17863585677453036
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "ig_17863585677453036",
    "userId": "FyJkFDBJKEg0bstofqvM4eBjxt62",
    "content": "Post content here",
    "mediaUrl": "https://...",
    "status": "PUBLISHED",
    "platform": "instagram",
    "createdAt": "2025-12-04T00:38:28.000Z",
    "platformSpecific": { /* ... */ }
  }
}
```

---

### 4. Get Drafts

**Endpoint:** `GET /api/posts/drafts`

**Description:** Get all draft posts for the authenticated user

**Authentication:** Required

**Request:**
```http
GET /api/posts/drafts
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "draft_id_1",
      "userId": "user_id",
      "content": "Draft post content",
      "mediaUrls": [],
      "selectedAccounts": [],
      "status": "DRAFT",
      "createdAt": "2025-12-04T00:00:00.000Z",
      "updatedAt": "2025-12-04T00:00:00.000Z"
    }
  ]
}
```

---

### 5. Create Draft

**Endpoint:** `POST /api/posts/drafts`

**Description:** Save a post as draft (not published)

**Authentication:** Required

**Request:**
```http
POST /api/posts/drafts
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "content": "Draft content",
  "mediaUrls": ["https://..."],
  "selectedAccounts": [
    {
      "accountId": "account_id",
      "platform": "facebook"
    }
  ],
  "postType": "image"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "draft_id",
    "status": "DRAFT",
    "createdAt": "2025-12-04T00:00:00.000Z"
  }
}
```

---

### 6. Update Draft

**Endpoint:** `PUT /api/posts/drafts/:draftId`

**Description:** Update an existing draft

**Authentication:** Required

**Request:**
```http
PUT /api/posts/drafts/draft_id_123
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "content": "Updated draft content",
  "mediaUrls": ["https://..."],
  "selectedAccounts": [...]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "draft_id_123",
    "updatedAt": "2025-12-04T01:00:00.000Z"
  }
}
```

---

### 7. Delete Draft

**Endpoint:** `DELETE /api/posts/drafts/:draftId`

**Description:** Delete a draft post

**Authentication:** Required

**Request:**
```http
DELETE /api/posts/drafts/draft_id_123
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Draft deleted successfully"
}
```

---

## 📘 Facebook APIs

Base URL: `/api/facebook`

### 1. Get Facebook Pages

**Endpoint:** `GET /api/facebook/pages`

**Description:** Get all Facebook Pages that the user manages

**Authentication:** Required

**Request:**
```http
GET /api/facebook/pages
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "page_id_123",
      "name": "My Facebook Page",
      "category": "Business",
      "access_token": "page_access_token",
      "picture": {
        "data": {
          "url": "https://..."
        }
      },
      "followers_count": 1234,
      "fan_count": 5678
    }
  ]
}
```

---

### 2. Get All Facebook Posts

**Endpoint:** `GET /api/facebook/all-posts`

**Description:** Get all posts from all connected Facebook pages

**Authentication:** Required

**Request:**
```http
GET /api/facebook/all-posts
Headers:
  Authorization: Bearer <firebase_id_token>
Query Parameters:
  limit?: number  // Default: 25
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "page_id_post_id",
      "message": "Post content",
      "created_time": "2025-12-04T00:00:00+0000",
      "permalink_url": "https://facebook.com/...",
      "full_picture": "https://...",
      "likes": {
        "summary": {
          "total_count": 10
        }
      },
      "comments": {
        "summary": {
          "total_count": 5
        }
      }
    }
  ]
}
```

---

### 3. Get Posts from Specific Page

**Endpoint:** `GET /api/facebook/pages/:pageId/posts`

**Description:** Get posts from a specific Facebook page

**Authentication:** Required

**Request:**
```http
GET /api/facebook/pages/123456789/posts
Headers:
  Authorization: Bearer <firebase_id_token>
  x-fb-access-token: <page_access_token>  // Optional
Query Parameters:
  limit?: number
  fields?: string  // Comma-separated fields to include
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "post_id",
      "message": "Post content",
      "created_time": "2025-12-04T00:00:00+0000"
    }
  ]
}
```

---

### 4. Create Facebook Post

**Endpoint:** `POST /api/facebook/pages/:pageId/posts`

**Description:** Create a new post on a Facebook page

**Authentication:** Required

**Request:**
```http
POST /api/facebook/pages/123456789/posts
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "message": "Check out this post!",
  "link": "https://example.com",  // Optional
  "photo": "https://...",         // Optional - photo URL
  "published": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "page_id_post_id",
    "post_id": "post_id"
  }
}
```

---

### 5. Get Page Insights

**Endpoint:** `GET /api/facebook/pages/:pageId/insights`

**Description:** Get analytics/insights for a Facebook page

**Authentication:** Required

**Request:**
```http
GET /api/facebook/pages/123456789/insights
Headers:
  Authorization: Bearer <firebase_id_token>
Query Parameters:
  metric?: string    // Specific metric to retrieve
  period?: string    // day, week, days_28
  since?: string     // Unix timestamp or date
  until?: string     // Unix timestamp or date
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "name": "page_impressions",
      "period": "day",
      "values": [
        {
          "value": 1234,
          "end_time": "2025-12-04T08:00:00+0000"
        }
      ]
    }
  ]
}
```

---

### 6. Upload Photo to Facebook Page

**Endpoint:** `POST /api/facebook/pages/:pageId/photos`

**Description:** Upload a photo to a Facebook page

**Authentication:** Required

**Request:**
```http
POST /api/facebook/pages/123456789/photos
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: multipart/form-data
Body (FormData):
  file: <image_file>           // The image file
  caption: "Photo caption"     // Optional
  published: "true"            // Optional - "true" or "false"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "photo_id_123",
    "post_id": "page_id_photo_id"
  }
}
```

---

### 7. Initialize Resumable Video Upload

**Endpoint:** `POST /api/facebook/pages/:pageId/videos/resumable/init`

**Description:** Initialize a resumable video upload session

**Authentication:** Required

**Request:**
```http
POST /api/facebook/pages/123456789/videos/resumable/init
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "fileSize": 10485760,      // File size in bytes
  "title": "Video Title",
  "description": "Video description"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "upload_session_id": "session_id_123",
    "video_id": "video_id_456",
    "start_offset": 0,
    "end_offset": 10485760
  }
}
```

---

### 8. Upload Video Chunk

**Endpoint:** `POST /api/facebook/pages/:pageId/videos/resumable/upload`

**Description:** Upload a chunk of video data in resumable upload

**Authentication:** Required

**Request:**
```http
POST /api/facebook/pages/123456789/videos/resumable/upload
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: multipart/form-data
Body (FormData):
  chunk: <video_chunk_file>
  upload_session_id: "session_id_123"
  start_offset: 0
  end_offset: 5242880
```

**Response:**
```json
{
  "success": true,
  "data": {
    "start_offset": 5242880,
    "end_offset": 10485760
  }
}
```

---

### 9. Finish Video Upload

**Endpoint:** `POST /api/facebook/pages/:pageId/videos/resumable/finish`

**Description:** Finalize a resumable video upload

**Authentication:** Required

**Request:**
```http
POST /api/facebook/pages/123456789/videos/resumable/finish
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "upload_session_id": "session_id_123",
  "title": "Final Video Title",
  "description": "Final description"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "video_id": "video_id_456",
    "post_id": "page_id_video_id"
  }
}
```

---

### 10. Publish to Instagram (via Facebook)

**Endpoint:** `POST /api/facebook/instagram/publish`

**Description:** Create an Instagram post using Facebook Graph API

**Authentication:** Required

**Request:**
```http
POST /api/facebook/instagram/publish
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "instagramAccountId": "17841478683239208",
  "imageUrl": "https://...",      // For single image/video
  "videoUrl": "https://...",      // For video/reel
  "caption": "Instagram caption",
  "mediaType": "IMAGE",           // IMAGE, VIDEO, CAROUSEL_ALBUM
  "isReel": false,
  "children": [                   // For carousel posts
    { "imageUrl": "https://..." },
    { "imageUrl": "https://..." }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "ig_media_id_123",
    "permalink": "https://www.instagram.com/p/..."
  }
}
```

---

## 📷 Instagram APIs

Base URL: `/api/instagram`

### 1. Publish to Instagram

**Endpoint:** `POST /api/instagram/publish`

**Description:** Create an Instagram post (same as Facebook Instagram endpoint)

**Authentication:** Required

**Request:**
```http
POST /api/instagram/publish
Headers:
  Authorization: Bearer <firebase_id_token>
  Content-Type: application/json
Body:
{
  "instagramAccountId": "17841478683239208",
  "imageUrl": "https://...",
  "caption": "Post caption",
  "mediaType": "IMAGE",
  "isReel": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "ig_media_id",
    "permalink": "https://www.instagram.com/p/..."
  }
}
```

---

## 🎵 Sounds APIs

Base URL: `/api/sounds`

### 1. Search Sounds

**Endpoint:** `GET /api/sounds/search`

**Description:** Search for music/sounds (for Reels)

**Authentication:** Not Required (Public endpoint)

**Request:**
```http
GET /api/sounds/search
Query Parameters:
  q: string         // Search query
  limit?: number    // Number of results (default: 20)
  offset?: number   // Pagination offset
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "sound_id_123",
      "title": "Song Name",
      "artist": "Artist Name",
      "duration": 180,
      "previewUrl": "https://...",
      "thumbnailUrl": "https://..."
    }
  ]
}
```

---

## 👤 User APIs

Base URL: `/api/user`

### 1. Get Current User

**Endpoint:** `GET /api/user`

**Description:** Get information about the currently authenticated user

**Authentication:** Required

**Request:**
```http
GET /api/user
Headers:
  Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "uid": "FyJkFDBJKEg0bstofqvM4eBjxt62",
      "email": "user@example.com",
      "displayName": "John Doe",
      "photoURL": "https://...",
      "emailVerified": true
    }
  }
}
```

---

## 🔒 Authentication

All protected endpoints require Firebase ID Token in the Authorization header:

```http
Authorization: Bearer <firebase_id_token>
```

### Getting Firebase ID Token

From the client app, after Firebase authentication:

```javascript
const user = firebase.auth().currentUser;
const token = await user.getIdToken();
// Use this token in Authorization header
```

---

## 📊 Standard Response Format

### Success Response
```json
{
  "success": true,
  "data": { /* response data */ }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message here",
  "error": {
    "code": "ERROR_CODE",
    "details": "Detailed error information"
  }
}
```

---

## 🔄 Common HTTP Status Codes

| Status Code | Description |
|------------|-------------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid request parameters |
| 401 | Unauthorized - Invalid or missing authentication |
| 403 | Forbidden - User doesn't have permission |
| 404 | Not Found - Resource not found |
| 500 | Internal Server Error - Server error occurred |

---

## 📝 Notes

- All timestamps are in ISO 8601 format (UTC)
- All dates should be sent as ISO strings
- File uploads use `multipart/form-data` content type
- Query parameters are optional unless specified as required
- All endpoints return JSON responses
- Rate limiting may apply based on platform (Facebook/Instagram) limits

---

## 🚀 Quick Examples

### Example: Complete Post Flow

1. **Authenticate:**
```javascript
const token = await firebase.auth().currentUser.getIdToken();
```

2. **Get Connected Accounts:**
```javascript
const accounts = await fetch('/api/accounts', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

3. **Create Post:**
```javascript
const post = await fetch('/api/posts', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    content: "My post content",
    mediaUrls: ["https://..."],
    facebookTargets: [{ accountId: "page_id" }]
  })
});

```

4. **Get Posts:**
```javascript
const posts = await fetch('/api/posts', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

---

Last Updated: 2025-12-04
