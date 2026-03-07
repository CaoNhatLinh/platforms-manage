# Bulk Create API - Advanced Examples

## Overview

Bulk Create API đã được nâng cấp để hỗ trợ:

✅ **Platform-specific media** - Mỗi account có thể có media khác nhau  
✅ **Platform-specific schedule** - Mỗi account có thể publish/draft/schedule riêng  
✅ **Media edit data** - Hỗ trợ crop, filters cho từng media  
✅ **Mixed publishing modes** - Immediate, draft, và scheduled trong cùng 1 request  
✅ **Bulk Reels & Stories** - Mỗi media/platform = 1 reel/story riêng biệt  
✅ **Schedule Groups** - Nhiều thời gian publish trong 1 group  
✅ **Race Condition Prevention** - Account-level sequential execution  
✅ **Enhanced Error Handling** - Explicit logging thay vì silent catches  
✅ **Timing Monitoring** - Track platform publishing vs socket updates  
✅ **Optimized performance** - Sequential execution, Circuit Breaker protection  

---

## 🔍 **QUAN TRỌNG: Sự Khác Biệt Giữa Post vs Reel/Stories**

### 📝 **Bulk POST Logic:**
- **1 Account = N Posts** (với N = số scheduleTimes)
- **Platform** = **Account** (ví dụ: "facebook_account_1", "instagram_account_1")
- **Tất cả media** trong 1 account → **gộp thành 1 post**
- **Ví dụ**: 2 media + 1 account + 3 scheduleTimes = **3 posts** (mỗi post chứa 2 media, schedule khác nhau)

### 🎬 **Bulk REEL/STORY Logic:**
- **1 Media + 1 Platform = 1 Reel/Story** × **scheduleTimes**
- **Platform** = **Account** (ví dụ: "facebook_account_1", "instagram_account_1")
- **Mỗi media** trong mỗi account → **1 content riêng biệt**
- **Ví dụ**: 2 media + 1 account + 3 scheduleTimes = **2 reels/stories** × **3 lần** = **6 contents**

### 📋 **Draft Logic (Áp dụng cho cả Post & Reel/Story):**
- **Draft = lưu local để review** (không publish lên platform)
- **1 Media = 1 Draft** (mỗi draft chứa tất cả accounts)
- **Ví dụ**: 2 media + 2 accounts + draft = **2 drafts** (mỗi draft lưu 2 accounts)

### 🧮 **Công Thức Tính Số Content:**

| Content Type | Formula | Example |
|-------------|---------|---------|
| **Post** | `accounts × scheduleTimes` | 2 accounts × 3 times = **6 posts** |
| **Reel/Story** | `media × accounts × scheduleTimes` | 2 media × 2 accounts × 3 times = **12 contents** |
| **Draft** | `media` | 2 media = **2 drafts** |

**📌 Lưu ý quan trọng:**
- **Platform/Account**: Trong công thức trên, "platform" = "account" 
- **Ví dụ accounts**: `["facebook_account_1", "instagram_account_1"]` = 2 accounts khác nhau
- **Không phải**: Các loại platform khác nhau (Facebook, Instagram, TikTok)
- **Công thức áp dụng cho 1 tab platform**: Nếu có nhiều tabs platform → **cộng tổng** số content của từng tab

---

## Tình Huống Phức Tạp: Multi-Platform với Media & Schedule Khác Nhau

### Yêu Cầu

- **2 Facebook accounts**
  - FB1: 1 ảnh URL (có edit data) + 1 video file, **schedule** vào ngày mai
  - FB2: 1 ảnh file + 1 video file (giống FB1), **publish ngay**

- **2 Instagram accounts**
  - IG1: giống FB1 (1 ảnh URL + 1 video file), **publish ngay**
  - IG2: chỉ 1 ảnh URL (edit data giống FB1), **draft local**

- **1 TikTok account**
  - TT1: 1 video URL khác + edit data + 1 ảnh file (có edit), **schedule** cùng FB1

### Request Body

```json
{
  "userId": "user123",
  "posts": [
    {
      "clientId": "post_001",
      "title": "New Product Launch! 🚀",
      "content": "Check out our latest innovation...",
      
      "media": [
        {
          "url": "https://cloudinary.com/sample/image1.jpg",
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
          "url": "/uploads/video1.mp4",
          "type": "video",
          "thumbnail": "/uploads/video1_thumb.jpg"
        }
      ],
      
      "platforms": [
        "facebook_account_1",
        "facebook_account_2",
        "instagram_account_1",
        "instagram_account_2"
      ],
      
      "platformOverrides": [
        {
          "platform": "facebook_account_1",
          "scheduleTimes": ["2026-01-07T10:00:00Z"],
          "isDraft": false
        },
        {
          "platform": "facebook_account_2",
          "media": [
            {
              "url": "/uploads/image_fb2.jpg",
              "type": "image"
            },
            {
              "url": "/uploads/video_fb2.mp4",
              "type": "video"
            }
          ],
          "isDraft": false
        },
        {
          "platform": "instagram_account_1",
          "isDraft": false
        },
        {
          "platform": "instagram_account_2",
          "media": [
            {
              "url": "https://cloudinary.com/sample/image1.jpg",
              "type": "image",
              "editData": {
                "crop": {
                  "x": 100,
                  "y": 50,
                  "width": 800,
                  "height": 800
                }
              }
            }
          ],
          "isDraft": true
        }
      ]
    },
    
    {
      "clientId": "post_002_tiktok",
      "title": "TikTok Exclusive Content",
      "content": "Only on TikTok!",
      
      "media": [
        {
          "url": "https://video-cdn.com/tiktok_video.mp4",
          "type": "video",
          "editData": {
            "filters": {
              "brightness": 1.3,
              "saturation": 1.2
            },
            "platformSettings": {
              "aspectRatio": "9:16"
            }
          }
        },
        {
          "url": "/uploads/tiktok_cover.jpg",
          "type": "image",
          "editData": {
            "crop": {
              "x": 0,
              "y": 100,
              "width": 1080,
              "height": 1920
            }
          }
        }
      ],
      
      "platforms": ["tiktok_account_1"],
      "scheduleTimes": ["2026-01-07T10:00:00Z"]
    }
  ]
}
```

### Response

```json
{
  "success": true,
  "data": {
    "successCount": 6,
    "failureCount": 0,
    "details": [
      {
        "itemId": "post_001",
        "platform": "facebook",
        "accountId": "facebook_account_1",
        "accountName": "My Business Page",
        "success": true,
        "platformId": "fb_123456789",
        "timestamp": "2026-01-06T08:30:00Z"
      },
      {
        "itemId": "post_001",
        "platform": "facebook",
        "accountId": "facebook_account_2",
        "accountName": "Personal Profile",
        "success": true,
        "platformId": "fb_987654321",
        "timestamp": "2026-01-06T08:30:05Z"
      },
      {
        "itemId": "post_001",
        "platform": "instagram",
        "accountId": "instagram_account_1",
        "accountName": "@mybrand",
        "success": true,
        "platformId": "ig_111222333",
        "timestamp": "2026-01-06T08:30:10Z"
      },
      {
        "itemId": "post_001",
        "platform": "local-draft",
        "accountId": "instagram_account_2",
        "success": true,
        "timestamp": "2026-01-06T08:30:15Z"
      },
      {
        "itemId": "post_002_tiktok",
        "platform": "local-scheduled",
        "accountId": "tiktok_account_1",
        "success": true,
        "timestamp": "2026-01-06T08:30:20Z"
      }
    ]
  }
}
```

---

## Các Tình Huống Khác

### 1. Simple Bulk Post (Tất cả platforms dùng chung media)

```json
{
  "userId": "user123",
  "posts": [
    {
      "clientId": "simple_001",
      "title": "Simple post for all",
      "media": [
        {
          "url": "https://cloudinary.com/image.jpg",
          "type": "image"
        }
      ],
      "platforms": ["facebook_page_1", "instagram_1", "tiktok_1"]
    }
  ]
}
```

### 2. Scheduled Post with Different Times per Platform

```json
{
  "userId": "user123",
  "posts": [
    {
      "clientId": "scheduled_001",
      "title": "Different schedule times",
      "media": [{"url": "image.jpg", "type": "image"}],
      "platforms": ["facebook_1", "instagram_1"],
      "platformOverrides": [
        {
          "platform": "facebook_1",
          "scheduleTimes": ["2026-01-07T09:00:00Z"]
        },
        {
          "platform": "instagram_1",
          "scheduleTimes": ["2026-01-07T15:00:00Z"]
        }
      ]
    }
  ]
}
```

### 3. Mixed Content Types (Posts + Reels)

```json
{
  "userId": "user123",
  "posts": [
    {
      "clientId": "post_001",
      "title": "Regular post",
      "media": [{"url": "image.jpg", "type": "image"}],
      "platforms": ["facebook_1"]
    }
  ],
  "reels": [
    {
      "clientId": "reel_001",
      "title": "Viral reel",
      "videoUrl": "video.mp4",
      "platforms": ["instagram_1", "facebook_1"],
      "platformOverrides": [
        {
          "platform": "instagram_1",
          "isDraft": false
        },
        {
          "platform": "facebook_1",
          "scheduleTimes": ["2026-01-07T12:00:00Z"]
        }
      ]
    }
  ]
}
```

### 4. Bulk Reels - Mỗi Media/Platform = 1 Reel

**Khái niệm**: Mỗi combination của media + platform sẽ tạo thành 1 reel riêng biệt. Có thể schedule group, publish ngay, hoặc draft.

**Công thức**: `media × platforms × scheduleTimes`

```json
{
  "userId": "user123",
  "reels": [
    {
      "clientId": "reel_campaign_001",
      "title": "Product Showcase Campaign",
      "content": "Check out our new features! 🎉",
      
      "media": [
        {
          "url": "https://videos.com/reel1.mp4",
          "type": "video",
          "editData": {
            "platformSettings": {
              "aspectRatio": "9:16",
              "duration": 30
            }
          }
        },
        {
          "url": "https://videos.com/reel2.mp4", 
          "type": "video",
          "editData": {
            "platformSettings": {
              "aspectRatio": "9:16",
              "duration": 45
            }
          }
        }
      ],
      
      "platforms": ["instagram_account_1", "facebook_account_1", "tiktok_account_1"],
      
      "platformOverrides": [
        {
          "platform": "instagram_account_1",
          "media": [
            {
              "url": "https://videos.com/reel1.mp4",
              "type": "video",
              "editData": {
                "platformSettings": {
                  "aspectRatio": "9:16",
                  "duration": 30
                }
              }
            }
          ],
          "scheduleTimes": ["10:00", "15:00", "20:00"],
          "isDraft": false
        },
        {
          "platform": "facebook_account_1", 
          "media": [
            {
              "url": "https://videos.com/reel2.mp4",
              "type": "video",
              "editData": {
                "platformSettings": {
                  "aspectRatio": "1:1",
                  "duration": 45
                }
              }
            }
          ],
          "isDraft": false
        },
        {
          "platform": "tiktok_account_1",
          "media": [
            {
              "url": "https://videos.com/reel1.mp4",
              "type": "video",
              "editData": {
                "platformSettings": {
                  "aspectRatio": "9:16",
                  "duration": 30
                }
              }
            }
          ],
          "scheduleTimes": ["18:00"],
          "isDraft": false
        }
      ]
    }
  ]
}
```

**Kết quả Tính Toán**:
- **Instagram**: 1 media × 1 platform × 3 scheduleTimes = **3 reels**
- **Facebook**: 1 media × 1 platform × 1 (immediate) = **1 reel**  
- **TikTok**: 1 media × 1 platform × 1 scheduleTime = **1 reel**
- **Tổng**: **5 reels** được tạo ra

**Giải thích**:
- Instagram: reel1 được schedule 3 lần → 3 reels riêng biệt
- Facebook: reel2 publish ngay → 1 reel
- TikTok: reel1 schedule 1 lần → 1 reel

### 5. Bulk Stories - Mỗi Media/Platform = 1 Story

**Khái niệm**: Mỗi combination của media + platform sẽ tạo thành 1 story riêng biệt. Stories thường publish ngay hoặc schedule trong ngày.

**Công thức**: `media × platforms × scheduleTimes`

```json
{
  "userId": "user123", 
  "stories": [
    {
      "clientId": "story_daily_001",
      "title": "Daily Story Updates",
      "content": "Behind the scenes! 📸",
      
      "media": [
        {
          "url": "https://images.com/story1.jpg",
          "type": "image",
          "editData": {
            "platformSettings": {
              "storyType": "image",
              "duration": 5000
            }
          }
        },
        {
          "url": "https://videos.com/story2.mp4",
          "type": "video", 
          "editData": {
            "platformSettings": {
              "storyType": "video",
              "duration": 10000
            }
          }
        }
      ],
      
      "platforms": ["instagram_account_1", "facebook_account_1"],
      
      "platformOverrides": [
        {
          "platform": "instagram_account_1",
          "media": [
            {
              "url": "https://images.com/story1.jpg",
              "type": "image"
            },
            {
              "url": "https://videos.com/story2.mp4", 
              "type": "video"
            }
          ],
          "scheduleTimes": ["09:00", "12:00", "18:00"],
          "isDraft": false
        },
        {
          "platform": "facebook_account_1",
          "media": [
            {
              "url": "https://images.com/story1.jpg",
              "type": "image"
            }
          ],
          "isDraft": false
        }
      ]
    }
  ]
}
```

**Kết quả Tính Toán**:
- **Instagram**: 2 media × 1 platform × 3 scheduleTimes = **6 stories**
- **Facebook**: 1 media × 1 platform × 1 (immediate) = **1 story**
- **Tổng**: **7 stories** được tạo ra

**Giải thích**:
- Instagram: story1.jpg và story2.mp4, mỗi cái được schedule 3 lần → 2×3 = 6 stories
- Facebook: chỉ story1.jpg publish ngay → 1 story

### 6. Draft Logic - Không Nhân Với Schedule Times

**Công thức Draft**: `media × platforms` (không nhân với scheduleTimes)

```json
{
  "userId": "user123",
  "reels": [
    {
      "clientId": "reel_draft_001",
      "title": "Draft Reels for Review",
      "content": "Draft content for later publishing",
      
      "media": [
        {
          "url": "https://videos.com/draft1.mp4",
          "type": "video"
        },
        {
          "url": "https://videos.com/draft2.mp4",
          "type": "video"
        }
      ],
      
      "platforms": ["instagram_account_1", "facebook_account_1"],
      "isDraft": true
    }
  ]
}
```

**Kết quả Tính Toán**:
- **Instagram**: 2 media × 1 platform × draft = **2 drafts**
- **Facebook**: 2 media × 1 platform × draft = **2 drafts**  
- **Tổng**: **4 drafts** được tạo ra (không schedule, chỉ lưu local)

**Giải thích Draft**:
- Draft không tạo content thật trên platform
- Chỉ lưu vào Firebase để review và publish sau
- Mỗi media trong mỗi platform = 1 draft riêng biệt
- Không nhân với scheduleTimes vì draft không được schedule

---

## Workflow Chi Tiết

### 1. Request Processing

```
┌─────────────────────────────────────────┐
│  Bulk Request (Posts/Reels/Stories)     │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Parse & Validate Request               │
│  - Check user authentication            │
│  - Validate media URLs/files            │
│  - Validate platform IDs                │
│  - Validate content types (post/reel/   │
│    story)                               │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Expand Media-Platform Combinations     │
│  - Posts: accounts × scheduleTimes posts │
│    (tất cả media gộp thành 1 post)      │
│  - Reels: 1 reel per media × account ×  │
│    scheduleTimes                        │
│  - Stories: 1 story per media × account │
│    × scheduleTimes                      │
│  - Drafts: 1 draft per media            │
│    (không nhân scheduleTimes)           │
│  - Platform = Account trong tất cả cases│
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│  Resolve Account Configs                │
│  - Match platforms to user accounts     │
│  - Apply platformOverrides              │
│  - Group by action: immediate/draft/    │
│    scheduled                            │
└────────────────┬────────────────────────┘
                 │
                 ├─────────────────────┬──────────────────┐
                 │                     │                  │
                 ▼                     ▼                  ▼
    ┌───────────────────┐  ┌──────────────────┐  ┌─────────────────┐
    │ Immediate Publish │  │  Save as Draft   │  │ Save Scheduled  │
    │  (Sequential by   │  │  (Firebase)      │  │  (Firebase)     │
    │   Account)        │  │                  │  │                 │
    └────────┬──────────┘  └──────────────────┘  └─────────────────┘
             │
             ▼
    ┌─────────────────────────────────────┐
    │  Account-Level Sequential Execution │
    │  - Group tasks by account           │
    │  - Execute accounts sequentially    │
    │  - Platforms sequential per account │
    │  - Race condition prevention        │
    └────────┬────────────────────────────┘
             │
             ▼
    ┌─────────────────────────────────────┐
    │  Apply Media Edits (if any)         │
    │  - Crop, filters, transformations   │
    └────────┬────────────────────────────┘
             │
             ▼
    ┌─────────────────────────────────────┐
    │  Publish via Platform Adapters      │
    │  - Facebook, Instagram, TikTok      │
    │  - Circuit Breaker protection       │
    │  - Enhanced error logging           │
    └────────┬────────────────────────────┘
             │
             ▼
    ┌─────────────────────────────────────┐
    │  Collect Results & Return           │
    └─────────────────────────────────────┘
```

### 2. Performance Optimizations

#### Parallel Execution
- Tasks được group theo platform
- Mỗi platform execute parallel
- Circuit Breaker per platform (tránh cascade failure)

#### Media Processing
- Edit data applied on-demand
- Cached edited media (nếu có)
- Fallback to original nếu edit fails

#### Database Efficiency
- Draft/Scheduled posts: Single write per item
- Immediate posts: No DB write (fire-and-forget)
- Batch updates where possible

---

## Supported Edit Data Options

### Image Edits
```json
{
  "editData": {
    "crop": {
      "x": 100,
      "y": 50,
      "width": 800,
      "height": 800
    },
    "filters": {
      "brightness": 1.2,    // 0.0 - 2.0
      "contrast": 1.1,      // 0.0 - 2.0
      "saturation": 1.05    // 0.0 - 2.0
    },
    "platformSettings": {
      "aspectRatio": "1:1",  // Platform-specific
      "format": "jpeg"
    }
  }
}
```

### Video Edits
```json
{
  "editData": {
    "filters": {
      "brightness": 1.1,
      "saturation": 1.2
    },
    "platformSettings": {
      "aspectRatio": "9:16",
      "duration": 30,
      "thumbnailTime": 2.5
    }
  }
}
```

---

## Error Handling

### Partial Failure Example

**Request**: Post to 5 accounts  
**Result**: 3 success, 2 failures

```json
{
  "success": true,
  "data": {
    "successCount": 3,
    "failureCount": 2,
    "details": [
      {
        "itemId": "post_001",
        "platform": "facebook",
        "accountId": "fb_1",
        "success": true,
        "platformId": "fb_123"
      },
      {
        "itemId": "post_001",
        "platform": "instagram",
        "accountId": "ig_1",
        "success": false,
        "error": "Rate limit exceeded"
      },
      {
        "itemId": "post_001",
        "platform": "tiktok",
        "accountId": "tt_1",
        "success": false,
        "error": "Invalid access token"
      }
    ]
  }
}
```

### Retry Failed Platforms

```bash
POST /api/bulk/retry
```

```json
{
  "itemId": "post_001",
  "failedPlatforms": ["instagram_1", "tiktok_1"],
  "originalPayload": { /* original request */ }
}
```

---

## Best Practices

### 1. ✅ Use platformOverrides for Different Requirements
```json
{
  "platforms": ["fb_1", "ig_1"],
  "platformOverrides": [
    {
      "platform": "fb_1",
      "media": [/* different media */]
    }
  ]
}
```

### 2. ✅ Group Similar Platforms
- Reduces request complexity
- Easier to manage
- Better error handling

### 3. ✅ Use Draft for Review Workflow
```json
{
  "isDraft": true  // Save to Firebase for review
}
```

### 4. ✅ Use scheduleTimes for Group Scheduling
```json
{
  "scheduleTimes": ["10:00", "15:00", "20:00"]  // Multiple publish times
}
```

### 5. ✅ Handle File Uploads Separately
1. Upload files first → Get URLs
2. Use URLs in bulk request
3. Apply edit data per platform

### 6. ✅ Optimize Reels & Stories Creation
- **Posts**: `accounts × scheduleTimes` posts (tất cả media gộp)
- **Reels/Stories**: `media × accounts × scheduleTimes` contents
- **Drafts**: `media` drafts (mỗi draft chứa tất cả accounts)
- Use platformOverrides để customize per platform

### 7. ❌ Avoid Over-Complexity
- Don't create too many platformOverrides
- Consider splitting into multiple bulk requests
- Monitor performance

---

## Limitations

| Feature | Limit | Notes |
|---------|-------|-------|
| Max items per request | 50 | Posts + Reels + Stories |
| Max platforms per item | 20 | Reasonable for most use cases |
| Max media size | 100MB | Per file |
| Circuit Breaker timeout | 30s | Per platform |
| Parallel executions | Unlimited | Grouped by platform |

---

## Migration from Old Bulk API

### Old Format (Not Supported)
```json
{
  "posts": [
    {
      "content": "...",
      "platforms": ["fb", "ig"],
      // ❌ Không hỗ trợ platform-specific config
    }
  ]
}
```

### New Format (Recommended)
```json
{
  "posts": [
    {
      "content": "...",
      "platforms": ["fb_1", "ig_1"],
      "platformOverrides": [
        {
          "platform": "fb_1",
          "media": [/* custom */]
        }
      ]
    }
  ]
}
```

---

## Testing Examples

### cURL Example

```bash
curl -X POST http://localhost:5000/api/bulk/create \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user123",
    "posts": [
      {
        "clientId": "test_001",
        "title": "Test post",
        "media": [{"url": "https://example.com/image.jpg", "type": "image"}],
        "platforms": ["facebook_1", "instagram_1"],
        "platformOverrides": [
          {"platform": "facebook_1", "isDraft": false},
          {"platform": "instagram_1", "isDraft": true}
        ]
      }
    ]
  }'
```

---

## Kết Luận

✅ **Bulk Create API giờ đây có thể xử lý tình huống phức tạp của bạn:**

1. ✅ **Posts**: `accounts × scheduleTimes` posts (tất cả media gộp)
2. ✅ **Reels/Stories**: `media × accounts × scheduleTimes` contents
3. ✅ **Drafts**: `media` drafts (mỗi draft chứa tất cả accounts)
4. ✅ Media khác nhau cho từng platform
5. ✅ Edit data khác nhau cho từng media
6. ✅ **Schedule Groups** với scheduleTimes array
7. ✅ Mixed publishing modes trong cùng 1 request
8. ✅ Hiệu suất tối ưu với parallel execution
9. ✅ Error handling và retry mechanism
10. ✅ Circuit Breaker protection

**Công thức tính số content:**
- **Posts**: `accounts × scheduleTimes` posts (tất cả media gộp thành 1 post)
- **Reels/Stories**: `media × accounts × scheduleTimes` contents
- **Drafts**: `media` drafts (mỗi draft chứa tất cả accounts)

**📌 Platform = Account**: Trong tất cả công thức, "platform" có nghĩa là "account" (ví dụ: "facebook_account_1", "instagram_account_1")

**📌 Nhiều Tabs Platform**: Công thức áp dụng cho **1 tab platform**. Nếu có nhiều tabs → **cộng tổng** số content của từng tab.

### 💡 **Ví Dụ Thực Tế:**

**Input:**
```json
{
  "reels": [{
    "media": ["video1.mp4", "video2.mp4"],
    "platforms": ["facebook_account_1", "instagram_account_1"],
    "scheduleTimes": ["10:00", "15:00", "20:00"]
  }]
}
```

**Output:** 2 media × 2 accounts × 3 scheduleTimes = **12 reels**
- facebook_account_1: video1.mp4 (3 lần) + video2.mp4 (3 lần) = 6 reels
- instagram_account_1: video1.mp4 (3 lần) + video2.mp4 (3 lần) = 6 reels

### 🔄 **Ví Dụ Nhiều Tabs Platform:**

**Input với 2 tabs:**
```json
{
  "posts": [{
    "clientId": "post_fb",
    "media": ["image1.jpg", "image2.jpg"],
    "platforms": ["facebook_account_1", "facebook_account_2"],
    "scheduleTimes": ["10:00", "15:00"]
  }],
  "reels": [{
    "clientId": "reel_ig", 
    "media": ["video1.mp4"],
    "platforms": ["instagram_account_1"],
    "scheduleTimes": ["12:00", "18:00"]
  }],
  "stories": [{
    "clientId": "story_draft",
    "media": ["image1.jpg", "video1.mp4"],
    "platforms": ["facebook_account_1", "instagram_account_1"],
    "isDraft": true
  }]
}
```

**Tính toán:**
- **Posts (Facebook tab)**: 2 accounts × 2 scheduleTimes = **4 posts** (2 media gộp)
- **Reels (Instagram tab)**: 1 media × 1 account × 2 scheduleTimes = **2 reels**
- **Stories (Draft)**: 2 media = **2 drafts** (mỗi draft chứa 2 accounts)

**Tổng cộng: 8 contents** (4 posts + 2 reels + 2 drafts)

**Tất cả trong 1 API call duy nhất!** 🚀

---

## 📊 **Ví Dụ So Sánh: Post vs Reel/Story**

### Tình Huống: 2 Media + 2 Accounts + 3 Schedule Times

**Accounts trong ví dụ**: `["facebook_account_1", "instagram_account_1"]` = 2 accounts khác nhau

| Content Type | Input | Output | Giải Thích |
|-------------|-------|--------|-----------|
| **POST** | 2 media + 2 accounts + 3 times | **6 posts** | 2 accounts × 3 times = 6 posts (media gộp) |
| **REEL/STORY** | 2 media + 2 accounts + 3 times | **12 contents** | 2 media × 2 accounts × 3 times = 12 contents |
| **DRAFT** | 2 media + 2 accounts + draft | **2 drafts** | 2 media = 2 drafts (mỗi draft chứa 2 accounts) |

### 💡 **Ví Dụ Với Nhiều Tabs Platform:**

**Tình huống**: 2 tabs platform (Facebook + Instagram), mỗi tab có 2 accounts, 2 media, 3 scheduleTimes

**Tab Facebook:**
- Posts: 2 accounts × 3 times = **2 posts**
- Reels: 2 media × 2 accounts × 3 times = **12 reels**

**Tab Instagram:**  
- Posts: 2 accounts × 3 times = **2 posts**
- Reels: 2 media × 2 accounts × 3 times = **12 reels**

**Tổng cộng**: **4 posts** + **24 reels** = **28 contents**

### Chi Tiết:

**🎯 Post Result:**
```
Account 1 (facebook_account_1): 1 post (2 media gộp) × 3 scheduleTimes = 3 posts
Account 2 (instagram_account_1): 1 post (2 media gộp) × 3 scheduleTimes = 3 posts  
Total: 6 posts
```

**🎬 Reel/Story Result:**
```
Media 1 + Account 1 × 3 times = 3 contents
Media 1 + Account 2 × 3 times = 3 contents
Media 2 + Account 1 × 3 times = 3 contents  
Media 2 + Account 2 × 3 times = 3 contents
Total: 12 contents
```

**📝 Draft Result:**
```
Media 1 = 1 draft (chứa 2 accounts)
Media 2 = 1 draft (chứa 2 accounts)
Total: 2 drafts (không schedule, chỉ lưu local)
```
