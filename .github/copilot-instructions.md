# GitHub Copilot Instructions

## Project Overview

This is a social media management platform built with:
- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React (Class Components) + Vite  
- **Database**: Firebase Firestore
- **APIs**: Facebook Graph API, Instagram Basic Display API, Google My Business API
- **Authentication**: Firebase Auth with custom middleware

## Quick Reference

### Essential Guidelines
- **Backend-First Development**: Always check existing routes before creating new endpoints
- **Router-First Approach**: Every feature MUST have dedicated router file  
- **Component Reusability**: Build small, reusable components to avoid code duplication
- **English UI**: All user-facing text in English for consistency
- **Vietnamese AI**: Always respond to AI/Copilot questions in Vietnamese
- **Clean Data**: No duplicate/redundant data in API responses
- **Postman Documentation**: Every endpoint needs comprehensive Postman tests

## File Organization

### Backend (`/server`)
```
routes/           # Router files (feature.routes.ts)
controllers/      # Request handlers  
services/         # Business logic + external APIs
repositories/     # Database operations
adapters/         # Platform-specific logic
```

### Frontend (`/client-class`)  
```
features/         # Feature-based modules
components/       # Reusable UI components
services/         # API client wrappers
utils/            # Shared utilities
```

## Development Patterns

### Backend Development Process:
1. **Check existing routes**: `grep -r "endpoint" server/src/routes/`
2. **Create/update router file**: `feature.routes.ts`
3. **Implement controller**: With proper error handling
4. **Add Postman tests**: Comprehensive documentation
5. **Test all scenarios**: Happy path + error cases

### Frontend Development Process:
1. **Check existing components**: Look for reusable patterns
2. **Design component API**: Clear props interface
3. **Build reusable first**: Create generic components
4. **Implement feature**: Using reusable components
5. **English text**: All user-facing messages
6. **Vietnamese AI**: Respond to AI requests in Vietnamese

### API Response Standards:
```typescript
// ✅ Consistent structure
{ success: true, data: any, message?: string }
{ success: false, message: string, error?: string }

// ✅ Unified field names  
{ id: "123", accountName: "Page", platform: "facebook" }

// ❌ No redundant data
// ❌ No different names for same concept
```

## Component Reusability Focus

### Common Reusable Components:
- `IconPicker` - Icon selection (multiple contexts)
- `HashtagInput` - Hashtag suggestions  
- `PostPreview` - Platform-specific previews
- `AccountSelector` - Social account picker
- `MediaUploader` - File upload management
- `DateTimePicker` - Schedule time selection
- `LoadingSpinner` - Loading states
- `EmptyState` - No data scenarios

### Component Design Pattern:
```jsx
class ReusableComponent extends Component {
  constructor(props) {
    super(props);
    // Flexible, configurable state
  }

  render() {
    const { 
      data, 
      onAction, 
      variant = 'default',
      size = 'medium',
      ...otherProps 
    } = this.props;
    
    // Flexible rendering based on props
  }
}
```

## Platform Architecture

### Extensible Design:
- Easy to add new social platforms
- Unified data models across platforms
- Platform-agnostic scheduling system
- Consistent API regardless of platform limitations

### Database Strategy:
- ✅ Store: User data, social accounts, drafts
- ❌ Don't store: Published posts (fetch from APIs)
- ✅ Real-time: Always current engagement metrics

## Key Requirements

### Security:
- OAuth client secrets backend-only
- Token management through backend
- Input validation everywhere

### Data Consistency:  
- Unified field names across platforms
- No duplicate data with different names
- Minimal API responses - only necessary data

### User Experience:
- English interface text
- Vietnamese AI responses
- Simple, clean design
- Intuitive navigation  
- Responsive mobile design

### Code Quality:
- Clean, maintainable code
- Comprehensive error handling
- Postman documentation for all endpoints
- Reusable component architecture

Remember: Build for the future - make it easy to add new platforms and features without breaking existing functionality.