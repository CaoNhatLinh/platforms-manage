# Server Architecture

## Cấu trúc thư mục đã refactor

```
server/src/
├── types/                          # Layer 1: Type Definitions
│   ├── common/                     # Shared types (ApiResponse, AuthenticatedRequest)
│   ├── entities/                   # Domain entities (SocialAccount, Post)
│   ├── dtos/                       # Data Transfer Objects (PostDTO, AccountHealthDTO)
│   ├── platform/                   # Platform-specific types (facebook, instagram, google)
│   └── index.ts                    # Re-export all
│
├── constants/                      # Layer 2: Constants
│   ├── http.constants.ts           # HTTP_STATUS, ERROR_MESSAGES
│   ├── platform.constants.ts       # PLATFORM_NAMES, POST_STATUS, MEDIA_LIMITS
│   ├── api.constants.ts            # API URLs
│   ├── postValidation.constants.ts # Validation rules
│   └── index.ts
│
├── utils/                          # Layer 3: Pure Utilities
│   ├── date.utils.ts
│   ├── media.utils.ts
│   ├── url.utils.ts
│   ├── postValidators.ts
│   └── index.ts
│
├── mappers/                        # Layer 4: Data Mappers
│   ├── post.mapper.ts              # RawPost -> PostDTO
│   ├── instagram.mapper.ts
│   └── index.ts
│
├── repositories/                   # Layer 5: Data Access
│   ├── posts.repository.ts
│   ├── socialAccounts.repository.ts
│   ├── users.repository.ts
│   ├── drafts.repository.ts
│   └── stories.repository.ts
│
├── services/                       # Layer 6: Services
│   ├── orchestrators/              # [NEW] Cross-platform logic
│   │   ├── publisher.orchestrator.ts   # Publish to multiple platforms
│   │   ├── aggregator.orchestrator.ts  # Aggregate from platforms
│   │   └── index.ts
│   │
│   ├── platforms/                  # Platform implementations
│   │   ├── meta/                   # FB + IG
│   │   │   ├── common/             # Shared Meta logic
│   │   │   ├── facebook/           # Facebook-specific services
│   │   │   ├── instagram/          # Instagram-specific services
│   │   │   └── index.ts
│   │   ├── google/                 # Google Business
│   │   └── index.ts
│   │
│   ├── core/                       # Core business services
│   │   ├── scheduler.service.ts
│   │   └── index.ts
│   │
│   ├── ai/                         # AI services
│   ├── health/                     # Health check services
│   └── socialAccounts.service.ts
│
├── handlers/                       # Layer 7: Request Handlers (Orchestration)
│   ├── posts.handler.ts            # Route to correct platform
│   ├── stories.handler.ts
│   ├── insights.handler.ts
│   ├── media.handler.ts
│   └── index.ts
│
├── controllers/                    # Layer 8: HTTP Controllers
│   ├── posts/
│   ├── stories.controller.ts
│   ├── calendar.controller.ts
│   ├── socialAccounts.controller.ts
│   ├── user.controller.ts
│   ├── ai.controller.ts
│   └── index.ts
│
├── middlewares/                    # Middleware
│   ├── auth.middleware.ts
│   ├── error.middleware.ts
│   ├── validation.middleware.ts
│   └── upload.middleware.ts
│
├── routes/                         # Route definitions
├── config/                         # Configuration
│   ├── app.config.ts
│   └── firebase.config.ts
│
├── app.ts                          # Express app
└── server.ts                       # Entry point
```

## Quy tắc đặt tên

| Category | Convention | Ví dụ |
|----------|------------|-------|
| File names | `kebab-case.type.ts` | `post-validation.middleware.ts` |
| Classes | `PascalCase` | `PostsHandler` |
| Functions | `camelCase` + động từ | `listPosts`, `publishStory` |
| Constants | `SCREAMING_SNAKE_CASE` | `HTTP_STATUS` |
| Interfaces/Types | `PascalCase` + Suffix | `PostDTO`, `UploadOptions` |

## Data Flow

```
Request
   ↓
Route → Controller → Handler → Service/Orchestrator → Platform Service
                        ↓                                     ↓
                    Mapper ←←←←←←←←←←←←←←←←←←←←←←←←←←←←←←←←←←
                        ↓
Response ← Controller ← Handler ← DTO
```

## TODOs
- [ ] Migrate controllers to features/ structure
- [ ] Add more mappers (account.mapper, insights.mapper)
- [ ] Create base controller class
- [ ] Add request/response type definitions per feature
