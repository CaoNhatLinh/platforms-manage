# Instagram Insights Implementation Plan
**Instagram API with Facebook Login**

## 📋 Overview
This plan implements Instagram insights following the current clean architecture of the backend and client, integrating with the existing insights infrastructure for Facebook Pages.

## 🎯 Objectives
1. **Account-level insights** - Profile metrics, follower growth, reach, impressions
2. **Media-level insights** - Post/Reel/Story performance metrics
3. **Audience analytics** - Demographics, growth trends, engagement patterns
4. **Unified UI** - Extend existing PageInsights component to support Instagram accounts

---

## 📊 Instagram Insights API Reference

### 1. IG User (Account) Insights
**Endpoint:** `GET /{ig-user-id}/insights`

**Available Metrics:**

| Metric | Period | Description | Min Followers |
|--------|--------|-------------|---------------|
| `impressions` | day, week, days_28 | Total times media objects viewed | Any |
| `reach` | day, week, days_28 | Unique accounts that viewed media | Any |
| `profile_views` | day, week, days_28 | Profile views | Any |
| `follower_count` | day | Current follower count | Any |
| `email_contacts` | day | Email button taps | 100+ |
| `phone_call_clicks` | day | Call button taps | 100+ |
| `text_message_clicks` | day | Text button taps | 100+ |
| `get_directions_clicks` | day | Direction button taps | 100+ |
| `website_clicks` | day | Website link taps | 100+ |
| `audience_gender_age` | lifetime | Gender/age breakdown | 100+ |
| `audience_locale` | lifetime | Top locales | 100+ |
| `audience_country` | lifetime | Top countries | 100+ |
| `audience_city` | lifetime | Top cities | 100+ |
| `online_followers` | lifetime | Followers online by hour | 100+ |

**Example Request:**
```http
GET https://graph.facebook.com/v24.0/{ig-user-id}/insights
  ?metric=impressions,reach,profile_views,follower_count
  &period=day
  &access_token={access-token}
```

**Example Response:**
```json
{
  "data": [
    {
      "name": "impressions",
      "period": "day",
      "values": [
        {"value": 1250, "end_time": "2024-12-11T08:00:00+0000"}
      ],
      "title": "Impressions",
      "description": "Total number of times the media objects have been viewed"
    },
    {
      "name": "reach",
      "period": "day",
      "values": [
        {"value": 890, "end_time": "2024-12-11T08:00:00+0000"}
      ]
    }
  ]
}
```

---

### 2. IG Media Insights
**Endpoint:** `GET /{ig-media-id}/insights`

**Metrics by Media Type:**

#### IMAGE / CAROUSEL_ALBUM / VIDEO
- `engagement` (lifetime) - Likes + comments + saves
- `impressions` (lifetime) - Total views
- `reach` (lifetime) - Unique accounts reached
- `saved` (lifetime) - Saved count
- `video_views` (lifetime) - Video views (VIDEO only)
- `likes` (lifetime)
- `comments` (lifetime)
- `shares` (lifetime)
- `total_interactions` (lifetime) - Likes + comments + shares + saves

#### REELS
- `plays` (lifetime) - Number of plays
- `reach` (lifetime) - Unique accounts reached
- `likes` (lifetime)
- `comments` (lifetime)
- `shares` (lifetime)
- `saved` (lifetime)
- `total_interactions` (lifetime)

#### STORY
- `impressions` (lifetime)
- `reach` (lifetime)
- `exits` (lifetime) - Swipe-aways
- `replies` (lifetime)
- `taps_forward` (lifetime)
- `taps_back` (lifetime)

**Example Request:**
```http
GET https://graph.facebook.com/v24.0/{media-id}/insights
  ?metric=engagement,impressions,reach,saved
  &access_token={access-token}
```

---

### 3. IG User Fields
**Endpoint:** `GET /{ig-user-id}`

**Available Fields:**
```
id, username, name, biography, followers_count, follows_count, 
media_count, profile_picture_url, website
```

---

## 🏗️ Backend Architecture

### Phase 1: Service Layer Enhancement

#### 1.1 Instagram Account Insights Service
**File:** `server/src/services/platforms/meta/instagram/ig.insights.ts`

**Add Methods:**
```typescript
export const instagramInsightsService = {
  
  // ✅ Already exists - Keep as is
  getMediaInsights(mediaId, accessToken, mediaType): Promise<Record<string, number> | null>
  
  // ✅ Already exists - Keep as is
  getStoryWithInsights(storyId, accessToken)
  
  // ➕ NEW: Account-level insights
  getAccountInsights(
    igUserId: string,
    accessToken: string,
    metrics: string[],
    period: 'day' | 'week' | 'days_28'
  ): Promise<InstagramAccountInsights | null>
  
  // ➕ NEW: Account profile info
  getAccountInfo(
    igUserId: string,
    accessToken: string
  ): Promise<InstagramAccountInfo | null>
  
  // ➕ NEW: Recent media with insights
  getRecentMediaWithInsights(
    igUserId: string,
    accessToken: string,
    limit: number = 25
  ): Promise<InstagramMediaWithInsights[]>
  
  // ➕ NEW: Audience demographics
  getAudienceDemographics(
    igUserId: string,
    accessToken: string
  ): Promise<InstagramAudienceDemographics | null>
  
  // ➕ NEW: Follower growth over time
  getFollowerGrowth(
    igUserId: string,
    accessToken: string,
    period: 'day' | 'week' | 'days_28',
    since?: string,
    until?: string
  ): Promise<TimeSeriesData[]>
}
```

**Type Definitions:**
```typescript
// server/src/types/instagram.types.ts

export interface InstagramAccountInsights {
  impressions: number;
  reach: number;
  profileViews: number;
  followerCount: number;
  websiteClicks?: number;
  emailContacts?: number;
  phoneCallClicks?: number;
  getDirectionsClicks?: number;
}

export interface InstagramAccountInfo {
  id: string;
  username: string;
  name?: string;
  biography?: string;
  followersCount: number;
  followsCount: number;
  mediaCount: number;
  profilePictureUrl?: string;
  website?: string;
}

export interface InstagramMediaWithInsights {
  id: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REELS';
  mediaUrl?: string;
  thumbnailUrl?: string;
  caption?: string;
  timestamp: string;
  permalink: string;
  insights: {
    engagement?: number;
    impressions?: number;
    reach?: number;
    saved?: number;
    videoViews?: number;
    likes?: number;
    comments?: number;
    shares?: number;
    totalInteractions?: number;
  };
}

export interface InstagramAudienceDemographics {
  genderAge?: Record<string, number>; // e.g., "M.25-34": 150
  locale?: Array<{ locale: string; value: number }>;
  country?: Array<{ country: string; value: number }>;
  city?: Array<{ city: string; value: number }>;
  onlineFollowers?: Array<{ hour: number; value: number }>;
}

export interface TimeSeriesData {
  date: string;
  value: number;
}
```

---

#### 1.2 Implementation Details

**File:** `server/src/services/platforms/meta/instagram/ig.insights.ts`

```typescript
/**
 * Get Instagram account insights
 */
getAccountInsights: async (
  igUserId: string,
  accessToken: string,
  metrics: string[],
  period: 'day' | 'week' | 'days_28'
): Promise<InstagramAccountInsights | null> => {
  try {
    const response = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
      params: {
        metric: metrics.join(','),
        period,
        access_token: accessToken
      }
    });

    const data = response.data?.data ?? [];
    const insights: any = {};

    for (const item of data) {
      // Get most recent value
      const latestValue = item.values?.[item.values.length - 1]?.value ?? 0;
      insights[item.name] = latestValue;
    }

    return {
      impressions: insights.impressions || 0,
      reach: insights.reach || 0,
      profileViews: insights.profile_views || 0,
      followerCount: insights.follower_count || 0,
      websiteClicks: insights.website_clicks,
      emailContacts: insights.email_contacts,
      phoneCallClicks: insights.phone_call_clicks,
      getDirectionsClicks: insights.get_directions_clicks
    };
  } catch (error: any) {
    console.error('[IG Insights] getAccountInsights error:', 
      error.response?.data?.error?.message || error.message);
    return null;
  }
},

/**
 * Get Instagram account info
 */
getAccountInfo: async (
  igUserId: string,
  accessToken: string
): Promise<InstagramAccountInfo | null> => {
  try {
    const fields = [
      'id',
      'username',
      'name',
      'biography',
      'followers_count',
      'follows_count',
      'media_count',
      'profile_picture_url',
      'website'
    ].join(',');

    const response = await axios.get(`${BASE_URL}/${igUserId}`, {
      params: {
        fields,
        access_token: accessToken
      }
    });

    const data = response.data;

    return {
      id: data.id,
      username: data.username,
      name: data.name,
      biography: data.biography,
      followersCount: data.followers_count || 0,
      followsCount: data.follows_count || 0,
      mediaCount: data.media_count || 0,
      profilePictureUrl: data.profile_picture_url,
      website: data.website
    };
  } catch (error: any) {
    console.error('[IG Insights] getAccountInfo error:', 
      error.response?.data?.error?.message || error.message);
    return null;
  }
},

/**
 * Get recent media with insights
 */
getRecentMediaWithInsights: async (
  igUserId: string,
  accessToken: string,
  limit: number = 25
): Promise<InstagramMediaWithInsights[]> => {
  try {
    // Get recent media
    const mediaResponse = await axios.get(`${BASE_URL}/${igUserId}/media`, {
      params: {
        fields: 'id,media_type,media_url,thumbnail_url,caption,timestamp,permalink',
        limit,
        access_token: accessToken
      }
    });

    const mediaList = mediaResponse.data?.data ?? [];
    const results: InstagramMediaWithInsights[] = [];

    // Fetch insights for each media
    for (const media of mediaList) {
      try {
        const insights = await instagramInsightsService.getMediaInsights(
          media.id,
          accessToken,
          media.media_type
        );

        results.push({
          id: media.id,
          mediaType: media.media_type,
          mediaUrl: media.media_url,
          thumbnailUrl: media.thumbnail_url,
          caption: media.caption,
          timestamp: media.timestamp,
          permalink: media.permalink,
          insights: insights || {}
        });
      } catch (error) {
        console.error(`[IG] Failed to get insights for media ${media.id}`);
        // Still include media without insights
        results.push({
          ...media,
          insights: {}
        });
      }
    }

    return results;
  } catch (error: any) {
    console.error('[IG Insights] getRecentMediaWithInsights error:', 
      error.response?.data?.error?.message || error.message);
    return [];
  }
},

/**
 * Get audience demographics (requires 100+ followers)
 */
getAudienceDemographics: async (
  igUserId: string,
  accessToken: string
): Promise<InstagramAudienceDemographics | null> => {
  try {
    const metrics = [
      'audience_gender_age',
      'audience_locale',
      'audience_country',
      'audience_city',
      'online_followers'
    ];

    const response = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
      params: {
        metric: metrics.join(','),
        period: 'lifetime',
        access_token: accessToken
      }
    });

    const data = response.data?.data ?? [];
    const demographics: InstagramAudienceDemographics = {};

    for (const item of data) {
      const value = item.values?.[0]?.value;
      
      switch (item.name) {
        case 'audience_gender_age':
          demographics.genderAge = value;
          break;
        case 'audience_locale':
          demographics.locale = Object.entries(value || {}).map(([locale, count]) => ({
            locale,
            value: count as number
          }));
          break;
        case 'audience_country':
          demographics.country = Object.entries(value || {}).map(([country, count]) => ({
            country,
            value: count as number
          }));
          break;
        case 'audience_city':
          demographics.city = Object.entries(value || {}).map(([city, count]) => ({
            city,
            value: count as number
          }));
          break;
        case 'online_followers':
          demographics.onlineFollowers = Object.entries(value || {}).map(([hour, count]) => ({
            hour: parseInt(hour),
            value: count as number
          }));
          break;
      }
    }

    return demographics;
  } catch (error: any) {
    // 100+ followers required - this is expected to fail for smaller accounts
    const errorCode = error.response?.data?.error?.code;
    if (errorCode === 10) {
      console.log('[IG Insights] Audience insights require 100+ followers');
    } else {
      console.error('[IG Insights] getAudienceDemographics error:', 
        error.response?.data?.error?.message || error.message);
    }
    return null;
  }
},

/**
 * Get follower growth over time
 */
getFollowerGrowth: async (
  igUserId: string,
  accessToken: string,
  period: 'day' | 'week' | 'days_28',
  since?: string,
  until?: string
): Promise<TimeSeriesData[]> => {
  try {
    const params: any = {
      metric: 'follower_count',
      period,
      access_token: accessToken
    };

    if (since) params.since = since;
    if (until) params.until = until;

    const response = await axios.get(`${BASE_URL}/${igUserId}/insights`, {
      params
    });

    const dataPoints = response.data?.data?.[0]?.values ?? [];

    return dataPoints.map((point: any) => ({
      date: point.end_time,
      value: point.value
    }));
  } catch (error: any) {
    console.error('[IG Insights] getFollowerGrowth error:', 
      error.response?.data?.error?.message || error.message);
    return [];
  }
}
```

---

### Phase 2: Handler Layer

#### 2.1 Enhance Insights Handler
**File:** `server/src/handlers/insights.handler.ts`

**Add Methods:**
```typescript
export class InsightsHandler {

  // ✅ Existing methods - keep as is
  // getPostInsights()
  // getPageInsights()
  // getPageOverview()
  // ...

  /**
   * Get Instagram account insights
   */
  async getInstagramAccountInsights(
    account: SocialAccount,
    period: 'day' | 'week' | 'days_28' = 'days_28'
  ): Promise<any | null> {
    try {
      // Get account info
      const accountInfo = await metaService.instagram.getAccountInfo(
        account.providerId,
        account.accessToken
      );

      if (!accountInfo) return null;

      // Get insights
      const metrics = [
        'impressions',
        'reach',
        'profile_views',
        'follower_count'
      ];

      const insights = await metaService.instagram.getAccountInsights(
        account.providerId,
        account.accessToken,
        metrics,
        period
      );

      if (!insights) return null;

      // Get follower growth trend
      const followerGrowth = await metaService.instagram.getFollowerGrowth(
        account.providerId,
        account.accessToken,
        period
      );

      // Calculate growth percentage
      let followersGrowth = 0;
      if (followerGrowth.length >= 2) {
        const oldest = followerGrowth[0].value;
        const newest = followerGrowth[followerGrowth.length - 1].value;
        followersGrowth = oldest > 0 ? ((newest - oldest) / oldest) * 100 : 0;
      }

      // Format chart data
      const chartData = followerGrowth.map(point => ({
        date: new Date(point.date).toLocaleDateString('en-US', { weekday: 'short' }),
        value: point.value
      }));

      return {
        // Account info
        accountInfo: {
          username: accountInfo.username,
          name: accountInfo.name,
          biography: accountInfo.biography,
          followersCount: accountInfo.followersCount,
          followsCount: accountInfo.followsCount,
          mediaCount: accountInfo.mediaCount,
          profilePictureUrl: accountInfo.profilePictureUrl,
          website: accountInfo.website
        },

        // Metrics
        followers: accountInfo.followersCount,
        reach: insights.reach,
        impressions: insights.impressions,
        profileViews: insights.profileViews,

        // Trends
        trends: {
          followers: followersGrowth,
          reach: 0, // Calculate if needed
          impressions: 0
        },

        // Chart data
        chartData: {
          followerGrowth: chartData
        },

        period
      };
    } catch (error) {
      console.error('[Handler] getInstagramAccountInsights error:', error);
      return null;
    }
  }

  /**
   * Get Instagram account overview (full dashboard data)
   */
  async getInstagramAccountOverview(account: SocialAccount): Promise<any | null> {
    try {
      // Get basic insights
      const insights = await this.getInstagramAccountInsights(account, 'days_28');
      if (!insights) return null;

      // Get recent media with insights
      const recentMedia = await metaService.instagram.getRecentMediaWithInsights(
        account.providerId,
        account.accessToken,
        12
      );

      // Get audience demographics (may fail if < 100 followers)
      const demographics = await metaService.instagram.getAudienceDemographics(
        account.providerId,
        account.accessToken
      );

      // Calculate top performing posts
      const topPosts = recentMedia
        .filter(m => m.insights.totalInteractions)
        .sort((a, b) => 
          (b.insights.totalInteractions || 0) - (a.insights.totalInteractions || 0)
        )
        .slice(0, 9);

      // Post type distribution
      const postTypeCount = {
        IMAGE: 0,
        VIDEO: 0,
        CAROUSEL_ALBUM: 0,
        REELS: 0
      };

      recentMedia.forEach(media => {
        if (media.mediaType in postTypeCount) {
          postTypeCount[media.mediaType]++;
        }
      });

      return {
        ...insights,
        recentMedia,
        topPosts,
        demographics,
        postDistribution: Object.entries(postTypeCount).map(([type, count]) => ({
          type,
          count,
          percentage: recentMedia.length > 0 
            ? (count / recentMedia.length) * 100 
            : 0
        }))
      };
    } catch (error) {
      console.error('[Handler] getInstagramAccountOverview error:', error);
      return null;
    }
  }

  /**
   * Get Instagram media insights by ID
   */
  async getInstagramMediaInsights(
    mediaId: string,
    account: SocialAccount
  ): Promise<PostInsightsDTO | null> {
    try {
      // Get media info first to know media type
      const media = await metaService.instagram.getInstagramPost(
        mediaId,
        account.accessToken
      );

      if (!media) return null;

      // Get insights
      const insights = await metaService.instagram.getMediaInsights(
        mediaId,
        account.accessToken,
        media.media_type
      );

      if (!insights) return null;

      return {
        reach: insights.reach,
        impressions: insights.impressions,
        engagement: insights.engagement || insights.total_interactions,
        saves: insights.saved,
        shares: insights.shares,
        likes: insights.likes,
        comments: insights.comments,
        plays: insights.video_views || insights.plays,
        totalInteractions: insights.total_interactions
      };
    } catch (error) {
      console.error('[Handler] getInstagramMediaInsights error:', error);
      return null;
    }
  }
}
```

---

### Phase 3: Controller Layer

#### 3.1 Enhance Insights Controller
**File:** `server/src/controllers/features/insights/insights.controller.ts`

**Modify existing methods to support Instagram:**

```typescript
class InsightsController extends BaseController {

  /**
   * GET /api/insights/page/:accountId?period=day|week|days_28
   * Enhanced to support both Facebook and Instagram
   */
  public getPageInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { accountId } = req.params;
      const period = (req.query.period as 'day' | 'week' | 'days_28') || 'days_28';
      const userId = req.user?.uid;

      if (!userId) {
        this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
        return;
      }

      const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
      if (!account) {
        this.sendNotFound(res, 'Account not found');
        return;
      }

      let insights;

      // Route to appropriate handler based on provider
      if (account.provider === 'instagram') {
        insights = await insightsHandler.getInstagramAccountInsights(account, period);
      } else if (account.provider === 'facebook') {
        insights = await insightsHandler.getPageInsights(account, period);
      } else {
        this.sendError(res, new Error('Unsupported platform for insights'));
        return;
      }

      if (!insights) {
        this.sendNotFound(res, 'Could not fetch insights for this account');
        return;
      }

      this.sendSuccess(res, { period, ...insights });
    } catch (error: any) {
      this.sendError(res, error);
    }
  };

  /**
   * GET /api/insights/page/:accountId/overview
   * Enhanced to support both Facebook and Instagram
   */
  public getPageOverview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { accountId } = req.params;
      const userId = req.user?.uid;

      if (!userId) {
        this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
        return;
      }

      const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
      if (!account) {
        this.sendNotFound(res, 'Account not found');
        return;
      }

      let overview;

      // Route based on provider
      if (account.provider === 'instagram') {
        overview = await insightsHandler.getInstagramAccountOverview(account);
      } else if (account.provider === 'facebook') {
        overview = await insightsHandler.getPageOverview(account);
      } else {
        this.sendError(res, new Error('Unsupported platform for insights'));
        return;
      }

      if (!overview) {
        this.sendNotFound(res, 'Could not fetch page overview');
        return;
      }

      this.sendSuccess(res, {
        account: {
          id: account.id,
          name: account.name,
          provider: account.provider,
          avatarUrl: account.avatar
        },
        ...overview
      });
    } catch (error: any) {
      this.sendError(res, error);
    }
  };

  /**
   * GET /api/insights/post/:postId?accountId=xxx
   * Enhanced to support Instagram media insights
   */
  public getPostInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { postId } = req.params;
      const { accountId } = req.query;
      const userId = req.user?.uid;

      if (!userId) {
        this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
        return;
      }

      // If accountId provided, fetch single account
      if (accountId) {
        const account = await socialAccountsRepository.findByIdAndUser(
          accountId as string,
          userId
        );

        if (!account) {
          this.sendNotFound(res, 'Account not found');
          return;
        }

        let insights;

        // Parse platform from postId or use account provider
        const platform = account.provider === 'instagram' ? 'instagram' : 'facebook';

        if (platform === 'instagram') {
          insights = await insightsHandler.getInstagramMediaInsights(postId, account);
        } else {
          insights = await insightsHandler.getPostInsights(postId, [account]);
        }

        if (!insights) {
          this.sendNotFound(res, 'Could not fetch post insights');
          return;
        }

        this.sendSuccess(res, insights);
        return;
      }

      // Otherwise fetch all accounts (existing logic)
      const accounts = await socialAccountsRepository.findByUser(userId);
      const insights = await insightsHandler.getPostInsights(postId, accounts);

      if (!insights) {
        this.sendNotFound(res, 'Could not fetch post insights');
        return;
      }

      this.sendSuccess(res, insights);
    } catch (error: any) {
      this.sendError(res, error);
    }
  };

  /**
   * ➕ NEW: GET /api/insights/instagram/:accountId/audience
   * Get Instagram audience demographics
   */
  public getInstagramAudienceDemographics = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const { accountId } = req.params;
      const userId = req.user?.uid;

      if (!userId) {
        this.sendUnauthorized(res, ERROR_MESSAGES.UNAUTHORIZED);
        return;
      }

      const account = await socialAccountsRepository.findByIdAndUser(accountId, userId);
      if (!account || account.provider !== 'instagram') {
        this.sendNotFound(res, 'Instagram account not found');
        return;
      }

      const demographics = await metaService.instagram.getAudienceDemographics(
        account.providerId,
        account.accessToken
      );

      if (!demographics) {
        this.sendNotFound(res, 'Could not fetch audience demographics. Account may need 100+ followers.');
        return;
      }

      this.sendSuccess(res, demographics);
    } catch (error: any) {
      this.sendError(res, error);
    }
  };
}

export const insightsController = new InsightsController();
```

---

### Phase 4: Routes Enhancement

#### 4.1 Add Instagram-specific Routes
**File:** `server/src/routes/insights.routes.ts`

```typescript
import { Router } from 'express';
import { insightsController } from '../controllers/features/insights/insights.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.use(verifyToken);

/**
 * Page Insights Routes (Facebook & Instagram)
 */
router.get('/page/:accountId', insightsController.getPageInsights);
router.get('/page/:accountId/overview', insightsController.getPageOverview);
router.get('/page/:accountId/video-analytics', insightsController.getVideoAnalytics);
router.get('/page/:accountId/audience-growth', insightsController.getAudienceGrowth);
router.get('/page/:accountId/post-distribution', insightsController.getPostDistribution);

/**
 * Post/Media Insights Routes (Facebook & Instagram)
 */
router.get('/post/:postId', insightsController.getPostInsights);

/**
 * ➕ NEW: Instagram-specific routes
 */
router.get('/instagram/:accountId/audience', insightsController.getInstagramAudienceDemographics);

export default router;
```

---

## 🎨 Frontend Architecture

### Phase 5: Client Services

#### 5.1 Enhance Insights Service
**File:** `client-class/src/common/services/insightsService.js`

**No changes needed!** The existing service methods are platform-agnostic:
- ✅ `getPageOverview(accountId)` - Works for both FB and IG
- ✅ `getPageInsights(accountId, period)` - Works for both FB and IG
- ✅ `getPostInsights(postId, accountId)` - Works for both FB and IG

**Optionally add Instagram-specific methods:**

```javascript
/**
 * Get Instagram audience demographics
 * @param {string} accountId - Instagram account ID
 */
getInstagramAudience: async (accountId) => {
  const response = await api.get(`/api/insights/instagram/${accountId}/audience`);
  return response.data;
}
```

---

### Phase 6: UI Components

#### 6.1 Enhance PageInsights Component
**File:** `client-class/src/pages/PageInsights.jsx`

**Changes Required:**

1. **Detect Platform from Account Data**
```jsx
class PageInsights extends Component {
  constructor(props) {
    super(props);
    this.state = {
      account: null,
      platform: null, // ➕ NEW: 'facebook' | 'instagram'
      // ... existing state
    };
  }

  async componentDidMount() {
    const { accountId } = this.props.params;
    
    // Fetch account info to determine platform
    try {
      const accountRes = await apiClient.get(`/api/social-accounts/${accountId}`);
      const account = accountRes.data?.data;
      
      this.setState({ 
        account,
        platform: account?.provider // 'facebook' or 'instagram'
      });
      
      // Load insights
      await this.loadPageOverview();
    } catch (error) {
      console.error('Failed to load account:', error);
    }
  }
}
```

2. **Conditional Tab Rendering**
```jsx
// Update TABS based on platform
getTabs = () => {
  const { platform } = this.state;
  
  if (platform === 'instagram') {
    return [
      { id: "overview", label: "Overview" },
      { id: "posts", label: "Media" }, // Changed label
      { id: "audience", label: "Audience" }
      // No "Stories" tab - Instagram Stories handled separately
    ];
  }
  
  // Facebook tabs
  return [
    { id: "overview", label: "Overview" },
    { id: "posts", label: "Posts" },
    { id: "stories", label: "Stories" },
    { id: "audience", label: "Audience" }
  ];
};
```

3. **Platform-specific Metric Labels**
```jsx
const MetricCard = ({ icon: Icon, label, value, trend, color, platform }) => {
  // Adjust labels based on platform
  const getLabel = () => {
    if (platform === 'instagram') {
      if (label === 'Page Likes') return 'Followers';
      if (label === 'Reach') return 'Accounts Reached';
    }
    return label;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      {/* ... existing code with getLabel() */}
    </div>
  );
};
```

4. **Instagram-specific Charts**
```jsx
renderInstagramCharts = () => {
  const { chartData } = this.state;
  
  return (
    <>
      {/* Follower Growth Chart */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-6">
        <h3 className="font-semibold text-slate-900 mb-4">Follower Growth</h3>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={chartData?.followerGrowth || []}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" stroke="#64748b" />
            <YAxis stroke="#64748b" />
            <Tooltip />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke="#8b5cf6" 
              fill="#8b5cf6" 
              fillOpacity={0.2} 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Reach vs Impressions Chart */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-6">
        <h3 className="font-semibold text-slate-900 mb-4">Reach vs Impressions</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData?.reachImpressions || []}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" stroke="#64748b" />
            <YAxis stroke="#64748b" />
            <Tooltip />
            <Legend />
            <Bar dataKey="reach" fill="#3b82f6" name="Reach" />
            <Bar dataKey="impressions" fill="#8b5cf6" name="Impressions" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};
```

5. **Instagram Media Grid (Posts Tab)**
```jsx
renderInstagramMediaGrid = () => {
  const { recentMedia } = this.state;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {recentMedia?.map(media => (
        <div 
          key={media.id} 
          className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => this.openMediaDetail(media)}
        >
          {/* Media Thumbnail */}
          <div className="aspect-square bg-slate-100 relative">
            <img 
              src={media.thumbnailUrl || media.mediaUrl} 
              alt={media.caption?.substring(0, 50)}
              className="w-full h-full object-cover"
            />
            {media.mediaType === 'VIDEO' && (
              <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                <Play className="w-3 h-3 inline" />
              </div>
            )}
            {media.mediaType === 'CAROUSEL_ALBUM' && (
              <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
                <Layers className="w-3 h-3 inline" />
              </div>
            )}
          </div>

          {/* Insights Summary */}
          <div className="p-3">
            <p className="text-xs text-slate-500 mb-2">
              {new Date(media.timestamp).toLocaleDateString()}
            </p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-lg font-semibold text-slate-900">
                  {formatNumber(media.insights.likes || 0)}
                </div>
                <div className="text-xs text-slate-500">Likes</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-slate-900">
                  {formatNumber(media.insights.comments || 0)}
                </div>
                <div className="text-xs text-slate-500">Comments</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-slate-900">
                  {formatNumber(media.insights.reach || 0)}
                </div>
                <div className="text-xs text-slate-500">Reach</div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
```

6. **Audience Tab (Instagram)**
```jsx
renderInstagramAudience = () => {
  const { demographics } = this.state;

  if (!demographics) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <p className="text-yellow-800">
          <AlertCircle className="inline w-5 h-5 mr-2" />
          Audience insights require 100+ followers
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Gender & Age Distribution */}
      {demographics.genderAge && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
          <h3 className="font-semibold text-slate-900 mb-4">Gender & Age</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={this.parseGenderAgeData(demographics.genderAge)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="ageGroup" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="male" fill="#3b82f6" name="Male" />
              <Bar dataKey="female" fill="#ec4899" name="Female" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top Countries */}
      {demographics.country && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
          <h3 className="font-semibold text-slate-900 mb-4">Top Countries</h3>
          <div className="space-y-3">
            {demographics.country.slice(0, 10).map(({ country, value }) => (
              <div key={country} className="flex items-center justify-between">
                <span className="text-slate-700">{country}</span>
                <div className="flex items-center gap-3">
                  <div className="w-32 bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ 
                        width: `${(value / demographics.country[0].value) * 100}%` 
                      }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-900 w-12 text-right">
                    {value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Online Followers by Hour */}
      {demographics.onlineFollowers && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
          <h3 className="font-semibold text-slate-900 mb-4">
            Followers Online by Hour
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={demographics.onlineFollowers}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#8b5cf6" 
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
};
```

7. **Helper Methods**
```jsx
parseGenderAgeData = (genderAgeData) => {
  const result = {};
  
  Object.entries(genderAgeData).forEach(([key, value]) => {
    const [gender, ageGroup] = key.split('.');
    if (!result[ageGroup]) {
      result[ageGroup] = { ageGroup, male: 0, female: 0 };
    }
    result[ageGroup][gender === 'M' ? 'male' : 'female'] = value;
  });
  
  return Object.values(result).sort((a, b) => 
    a.ageGroup.localeCompare(b.ageGroup)
  );
};

openMediaDetail = (media) => {
  // Open modal or navigate to detail page
  this.setState({ 
    selectedMedia: media,
    showMediaModal: true 
  });
};
```

---

## 📋 Implementation Checklist

### Backend Tasks

#### Service Layer
- [ ] Create `server/src/types/instagram.types.ts`
  - [ ] `InstagramAccountInsights` interface
  - [ ] `InstagramAccountInfo` interface
  - [ ] `InstagramMediaWithInsights` interface
  - [ ] `InstagramAudienceDemographics` interface
  - [ ] `TimeSeriesData` interface

- [ ] Enhance `server/src/services/platforms/meta/instagram/ig.insights.ts`
  - [ ] `getAccountInsights()` - Account metrics (impressions, reach, profile views)
  - [ ] `getAccountInfo()` - Profile info (username, bio, followers)
  - [ ] `getRecentMediaWithInsights()` - Recent posts with metrics
  - [ ] `getAudienceDemographics()` - Gender/age/location (100+ followers)
  - [ ] `getFollowerGrowth()` - Time series follower data

- [ ] Update `server/src/services/platforms/meta/instagram/index.ts`
  - [ ] Export new methods from `ig.insights.ts`

#### Handler Layer
- [ ] Enhance `server/src/handlers/insights.handler.ts`
  - [ ] `getInstagramAccountInsights()` - Main insights with trends
  - [ ] `getInstagramAccountOverview()` - Full dashboard data
  - [ ] `getInstagramMediaInsights()` - Single media insights

#### Controller Layer
- [ ] Enhance `server/src/controllers/features/insights/insights.controller.ts`
  - [ ] Modify `getPageInsights()` - Add Instagram support
  - [ ] Modify `getPageOverview()` - Add Instagram support
  - [ ] Modify `getPostInsights()` - Add Instagram media support
  - [ ] Add `getInstagramAudienceDemographics()` - New endpoint

#### Routes
- [ ] Update `server/src/routes/insights.routes.ts`
  - [ ] Add `/api/insights/instagram/:accountId/audience` route

### Frontend Tasks

#### Services
- [ ] Update `client-class/src/common/services/insightsService.js`
  - [ ] (Optional) Add `getInstagramAudience()` method

#### Components
- [ ] Enhance `client-class/src/pages/PageInsights.jsx`
  - [ ] Add `platform` state detection
  - [ ] Create `getTabs()` - Platform-specific tabs
  - [ ] Update `MetricCard` - Platform-specific labels
  - [ ] Add `renderInstagramCharts()` - Follower growth, reach vs impressions
  - [ ] Add `renderInstagramMediaGrid()` - Media grid for Posts tab
  - [ ] Add `renderInstagramAudience()` - Demographics for Audience tab
  - [ ] Add `parseGenderAgeData()` helper
  - [ ] Add `openMediaDetail()` handler
  - [ ] Update `render()` - Conditional rendering by platform

#### UI/UX
- [ ] Test Instagram account insights page
- [ ] Test Facebook account insights page (ensure no regression)
- [ ] Test switching between Instagram and Facebook accounts
- [ ] Verify charts render correctly for both platforms
- [ ] Verify audience demographics for 100+ follower accounts
- [ ] Verify graceful handling of < 100 follower accounts

---

## 🧪 Testing Strategy

### Backend Testing
1. **Unit Tests** - Service methods
   ```bash
   # Test Instagram insights service
   npm test -- ig.insights.service.test.ts
   ```

2. **Integration Tests** - API endpoints
   ```http
   GET /api/insights/page/{instagram-account-id}?period=days_28
   GET /api/insights/page/{instagram-account-id}/overview
   GET /api/insights/instagram/{instagram-account-id}/audience
   GET /api/insights/post/{media-id}?accountId={instagram-account-id}
   ```

3. **Manual Testing** - Postman/Thunder Client
   - Test with real Instagram Business Account
   - Test with < 100 followers (expect audience insights to fail gracefully)
   - Test with 100+ followers (expect full demographics)
   - Test different media types (IMAGE, VIDEO, CAROUSEL, REELS)

### Frontend Testing
1. **Visual Testing**
   - Navigate to `/accounts/{instagram-account-id}`
   - Verify Overview tab shows correct metrics
   - Verify Media tab shows grid of posts
   - Verify Audience tab shows demographics or warning

2. **Cross-Platform Testing**
   - Test Facebook account insights still work
   - Test switching between Facebook and Instagram accounts
   - Verify no visual regressions

3. **Edge Cases**
   - Account with no media
   - Account with < 100 followers
   - API errors (expired token, rate limits)
   - Loading states and skeletons

---

## 📊 Expected API Response Examples

### 1. Page Insights Response
```json
{
  "success": true,
  "data": {
    "period": "days_28",
    "accountInfo": {
      "username": "myinstagrampage",
      "name": "My Instagram Page",
      "biography": "Digital creator & photographer",
      "followersCount": 15420,
      "followsCount": 823,
      "mediaCount": 156,
      "profilePictureUrl": "https://...",
      "website": "https://example.com"
    },
    "followers": 15420,
    "reach": 45230,
    "impressions": 89450,
    "profileViews": 2340,
    "trends": {
      "followers": 8.5,
      "reach": 0,
      "impressions": 0
    },
    "chartData": {
      "followerGrowth": [
        { "date": "Mon", "value": 15100 },
        { "date": "Tue", "value": 15150 },
        { "date": "Wed", "value": 15420 }
      ]
    }
  }
}
```

### 2. Page Overview Response
```json
{
  "success": true,
  "data": {
    "account": {
      "id": "account-uuid",
      "name": "My Instagram Page",
      "provider": "instagram",
      "avatarUrl": "https://..."
    },
    "accountInfo": { /* same as above */ },
    "followers": 15420,
    "reach": 45230,
    "impressions": 89450,
    "profileViews": 2340,
    "recentMedia": [
      {
        "id": "17895695668004550",
        "mediaType": "IMAGE",
        "mediaUrl": "https://...",
        "thumbnailUrl": "https://...",
        "caption": "Beautiful sunset...",
        "timestamp": "2024-12-10T18:30:00+0000",
        "permalink": "https://instagram.com/p/...",
        "insights": {
          "engagement": 342,
          "impressions": 5420,
          "reach": 4830,
          "saved": 45,
          "likes": 287,
          "comments": 55,
          "shares": 12,
          "totalInteractions": 354
        }
      }
    ],
    "topPosts": [ /* top 9 by engagement */ ],
    "demographics": {
      "genderAge": {
        "M.25-34": 3500,
        "F.25-34": 4200,
        "M.18-24": 2100,
        "F.18-24": 2800
      },
      "country": [
        { "country": "US", "value": 5420 },
        { "country": "GB", "value": 2340 }
      ],
      "onlineFollowers": [
        { "hour": 0, "value": 245 },
        { "hour": 1, "value": 189 }
      ]
    },
    "postDistribution": [
      { "type": "IMAGE", "count": 89, "percentage": 57.1 },
      { "type": "VIDEO", "count": 42, "percentage": 26.9 },
      { "type": "CAROUSEL_ALBUM", "count": 18, "percentage": 11.5 },
      { "type": "REELS", "count": 7, "percentage": 4.5 }
    ]
  }
}
```

### 3. Media Insights Response
```json
{
  "success": true,
  "data": {
    "reach": 4830,
    "impressions": 5420,
    "engagement": 342,
    "saves": 45,
    "shares": 12,
    "likes": 287,
    "comments": 55,
    "plays": null,
    "totalInteractions": 354
  }
}
```

---

## ⚠️ Important Notes

### API Limitations
1. **Follower Requirements**
   - Audience demographics require 100+ followers
   - Some metrics unavailable for accounts with < 100 followers
   - Handle gracefully with informative messages

2. **Data Retention**
   - User metrics data stored for up to 90 days
   - Cannot query insights older than 90 days

3. **Rate Limits**
   - Respect Facebook Graph API rate limits
   - Implement caching where appropriate
   - Use batch requests when fetching multiple media insights

4. **Stories Insights**
   - Stories only available for 24 hours after posting
   - After 24h, story disappears and insights become unavailable
   - Handle expired story gracefully

### Access Requirements
- **Access Level:** Advanced Access if serving accounts you don't own
- **Permissions:** `instagram_basic`, `instagram_manage_insights`
- **Account Type:** Instagram Business or Creator Account (not Personal)

### Error Handling
```typescript
// Example error responses to handle:

// 1. Insufficient followers
{
  "error": {
    "message": "Metric not available for this account",
    "type": "OAuthException",
    "code": 10
  }
}

// 2. Expired token
{
  "error": {
    "message": "Error validating access token",
    "type": "OAuthException",
    "code": 190
  }
}

// 3. No insights data
{
  "data": []  // Empty array when no data available
}
```

---

## 🚀 Deployment Steps

1. **Backend Deployment**
   ```bash
   cd server
   npm run build
   npm run test
   # Deploy to production
   ```

2. **Frontend Deployment**
   ```bash
   cd client-class
   npm run build
   # Deploy dist/ to production
   ```

3. **Verification**
   - Test with real Instagram Business Account
   - Verify all endpoints return correct data
   - Monitor error logs for API issues
   - Check performance and response times

---

## 📈 Future Enhancements

1. **Real-time Updates**
   - WebSocket connections for live metric updates
   - Refresh button to manually fetch latest data

2. **Advanced Analytics**
   - Hashtag performance tracking
   - Competitor analysis
   - Best time to post recommendations

3. **Export Features**
   - PDF report generation
   - CSV data export
   - Scheduled email reports

4. **Notifications**
   - Alert when metrics drop significantly
   - Celebrate milestones (follower counts, engagement records)

---

## 📚 References

- [Instagram Insights API Documentation](https://developers.facebook.com/docs/instagram-platform/insights/)
- [IG User Reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user)
- [IG Media Reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media)
- [Instagram API with Facebook Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login)

---

**Document Version:** 1.0  
**Last Updated:** December 11, 2024  
**Author:** GitHub Copilot  
**Status:** Ready for Implementation
