# Backend Development Guidelines

## API Design Principles

### Router-First Development
- **Kiểm tra existing endpoints** trước khi tạo mới
- Mỗi feature PHẢI có file router riêng trong `/routes`
- Router phải được register trong `server.ts`
- Naming convention: `feature.routes.ts` (ví dụ: `posts.routes.ts`)

### API Response Standards
- **Không trả về dữ liệu thừa**: Chỉ trả fields cần thiết
- **Không duplicate data**: Tránh cùng data nhưng field name khác
- **Consistent structure**: 
  ```typescript
  // Success response
  { success: true, data: any, message?: string }
  
  // Error response  
  { success: false, message: string, error?: string }
  ```

### Data Normalization
- **Unified field names**: Cùng 1 concept phải cùng tên field
  ```typescript
  // ✅ Good - consistent naming
  { id: "123", accountName: "Page Name", platform: "facebook" }
  
  // ❌ Bad - inconsistent naming  
  { pageId: "123", pageName: "Page Name", provider: "facebook" }
  ```

## Postman Testing Requirements

### Mỗi Router Phải Có:
1. **Collection riêng** cho từng feature
2. **Environment variables** cho base URL, tokens
3. **Pre-request scripts** cho authentication
4. **Test scripts** validate response structure
5. **Documentation** ngắn gọn cho mỗi endpoint

### Postman Collection Structure:
```
📁 Social Media Platform API
  📁 Authentication
    POST /api/auth/login
    POST /api/auth/refresh
  📁 Posts  
    GET /api/posts
    POST /api/posts
    GET /api/posts/drafts
    POST /api/posts/drafts
  📁 Social Accounts
    GET /api/accounts
    GET /api/accounts/auth/facebook
```

### Example Postman Test:
```javascript
// Test script example
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Response has required structure", function () {
    const response = pm.response.json();
    pm.expect(response).to.have.property('success');
    pm.expect(response).to.have.property('data');
});
```

## Error Handling Standards

### Controller Pattern:
```typescript
export const controller = {
  method: async (req: AuthenticatedRequest, res: Response) => {
    try {
      // Validate inputs
      const { param } = req.body;
      if (!param) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: 'Missing required parameter'
        });
      }

      // Business logic
      const result = await service.method(param);
      
      // Success response
      res.json({ success: true, data: result });
    } catch (error: any) {
      console.error('[Controller] Error:', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message
      });
    }
  }
};
```

## Service Layer Standards

### Service Pattern:
```typescript
export const serviceName = {
  methodName: async (params: Type) => {
    try {
      // Input validation
      if (!params.required) {
        throw new Error('Missing required parameter');
      }

      // External API calls
      const response = await axios.get(url, { params });
      
      // Data transformation  
      const transformedData = response.data.map(item => ({
        id: item.id,
        name: item.name,
        // Normalize field names
      }));

      return transformedData;
    } catch (error: any) {
      console.error('[ServiceName] Error:', error);
      throw error;
    }
  }
};
```

## Database Operations

### Repository Pattern:
```typescript
export class Repository {
  private collection = db.collection('collectionName');

  async create(data: Type): Promise<Type> {
    try {
      const docRef = this.collection.doc();
      const now = Timestamp.now();
      
      const sanitizedData = {
        id: docRef.id,
        ...data,
        createdAt: now,
        updatedAt: now
      };

      await docRef.set(sanitizedData);
      return sanitizedData as Type;
    } catch (error: any) {
      throw new Error(`Failed to create: ${error.message}`);
    }
  }
}
```

## API Documentation Requirements

### Each endpoint must have:
```typescript
/**
 * @route GET /api/posts
 * @desc Get user posts (external APIs only)
 * @access Private
 * @query accountId - Optional: filter by account ID
 * @returns { success: true, data: Post[] }
 * 
 * @postman
 * Headers: Authorization: Bearer {{token}}
 * Query: ?accountId=123 (optional)
 * Expected: 200 with posts array
 */
```

## Testing Strategy

### Unit Tests (Optional but Recommended):
```typescript
describe('Posts Service', () => {
  it('should fetch posts from external APIs', async () => {
    const posts = await postsService.getPosts('userId');
    expect(posts).toBeDefined();
    expect(Array.isArray(posts)).toBe(true);
  });
});
```

### Integration Testing with Postman:
- Test all happy paths
- Test error scenarios  
- Test authentication
- Test input validation
- Document expected responses

## Performance Guidelines

### API Optimization:
- **Parallel processing**: Use `Promise.all()` for independent operations
- **Pagination**: Implement for large datasets
- **Caching**: Cache external API responses when appropriate
- **Rate limiting**: Handle platform API limits gracefully

### Example Optimized Code:
```typescript
// ✅ Good - parallel processing
const [fbPosts, igPosts, googlePosts] = await Promise.all([
  facebookService.getPosts(fbAccountId, token),
  instagramService.getMedia(igAccountId, token),  
  googleService.getPosts(googleAccountId, token)
]);

// ❌ Bad - sequential processing
const fbPosts = await facebookService.getPosts(fbAccountId, token);
const igPosts = await instagramService.getMedia(igAccountId, token);
const googlePosts = await googleService.getPosts(googleAccountId, token);
```

## Security Requirements

### Authentication:
- All protected routes use `verifyToken` middleware
- Token validation with proper error handling
- User ownership verification for resources

### Data Sanitization:
- Validate all inputs
- Sanitize data before database operations
- Never trust client-side data

## Deployment Checklist

### Before deploying new endpoints:
- [ ] Router file exists and registered
- [ ] Postman collection updated
- [ ] Error handling implemented
- [ ] Input validation added
- [ ] Console logging for debugging
- [ ] Authentication middleware applied
- [ ] Response structure consistent
- [ ] Documentation updated