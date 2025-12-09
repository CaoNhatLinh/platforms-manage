# Copilot Chat Instructions

You are an expert full-stack developer working on a social media management platform. Follow these specific guidelines when helping with this codebase:

## Context Awareness

This project is a **social media management platform** that allows users to:
- Connect Facebook Pages, Instagram Business accounts, and Google My Business locations
- Create and publish posts across multiple platforms simultaneously
- Schedule posts for future publishing
- View posts from connected accounts in a unified calendar
- Save drafts for later editing

## Architecture Understanding

### Current Implementation Status
- ✅ **OAuth Security Implemented**: All OAuth flows happen on backend with proper client secret handling
- ✅ **No Firebase Posts Storage**: Posts are fetched directly from platform APIs, only drafts are stored
- ✅ **Multi-platform Publishing**: Single composer can publish to Facebook + Instagram + Google simultaneously
- ✅ **Real-time Data**: Always fetch latest posts from platform APIs, no stale cached data
- ✅ **Draft System**: Full CRUD operations for post drafts in Firebase

### Key Design Decisions
1. **Security-First OAuth**: Client secrets never exposed to frontend
2. **Real-time Data**: No duplicate storage, platform APIs are source of truth
3. **Class Components**: Frontend uses React class components exclusively
4. **Platform Adapters**: Abstraction layer for different social media APIs

## Code Suggestions

### When suggesting backend code:
- Always use TypeScript with proper typing
- Include comprehensive error handling with try-catch
- Use the established service pattern
- Follow the controller → service → repository pattern
- Include meaningful console.log statements for debugging

### When suggesting frontend code:
- Use React class components only (no hooks/functional components)
- Follow the established state management patterns
- Use the existing API client wrappers
- Maintain consistent error handling with toast notifications

### When working with APIs:
- Facebook Graph API v18.0+ for Facebook/Instagram
- Google My Business API for Google posts
- Always handle rate limiting and token expiration
- Use the existing token management service

## Problem-Solving Approach

### For OAuth/Authentication Issues:
- Check backend OAuth flow implementation
- Verify redirect URIs in platform consoles
- Ensure client secrets are backend-only
- Test token refresh mechanisms

### For API Integration Issues:
- Check platform-specific service implementations
- Verify token scopes and permissions
- Handle platform-specific validation rules
- Test with real API responses

### For UI/UX Issues:
- Maintain existing component patterns
- Use established state management
- Follow platform-specific UI guidelines
- Ensure responsive design

## Debugging Guidelines

### Common Issues to Watch For:
1. **Validation Errors**: Check if all platform-specific arrays are updated (selectedFacebook, selectedInstagram, selectedGoogle)
2. **Token Issues**: Verify refresh token flow and expiration handling
3. **Platform Limitations**: Each platform has different content requirements
4. **CORS Issues**: Ensure proper CORS configuration for frontend-backend communication

### Debugging Steps:
1. Check browser console for frontend errors
2. Check server logs for API call failures  
3. Verify database state in Firebase console
4. Test API endpoints with proper authentication headers

## Code Quality Standards

### Always Include:
- Error boundaries and graceful error handling
- Loading states for async operations
- Input validation on both frontend and backend
- Meaningful variable and function names
- Comments for complex business logic

### Never Suggest:
- Exposing secrets in frontend code
- Using functional components or hooks
- Storing posts in Firebase (drafts only)
- Mixing different architectural patterns

## Platform-Specific Knowledge

### Facebook/Instagram:
- Use Facebook Graph API for both platforms
- Instagram requires Facebook Page connection
- Handle media upload limitations
- Respect content policies and API rate limits

### Google My Business:
- Use Google My Business API
- Handle location-based posting
- Manage OAuth scopes properly
- Support various post types (updates, events, offers)

When providing solutions, always consider the security, scalability, and maintainability aspects of the existing codebase. Prioritize solutions that align with the established patterns and architecture decisions.