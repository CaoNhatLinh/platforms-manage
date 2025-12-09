# Project Architecture Guidelines

## Overall System Design

### Core Architecture Principles
- **Security-First**: OAuth credentials never exposed to frontend
- **Real-time Data**: Platform APIs are source of truth, no stale cached posts  
- **Flexible Platform Support**: Easy to add new social platforms
- **Clean Separation**: Clear boundaries between frontend, backend, and external APIs

## Feature Implementation Strategy

### Before Implementing Any New Feature:

1. **Check Existing Backend Routes**
   ```bash
   # Check if endpoint already exists
   grep -r "router\." server/src/routes/
   # Look for similar functionality
   grep -r "functionName" server/src/controllers/
   ```

2. **Verify API Coverage**
   - Check `server/src/routes/` for existing endpoints
   - Review controller methods in `server/src/controllers/`
   - Test existing endpoints in Postman before creating new ones

3. **Plan Component Reusability**
   - Identify common UI patterns
   - Design reusable components first
   - Avoid quick & dirty implementations

## Platform Extension Strategy

### Designed for Future Social Platforms

Current architecture supports easy addition of new platforms:

```typescript
// Backend: Add new platform adapter
export const tiktokAdapter: PlatformAdapter = {
  formatContent: (content) => { /* TikTok-specific formatting */ },
  validateContent: (content) => { /* TikTok validation rules */ },  
  publishPost: async (accountId, content, token) => {
    // TikTok API integration
  }
};

// Register new platform
postOrchestrator.registerAdapter('tiktok', tiktokAdapter);
```

### Scheduling System Design

**Problem**: Different platforms have different scheduling capabilities
- Facebook: Native scheduling support
- Instagram: Limited scheduling  
- Google: No native scheduling

**Solution**: Unified scheduling system
```typescript
// Backend handles all scheduling uniformly
POST /api/posts {
  content: "...",
  socialAccountIds: ["fb1", "ig1", "google1"],
  scheduleTime: "2024-12-05T10:00:00Z"  // Unified scheduling
}

// System automatically:
// - Uses native scheduling if platform supports it
// - Falls back to database scheduling + cron jobs
// - Maintains consistent API regardless of platform limitations
```

## Data Consistency Rules

### Unified Data Models

**Problem**: Each platform returns different data structures
**Solution**: Transform to unified format

```typescript
// ✅ Good - Unified post model
interface UnifiedPost {
  id: string;
  content: string;
  mediaUrl?: string;
  mediaUrls: string[];
  link?: string;
  platform: 'facebook' | 'instagram' | 'google';
  accountName: string;
  accountId: string;
  providerId: string;
  createdAt: Date;
  like_count: number;
  comments_count: number;
  status: 'PUBLISHED' | 'SCHEDULED' | 'DRAFT';
}

// Platform services transform to this format
const transformFacebookPost = (fbPost) => ({
  id: `fb_${fbPost.id}`,
  content: fbPost.message || '',
  mediaUrl: fbPost.full_picture,
  platform: 'facebook',
  // ... other unified fields
});
```

### API Response Consistency

**Rules for all API responses:**
- Same field names for same concepts
- No duplicate data with different field names
- Minimal data transfer - only send what frontend needs

```typescript
// ✅ Good - Consistent response
{
  success: true,
  data: [{
    id: "123",
    accountName: "My Page",    // Always 'accountName'
    platform: "facebook"      // Always 'platform'
  }]
}

// ❌ Bad - Inconsistent naming  
{
  success: true,
  data: [{
    pageId: "123",           // Should be 'id'
    pageName: "My Page",     // Should be 'accountName'  
    provider: "facebook"     // Should be 'platform'
  }]
}
```

## Database Strategy

### What Gets Stored vs Fetched

**Stored in Firebase:**
- ✅ User authentication data
- ✅ Connected social accounts (tokens, credentials)
- ✅ Post drafts (temporary content)
- ❌ Published posts (fetched from platform APIs)

**Fetched from Platform APIs:**
- ✅ Published posts with real-time engagement
- ✅ Account information  
- ✅ Media assets

### Benefits of This Approach:
- **Real-time data**: Always current engagement metrics
- **Single source of truth**: Platform APIs are authoritative
- **No sync issues**: No duplicate data to keep in sync
- **Storage efficiency**: Only store what we need to manage

## Component Reusability Strategy

### Common UI Patterns

Identify and extract reusable components:

```typescript
// ✅ Reusable components to build
/src/components/
  ui/
    IconPicker/          // Used in profile, post composer
    HashtagInput/        // Used in post forms, bio editor
    MediaUploader/       // Used across all content creation
    DateTimePicker/      // Used in scheduling, filters
    
  social/
    AccountSelector/     // Used in composer, settings
    PlatformIcon/        // Used everywhere platforms shown
    PostPreview/         // Used in composer, edit modal
    EngagementStats/     // Used in posts list, analytics
    
  layout/  
    Modal/               // Used for all popups
    LoadingSpinner/      // Used for all loading states
    EmptyState/          // Used when no data to show
```

### Component Design Pattern:
```jsx
// ✅ Good - Flexible, reusable component
class PostPreview extends Component {
  constructor(props) {
    super(props);
  }

  render() {
    const { post, platform, showEngagement = true, size = 'medium' } = this.props;
    
    return (
      <div className={`post-preview post-preview--${platform} post-preview--${size}`}>
        <div className="post-content">
          {post.content}
        </div>
        
        {post.mediaUrl && (
          <MediaPreview url={post.mediaUrl} />
        )}
        
        {showEngagement && (
          <EngagementStats 
            likes={post.like_count}
            comments={post.comments_count}
          />
        )}
      </div>
    );
  }
}

// Usage in different contexts
<PostPreview post={post} platform="facebook" />
<PostPreview post={post} platform="instagram" showEngagement={false} />
<PostPreview post={post} platform="google" size="small" />
```

## Error Handling Strategy

### Graceful Degradation
When one platform fails, others should continue working:

```typescript
// ✅ Good - Isolated platform failures
const publishToMultiplePlatforms = async (content, accounts) => {
  const results = await Promise.allSettled(
    accounts.map(account => publishToAccount(account, content))
  );
  
  const successes = results.filter(r => r.status === 'fulfilled');
  const failures = results.filter(r => r.status === 'rejected');
  
  // Show partial success to user
  if (successes.length > 0) {
    toast.success(`Đăng thành công ${successes.length}/${accounts.length} accounts`);
  }
  
  if (failures.length > 0) {
    toast.error(`${failures.length} accounts failed to publish`);
  }
};
```

## Development Workflow

### Feature Development Checklist:

1. **Backend First**
   - [ ] Check existing routes in `/routes` folder
   - [ ] Create/update router file if needed  
   - [ ] Implement controller with proper error handling
   - [ ] Create service layer for business logic
   - [ ] Add Postman tests with clear documentation
   - [ ] Test all error scenarios

2. **Frontend Second**  
   - [ ] Identify reusable components needed
   - [ ] Check existing components in `/components`
   - [ ] Create reusable components first
   - [ ] Implement feature using components
   - [ ] Add proper loading/error states
   - [ ] Use English for user-facing text

3. **Integration Testing**
   - [ ] Test happy path end-to-end
   - [ ] Test error scenarios  
   - [ ] Test with multiple platforms
   - [ ] Verify responsive design
   - [ ] Check performance with real data

### Code Review Checklist:
- [ ] Router file exists and is registered
- [ ] Postman collection updated
- [ ] No duplicate API responses
- [ ] Components are reusable
- [ ] English text for users
- [ ] Vietnamese responses to AI
- [ ] Error handling implemented
- [ ] No hard-coded values
- [ ] Consistent data models
- [ ] Platform-agnostic design

This architecture ensures the platform remains maintainable, extensible, and user-friendly as it grows.