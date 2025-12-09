
# Social Media Management Platform - Backend API

## 📋 Project Overview

A comprehensive social media management backend API built with Node.js, TypeScript, and Express. This system provides unified APIs for managing multiple social media platforms (Facebook, Instagram, Google) with features like OAuth authentication, post management, media handling, and account aggregation.

### 🏗️ Architecture Principles

- **Router-First Development**: All new features start with API endpoint design and Postman testing
- **Platform Extensibility**: Modular service architecture for easy platform integration
- **Real-time Data**: Live API calls to platforms for up-to-date content
- **Security**: OAuth 2.0 flows with secure token management
- **Type Safety**: Full TypeScript implementation with strict typing

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Firebase project setup
- Platform developer accounts (Facebook/Meta, Google Cloud Console)

### Installation

```bash
# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Build TypeScript
npm run build

# Start development server
npm run dev

# Start production server
npm start
```

### Environment Configuration

```env
# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@your-project.iam.gserviceaccount.com

# OAuth Configuration
FACEBOOK_APP_ID=your-facebook-app-id
FACEBOOK_APP_SECRET=your-facebook-app-secret
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# API Endpoints
FACEBOOK_GRAPH_API_URL=https://graph.facebook.com
INSTAGRAM_GRAPH_API_URL=https://graph.instagram.com
```

## 📁 Project Structure

```
src/
├── app.ts                 # Express application setup
├── server.ts              # Server entry point
├── config/                # Configuration files
│   ├── env.ts            # Environment variables
│   ├── firebase.ts       # Firebase admin setup
│   └── serviceAccountKey.json
├── controllers/           # Request handlers
│   ├── auth.controller.ts
│   ├── posts.controller.ts
│   ├── facebook.controller.ts
│   └── sounds.controller.ts
├── middlewares/           # Express middlewares
│   ├── auth.middleware.ts
│   ├── errorHandler.ts
│   └── upload.middleware.ts
├── routes/                # API route definitions
│   ├── auth.routes.ts
│   ├── posts.routes.ts
│   ├── facebook.routes.ts
│   └── user.routes.ts
├── services/              # Business logic layer
│   ├── platforms/         # Platform-specific services
│   │   ├── facebook/     # Facebook/Instagram services
│   │   ├── google/       # Google services
│   │   └── instagram/    # Instagram-specific services
│   ├── posts/            # Post management services
│   └── music/            # Music search services
├── types/                 # TypeScript type definitions
├── utils/                 # Utility functions
└── uploads/              # File upload directory

docs/                      # Documentation
├── API_ENDPOINTS.md      # Comprehensive API documentation
├── PLATFORM_ARCHITECTURE.md
└── MIGRATION_REMOVE_TARGETACCOUNTS.md
```

## 🔗 API Overview

### Core Endpoints

| Endpoint | Method | Description | Authentication |
|----------|---------|-------------|----------------|
| `/api/auth/google` | GET | Initialize Google OAuth | None |
| `/api/auth/facebook` | GET | Initialize Facebook OAuth | None |
| `/api/auth/callback/*` | GET | OAuth callback handlers | None |
| `/api/posts` | GET | Fetch posts with filtering | Required |
| `/api/posts/publish` | POST | Publish posts to platforms | Required |
| `/api/social-accounts` | GET | Get connected accounts | Required |
| `/api/sounds/search` | GET | Search music tracks | Required |

### Key Features

- **OAuth 2.0 Integration**: Secure authentication with Facebook and Google
- **Multi-Platform Posting**: Unified API for posting to Facebook, Instagram, and Google
- **Account-Specific Filtering**: Fetch posts filtered by specific social media accounts
- **Media Management**: Upload and manage media files for posts
- **Real-time Data**: Live platform API integration for current data

## 🛠️ Development Guidelines

### Code Standards

1. **TypeScript First**: All new code must be written in TypeScript with strict typing
2. **Router-First Development**: Start with API design and Postman testing
3. **Service Layer Pattern**: Business logic in services, controllers handle HTTP
4. **Error Handling**: Use centralized error handling middleware
5. **Validation**: Input validation at controller level
6. **Language Policy**: English for all UI text, Vietnamese for AI interactions

### Adding New Platforms

1. Create platform service in `src/services/platforms/[platform]/`
2. Implement OAuth flow in `src/controllers/auth.controller.ts`
3. Add platform-specific types in `src/types/index.ts`
4. Update aggregation logic in posts service
5. Create Postman tests for all endpoints

### API Response Standards

```typescript
// Success Response
{
  success: true,
  data: any,
  message?: string
}

// Error Response
{
  success: false,
  error: string,
  details?: any
}
```

## 🧪 Testing

### Postman Collections

All API endpoints must be tested using Postman collections located in `docs/postman/`:

```bash
# Import collections from
docs/postman/
├── Auth_Collection.postman_collection.json
├── Posts_Collection.postman_collection.json
├── Facebook_Collection.postman_collection.json
└── Social_Accounts_Collection.postman_collection.json
```

### Running Tests

```bash
# Run development server for testing
npm run dev

# Build and test production build
npm run build && npm start
```

## 📚 Documentation

- **[API Endpoints](./docs/API_ENDPOINTS.md)**: Complete API documentation
- **[Platform Architecture](./docs/PLATFORM_ARCHITECTURE.md)**: System design overview
- **[Migration Guide](./docs/MIGRATION_REMOVE_TARGETACCOUNTS.md)**: Breaking changes documentation

## 🔒 Security

- OAuth 2.0 implementation with secure token handling
- Environment variable configuration for sensitive data
- Input validation and sanitization
- CORS configuration for client applications
- Firebase authentication for user management

## 🚀 Deployment

### Production Build

```bash
# Build TypeScript to JavaScript
npm run build

# Start production server
npm start
```

### Environment Variables

Ensure all required environment variables are configured for production deployment:

- Firebase service account credentials
- OAuth client IDs and secrets
- API endpoints and URLs
- CORS origins for client applications

## 📞 Support

For development questions or platform integration support, refer to:

1. API documentation in `docs/API_ENDPOINTS.md`
2. Platform-specific service implementations
3. Postman collection examples
4. GitHub Copilot instructions in `.github/` directory
```
server
├─ CHECKLIST_AND_PLAN.md
├─ docs
│  └─ API_DOCUMENTATION.md
├─ package-lock.json
├─ package.json
├─ README.md
├─ src
│  ├─ app.ts
│  ├─ config
│  │  ├─ env.ts
│  │  └─ firebase.ts
│  ├─ constants
│  │  ├─ ai.constants.ts
│  │  ├─ ai.intent.constants.ts
│  │  ├─ api.constants.ts
│  │  ├─ index.ts
│  │  └─ postValidation.constants.ts
│  ├─ controllers
│  │  ├─ ai.controller.ts
│  │  ├─ auth.controller.ts
│  │  ├─ calendar.controller.ts
│  │  ├─ facebook.controller.ts
│  │  ├─ posts
│  │  │  ├─ bulkReels.controller.ts
│  │  │  ├─ drafts.controller.ts
│  │  │  ├─ facebook.posts.controller.ts
│  │  │  ├─ index.ts
│  │  │  ├─ posts.controller.ts
│  │  │  └─ scheduledPosts.controller.ts
│  │  ├─ socialAccounts.controller.ts
│  │  ├─ sounds.controller.ts
│  │  ├─ stories.controller.ts
│  │  └─ user.controller.ts
│  ├─ middleware
│  ├─ middlewares
│  │  ├─ auth.middleware.ts
│  │  ├─ errorHandler.ts
│  │  ├─ postValidation.middleware.ts
│  │  └─ upload.middleware.ts
│  ├─ repositories
│  │  ├─ drafts.repository.ts
│  │  ├─ posts.repository.ts
│  │  ├─ socialAccounts.repository.ts
│  │  ├─ stories.repository.ts
│  │  ├─ users.repository.ts
│  │  └─ userSettings.repository.ts
│  ├─ routes
│  │  ├─ ai.routes.ts
│  │  ├─ auth.routes.ts
│  │  ├─ calendar.routes.ts
│  │  ├─ facebook.routes.ts
│  │  ├─ instagram.routes.ts
│  │  ├─ posts.routes.ts
│  │  ├─ socialAccounts.routes.ts
│  │  ├─ sounds.routes.ts
│  │  ├─ stories.routes.ts
│  │  └─ user.routes.ts
│  ├─ server.ts
│  ├─ services
│  │  ├─ ai
│  │  │  └─ gemini.service.ts
│  │  ├─ core
│  │  │  ├─ scheduler.service.ts
│  │  │  └─ tokenManager.service.ts
│  │  ├─ health
│  │  │  └─ accountHealth.service.ts
│  │  ├─ helpers
│  │  │  └─ singlePostFetcher.ts
│  │  ├─ mappers
│  │  │  ├─ instagram.mapper.ts
│  │  │  └─ post.mapper.ts
│  │  ├─ music
│  │  │  └─ search.service.ts
│  │  ├─ platforms
│  │  │  ├─ facebook
│  │  │  │  ├─ common.ts
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ media.service.ts
│  │  │  │  ├─ pages.service.ts
│  │  │  │  ├─ posts.service.ts
│  │  │  │  └─ reels.service.ts
│  │  │  ├─ google
│  │  │  │  └─ google.service.ts
│  │  │  ├─ instagram
│  │  │  │  └─ instagram.service.ts
│  │  │  ├─ postsAggregator.service.ts
│  │  │  └─ publisher.service.ts
│  │  ├─ README.md
│  │  └─ socialAccounts.service.ts
│  ├─ types
│  │  ├─ dtos.ts
│  │  ├─ index.ts
│  │  └─ postDetail.types.ts
│  └─ utils
│     ├─ payloadProcessor.ts
│     └─ postValidators.ts
└─ tsconfig.json

```