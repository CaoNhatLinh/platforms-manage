# Kế hoạch xử lý Token & Permission Issues

## 📋 Tổng quan

Xử lý các trường hợp người dùng mất quyền truy cập, token hết hạn, hoặc account bị xóa trên các platforms: Facebook, Instagram, Google, TikTok.

---

## 🎯 Các Scenarios cần xử lý

### 1. **Token Expiration**
- Access token hết hạn (Facebook: 60 ngày, Instagram: tùy theo, Google: 1h, TikTok: 24h)
- Refresh token hết hạn
- User chưa grant offline access

### 2. **Permission Changes**
- User bị remove khỏi Page/Business Account
- Role thay đổi (Admin → Editor → Viewer)
- Permission bị thu hồi (publish_pages, manage_pages, etc.)

### 3. **Account Deletion**
- Page/Business Account bị xóa
- User disconnect app
- Account bị Facebook/Google ban

### 4. **Network & API Errors**
- Rate limiting
- Platform downtime
- Invalid response format

---

## 🏗️ Kiến trúc Giải pháp

### A. Token Management Layer

```typescript
// Domain Layer
interface TokenStatus {
    isValid: boolean;
    expiresAt: Date;
    needsRefresh: boolean;
    errorCode?: 'EXPIRED' | 'INVALID' | 'REVOKED' | 'PERMISSION_DENIED';
}

interface ITokenManager {
    validateToken(accountId: string): Promise<TokenStatus>;
    refreshToken(accountId: string): Promise<string>;
    revokeToken(accountId: string): Promise<void>;
}
```

### B. Permission Validation Layer

```typescript
interface PermissionStatus {
    hasAccess: boolean;
    missingPermissions: string[];
    canPublish: boolean;
    canManage: boolean;
}

interface IPermissionValidator {
    checkPermissions(accountId: string, platform: Platform): Promise<PermissionStatus>;
    validatePageAccess(userId: string, pageId: string): Promise<boolean>;
}
```

### C. Health Check Layer

```typescript
interface AccountHealth {
    accountId: string;
    platform: Platform;
    status: 'HEALTHY' | 'WARNING' | 'ERROR' | 'DISCONNECTED';
    lastChecked: Date;
    issues: HealthIssue[];
}

interface HealthIssue {
    type: 'TOKEN_EXPIRED' | 'PERMISSION_LOST' | 'ACCOUNT_DELETED' | 'RATE_LIMITED';
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    message: string;
    resolution: string;
}

interface IAccountHealthChecker {
    checkHealth(accountId: string): Promise<AccountHealth>;
    scheduleHealthCheck(accountId: string, interval: number): void;
}
```

---

## 📊 Implementation Plan

### Phase 1: Token Validation & Refresh (Week 1-2)

#### 1.1 Facebook Token Handler

```typescript
// src-v2/infrastructure/platforms/facebook/FacebookTokenManager.ts
export class FacebookTokenManager implements ITokenManager {
    constructor(
        private readonly accountRepo: ISocialAccountRepository,
        private readonly logger: ILogger
    ) {}

    async validateToken(accountId: string): Promise<TokenStatus> {
        const account = await this.accountRepo.findById(accountId);
        if (!account) {
            return {
                isValid: false,
                expiresAt: new Date(),
                needsRefresh: false,
                errorCode: 'INVALID'
            };
        }

        try {
            // Call Facebook Graph API to validate token
            const response = await axios.get(
                `https://graph.facebook.com/v18.0/me`,
                {
                    params: {
                        access_token: account.accessToken,
                        fields: 'id,name'
                    }
                }
            );

            // Check token expiration using debug_token endpoint
            const debugResponse = await axios.get(
                `https://graph.facebook.com/v18.0/debug_token`,
                {
                    params: {
                        input_token: account.accessToken,
                        access_token: process.env.FACEBOOK_APP_TOKEN
                    }
                }
            );

            const data = debugResponse.data.data;
            const expiresAt = data.expires_at ? new Date(data.expires_at * 1000) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
            const needsRefresh = expiresAt.getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000; // < 7 days

            return {
                isValid: data.is_valid,
                expiresAt,
                needsRefresh,
                errorCode: data.is_valid ? undefined : 'EXPIRED'
            };
        } catch (error: any) {
            this.logger.error('Facebook token validation failed', { accountId }, error);

            // Parse Facebook error
            const fbError = error.response?.data?.error;
            if (fbError?.code === 190) {
                return {
                    isValid: false,
                    expiresAt: new Date(),
                    needsRefresh: false,
                    errorCode: fbError.error_subcode === 463 ? 'EXPIRED' : 'REVOKED'
                };
            }

            return {
                isValid: false,
                expiresAt: new Date(),
                needsRefresh: false,
                errorCode: 'INVALID'
            };
        }
    }

    async refreshToken(accountId: string): Promise<string> {
        const account = await this.accountRepo.findById(accountId);
        if (!account) throw new Error('Account not found');

        try {
            // Exchange short-lived token for long-lived token
            const response = await axios.get(
                `https://graph.facebook.com/v18.0/oauth/access_token`,
                {
                    params: {
                        grant_type: 'fb_exchange_token',
                        client_id: process.env.FACEBOOK_APP_ID,
                        client_secret: process.env.FACEBOOK_APP_SECRET,
                        fb_exchange_token: account.accessToken
                    }
                }
            );

            const newToken = response.data.access_token;

            // Update account with new token
            await this.accountRepo.updateToken(accountId, newToken);

            this.logger.info('Facebook token refreshed', { accountId });
            return newToken;
        } catch (error) {
            this.logger.error('Facebook token refresh failed', { accountId }, error as Error);
            throw error;
        }
    }

    async revokeToken(accountId: string): Promise<void> {
        const account = await this.accountRepo.findById(accountId);
        if (!account) return;

        try {
            await axios.delete(
                `https://graph.facebook.com/v18.0/${account.providerId}/permissions`,
                {
                    params: {
                        access_token: account.accessToken
                    }
                }
            );

            await this.accountRepo.delete(accountId);
            this.logger.info('Facebook token revoked', { accountId });
        } catch (error) {
            this.logger.error('Facebook token revoke failed', { accountId }, error as Error);
        }
    }
}
```

#### 1.2 Google Token Handler

```typescript
// src-v2/infrastructure/platforms/google/GoogleTokenManager.ts
export class GoogleTokenManager implements ITokenManager {
    async validateToken(accountId: string): Promise<TokenStatus> {
        const account = await this.accountRepo.findById(accountId);
        if (!account) {
            return { isValid: false, expiresAt: new Date(), needsRefresh: false, errorCode: 'INVALID' };
        }

        try {
            // Validate using Google OAuth2 tokeninfo endpoint
            const response = await axios.get(
                `https://oauth2.googleapis.com/tokeninfo`,
                {
                    params: {
                        access_token: account.accessToken
                    }
                }
            );

            const expiresIn = parseInt(response.data.expires_in);
            const expiresAt = new Date(Date.now() + expiresIn * 1000);
            const needsRefresh = expiresIn < 300; // < 5 minutes

            return {
                isValid: true,
                expiresAt,
                needsRefresh
            };
        } catch (error: any) {
            if (error.response?.status === 400) {
                return {
                    isValid: false,
                    expiresAt: new Date(),
                    needsRefresh: true,
                    errorCode: 'EXPIRED'
                };
            }

            return {
                isValid: false,
                expiresAt: new Date(),
                needsRefresh: false,
                errorCode: 'INVALID'
            };
        }
    }

    async refreshToken(accountId: string): Promise<string> {
        const account = await this.accountRepo.findById(accountId);
        if (!account || !account.refreshToken) {
            throw new Error('Account not found or refresh token missing');
        }

        try {
            const response = await axios.post(
                `https://oauth2.googleapis.com/token`,
                {
                    client_id: process.env.GOOGLE_CLIENT_ID,
                    client_secret: process.env.GOOGLE_CLIENT_SECRET,
                    refresh_token: account.refreshToken,
                    grant_type: 'refresh_token'
                }
            );

            const newToken = response.data.access_token;
            await this.accountRepo.updateToken(accountId, newToken);

            this.logger.info('Google token refreshed', { accountId });
            return newToken;
        } catch (error) {
            this.logger.error('Google token refresh failed', { accountId }, error as Error);
            throw error;
        }
    }
}
```

#### 1.3 Instagram & TikTok Token Handlers

Similar implementations with platform-specific endpoints and error handling.

---

### Phase 2: Permission Validation (Week 3)

#### 2.1 Facebook Permission Validator

```typescript
// src-v2/application/validators/FacebookPermissionValidator.ts
export class FacebookPermissionValidator implements IPermissionValidator {
    async checkPermissions(accountId: string, platform: Platform): Promise<PermissionStatus> {
        const account = await this.accountRepo.findById(accountId);
        if (!account) {
            return {
                hasAccess: false,
                missingPermissions: [],
                canPublish: false,
                canManage: false
            };
        }

        try {
            // Get current permissions
            const response = await axios.get(
                `https://graph.facebook.com/v18.0/${account.providerId}/permissions`,
                {
                    params: {
                        access_token: account.accessToken
                    }
                }
            );

            const permissions = response.data.data;
            const grantedPermissions = permissions
                .filter((p: any) => p.status === 'granted')
                .map((p: any) => p.permission);

            const requiredPermissions = [
                'pages_manage_posts',
                'pages_read_engagement',
                'pages_show_list'
            ];

            const missingPermissions = requiredPermissions.filter(
                p => !grantedPermissions.includes(p)
            );

            return {
                hasAccess: missingPermissions.length === 0,
                missingPermissions,
                canPublish: grantedPermissions.includes('pages_manage_posts'),
                canManage: grantedPermissions.includes('pages_manage_metadata')
            };
        } catch (error) {
            this.logger.error('Permission check failed', { accountId }, error as Error);
            return {
                hasAccess: false,
                missingPermissions: [],
                canPublish: false,
                canManage: false
            };
        }
    }

    async validatePageAccess(userId: string, pageId: string): Promise<boolean> {
        try {
            const accounts = await this.accountRepo.findByUserId(userId);
            const pageAccount = accounts.find(a => a.providerId === pageId);

            if (!pageAccount) return false;

            // Verify user still has access to the page
            const response = await axios.get(
                `https://graph.facebook.com/v18.0/me/accounts`,
                {
                    params: {
                        access_token: pageAccount.accessToken
                    }
                }
            );

            const userPages = response.data.data;
            return userPages.some((p: any) => p.id === pageId);
        } catch (error) {
            this.logger.error('Page access validation failed', { userId, pageId }, error as Error);
            return false;
        }
    }
}
```

---

### Phase 3: Health Check System (Week 4)

#### 3.1 Account Health Checker

```typescript
// src-v2/application/health/AccountHealthChecker.ts
export class AccountHealthChecker implements IAccountHealthChecker {
    constructor(
        private readonly tokenManager: ITokenManager,
        private readonly permissionValidator: IPermissionValidator,
        private readonly accountRepo: ISocialAccountRepository,
        private readonly notificationService: INotificationService,
        private readonly logger: ILogger
    ) {}

    async checkHealth(accountId: string): Promise<AccountHealth> {
        const account = await this.accountRepo.findById(accountId);
        if (!account) {
            return {
                accountId,
                platform: 'facebook' as Platform,
                status: 'DISCONNECTED',
                lastChecked: new Date(),
                issues: [{
                    type: 'ACCOUNT_DELETED',
                    severity: 'CRITICAL',
                    message: 'Account not found in database',
                    resolution: 'Please reconnect your account'
                }]
            };
        }

        const issues: HealthIssue[] = [];

        // 1. Check token validity
        const tokenStatus = await this.tokenManager.validateToken(accountId);
        if (!tokenStatus.isValid) {
            issues.push({
                type: 'TOKEN_EXPIRED',
                severity: 'CRITICAL',
                message: `Access token is ${tokenStatus.errorCode?.toLowerCase() || 'invalid'}`,
                resolution: tokenStatus.errorCode === 'EXPIRED' 
                    ? 'Token will be automatically refreshed'
                    : 'Please reconnect your account'
            });
        } else if (tokenStatus.needsRefresh) {
            issues.push({
                type: 'TOKEN_EXPIRED',
                severity: 'MEDIUM',
                message: 'Access token expires soon',
                resolution: 'Token will be refreshed automatically'
            });

            // Auto-refresh token
            try {
                await this.tokenManager.refreshToken(accountId);
                this.logger.info('Token auto-refreshed', { accountId });
            } catch (error) {
                issues.push({
                    type: 'TOKEN_EXPIRED',
                    severity: 'HIGH',
                    message: 'Failed to refresh token',
                    resolution: 'Please reconnect your account'
                });
            }
        }

        // 2. Check permissions
        const permissionStatus = await this.permissionValidator.checkPermissions(
            accountId,
            account.provider as Platform
        );

        if (!permissionStatus.hasAccess) {
            issues.push({
                type: 'PERMISSION_LOST',
                severity: 'HIGH',
                message: `Missing permissions: ${permissionStatus.missingPermissions.join(', ')}`,
                resolution: 'Please grant the required permissions by reconnecting'
            });
        }

        // 3. Test basic API call
        try {
            await this.testApiConnection(account);
        } catch (error: any) {
            const errorCode = error.response?.data?.error?.code;
            if (errorCode === 190) {
                issues.push({
                    type: 'TOKEN_EXPIRED',
                    severity: 'CRITICAL',
                    message: 'Token has been revoked',
                    resolution: 'Please reconnect your account'
                });
            } else if (errorCode === 10) {
                issues.push({
                    type: 'PERMISSION_LOST',
                    severity: 'HIGH',
                    message: 'You no longer have access to this page',
                    resolution: 'Please verify your page access and reconnect'
                });
            } else {
                issues.push({
                    type: 'RATE_LIMITED',
                    severity: 'MEDIUM',
                    message: 'API connection test failed',
                    resolution: 'Please try again later or contact support'
                });
            }
        }

        // Determine overall status
        let status: AccountHealth['status'] = 'HEALTHY';
        const criticalIssues = issues.filter(i => i.severity === 'CRITICAL');
        const highIssues = issues.filter(i => i.severity === 'HIGH');

        if (criticalIssues.length > 0) {
            status = 'ERROR';
        } else if (highIssues.length > 0) {
            status = 'WARNING';
        } else if (issues.length > 0) {
            status = 'WARNING';
        }

        // Send notification if there are critical issues
        if (criticalIssues.length > 0) {
            await this.notificationService.sendAccountIssueNotification(
                account.userId,
                account,
                issues
            );
        }

        return {
            accountId,
            platform: account.provider as Platform,
            status,
            lastChecked: new Date(),
            issues
        };
    }

    private async testApiConnection(account: any): Promise<void> {
        // Platform-specific API test
        if (account.provider === 'facebook_page') {
            await axios.get(
                `https://graph.facebook.com/v18.0/${account.providerId}`,
                {
                    params: {
                        access_token: account.accessToken,
                        fields: 'id,name'
                    }
                }
            );
        }
        // Add other platforms...
    }

    scheduleHealthCheck(accountId: string, interval: number): void {
        // Schedule periodic health checks (e.g., every 24 hours)
        setInterval(async () => {
            await this.checkHealth(accountId);
        }, interval);
    }
}
```

---

### Phase 4: Error Recovery Middleware (Week 5)

#### 4.1 Publication Error Handler

```typescript
// src-v2/application/middlewares/PublicationErrorHandler.ts
export class PublicationErrorHandler {
    constructor(
        private readonly healthChecker: IAccountHealthChecker,
        private readonly accountRepo: ISocialAccountRepository,
        private readonly logger: ILogger
    ) {}

    async handlePublicationError(
        error: any,
        accountId: string,
        context: { userId: string; postContent: string; platform: string }
    ): Promise<PublicationErrorResult> {
        const errorCode = error.response?.data?.error?.code;
        const errorMessage = error.response?.data?.error?.message || error.message;

        this.logger.error('Publication failed', {
            accountId,
            errorCode,
            errorMessage,
            platform: context.platform
        });

        // Run health check
        const health = await this.healthChecker.checkHealth(accountId);

        // Categorize error
        let errorType: 'TOKEN_ISSUE' | 'PERMISSION_ISSUE' | 'CONTENT_ISSUE' | 'RATE_LIMIT' | 'UNKNOWN' = 'UNKNOWN';
        let shouldRetry = false;
        let retryAfter = 0;
        let userAction: string | null = null;

        if (errorCode === 190) {
            errorType = 'TOKEN_ISSUE';
            userAction = 'Please reconnect your account';

            // Try to refresh token
            try {
                const tokenManager = this.getTokenManager(context.platform);
                await tokenManager.refreshToken(accountId);
                shouldRetry = true;
                this.logger.info('Token refreshed after error, will retry', { accountId });
            } catch (refreshError) {
                this.logger.error('Token refresh failed', { accountId }, refreshError as Error);
            }
        } else if (errorCode === 10 || errorCode === 200) {
            errorType = 'PERMISSION_ISSUE';
            userAction = 'You no longer have permission to post to this page. Please verify your access.';
        } else if (errorCode === 368 || errorCode === 80001) {
            errorType = 'RATE_LIMIT';
            shouldRetry = true;
            retryAfter = 3600; // 1 hour
            userAction = 'Rate limit exceeded. Your post will be retried automatically.';
        } else if (errorCode >= 400 && errorCode < 500) {
            errorType = 'CONTENT_ISSUE';
            userAction = `Content validation failed: ${errorMessage}`;
        }

        // Mark account as unhealthy if needed
        if (errorType === 'TOKEN_ISSUE' || errorType === 'PERMISSION_ISSUE') {
            await this.accountRepo.markAsUnhealthy(accountId, {
                reason: errorType,
                message: errorMessage,
                timestamp: new Date()
            });
        }

        return {
            errorType,
            errorMessage,
            shouldRetry,
            retryAfter,
            userAction,
            healthStatus: health
        };
    }

    private getTokenManager(platform: string): ITokenManager {
        // Factory pattern to get platform-specific token manager
        // Implementation depends on DI container
        throw new Error('Not implemented');
    }
}

interface PublicationErrorResult {
    errorType: 'TOKEN_ISSUE' | 'PERMISSION_ISSUE' | 'CONTENT_ISSUE' | 'RATE_LIMIT' | 'UNKNOWN';
    errorMessage: string;
    shouldRetry: boolean;
    retryAfter: number;
    userAction: string | null;
    healthStatus: AccountHealth;
}
```

---

### Phase 5: Notification System (Week 6)

#### 5.1 Account Issue Notifier

```typescript
// src-v2/application/notifications/AccountIssueNotifier.ts
export class AccountIssueNotifier {
    constructor(
        private readonly notificationRepo: INotificationRepository,
        private readonly logger: ILogger
    ) {}

    async sendAccountIssueNotification(
        userId: string,
        account: any,
        issues: HealthIssue[]
    ): Promise<void> {
        const criticalIssues = issues.filter(i => i.severity === 'CRITICAL');
        if (criticalIssues.length === 0) return;

        const platformName = this.getPlatformDisplayName(account.provider);
        const accountName = account.name || account.providerId;

        const notification = {
            userId,
            type: 'ACCOUNT_ISSUE' as const,
            title: `${platformName} Connection Issue`,
            message: `Your ${platformName} account "${accountName}" needs attention.`,
            data: {
                accountId: account.id,
                platform: account.provider,
                issues: criticalIssues.map(i => ({
                    type: i.type,
                    message: i.message,
                    resolution: i.resolution
                }))
            },
            priority: 'HIGH' as const,
            createdAt: new Date()
        };

        await this.notificationRepo.create(notification);
        this.logger.info('Account issue notification sent', { userId, accountId: account.id });

        // Send email notification for critical issues
        await this.sendEmailNotification(userId, account, criticalIssues);
    }

    private async sendEmailNotification(
        userId: string,
        account: any,
        issues: HealthIssue[]
    ): Promise<void> {
        // Email implementation
        // Use service like SendGrid, AWS SES, etc.
    }

    private getPlatformDisplayName(provider: string): string {
        const map: Record<string, string> = {
            'facebook_page': 'Facebook',
            'instagram_business': 'Instagram',
            'google_business': 'Google My Business',
            'tiktok': 'TikTok'
        };
        return map[provider] || provider;
    }
}
```

---

### Phase 6: Background Jobs (Week 7)

#### 6.1 Health Check Scheduler

```typescript
// src-v2/infrastructure/jobs/HealthCheckScheduler.ts
import cron from 'node-cron';

export class HealthCheckScheduler {
    constructor(
        private readonly healthChecker: IAccountHealthChecker,
        private readonly accountRepo: ISocialAccountRepository,
        private readonly logger: ILogger
    ) {}

    start(): void {
        // Run health checks every 6 hours
        cron.schedule('0 */6 * * *', async () => {
            this.logger.info('Starting scheduled health checks');
            await this.runHealthChecks();
        });

        // Run token refresh every 24 hours
        cron.schedule('0 0 * * *', async () => {
            this.logger.info('Starting scheduled token refresh');
            await this.refreshExpiringTokens();
        });

        this.logger.info('Health check scheduler started');
    }

    private async runHealthChecks(): Promise<void> {
        try {
            // Get all active accounts
            const accounts = await this.accountRepo.findAll({
                isActive: true
            });

            this.logger.info(`Running health checks for ${accounts.length} accounts`);

            // Run health checks in batches to avoid overwhelming the system
            const batchSize = 10;
            for (let i = 0; i < accounts.length; i += batchSize) {
                const batch = accounts.slice(i, i + batchSize);
                await Promise.all(
                    batch.map(account => 
                        this.healthChecker.checkHealth(account.id)
                            .catch(error => {
                                this.logger.error('Health check failed', { accountId: account.id }, error);
                            })
                    )
                );

                // Small delay between batches
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            this.logger.info('Health checks completed');
        } catch (error) {
            this.logger.error('Health check scheduler error', {}, error as Error);
        }
    }

    private async refreshExpiringTokens(): Promise<void> {
        try {
            const accounts = await this.accountRepo.findAll({
                isActive: true
            });

            for (const account of accounts) {
                try {
                    const tokenManager = this.getTokenManager(account.provider);
                    const status = await tokenManager.validateToken(account.id);

                    if (status.needsRefresh) {
                        await tokenManager.refreshToken(account.id);
                        this.logger.info('Token refreshed proactively', { accountId: account.id });
                    }
                } catch (error) {
                    this.logger.error('Token refresh failed', { accountId: account.id }, error as Error);
                }
            }
        } catch (error) {
            this.logger.error('Token refresh scheduler error', {}, error as Error);
        }
    }

    private getTokenManager(platform: string): ITokenManager {
        // Get platform-specific token manager
        throw new Error('Not implemented');
    }
}
```

---

## 🎨 UI/UX Flow

### 1. Account Status Indicators

```jsx
// client-class/src/modules/social/components/AccountStatusBadge.jsx
const AccountStatusBadge = ({ account }) => {
    const getStatusConfig = () => {
        switch (account.healthStatus) {
            case 'HEALTHY':
                return {
                    icon: HiCheckCircle,
                    color: 'text-green-600',
                    bg: 'bg-green-50',
                    label: 'Connected'
                };
            case 'WARNING':
                return {
                    icon: HiExclamationTriangle,
                    color: 'text-amber-600',
                    bg: 'bg-amber-50',
                    label: 'Needs Attention'
                };
            case 'ERROR':
            case 'DISCONNECTED':
                return {
                    icon: HiXCircle,
                    color: 'text-red-600',
                    bg: 'bg-red-50',
                    label: 'Disconnected'
                };
        }
    };

    const config = getStatusConfig();
    const Icon = config.icon;

    return (
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${config.bg}`}>
            <Icon className={`w-4 h-4 ${config.color}`} />
            <span className={`text-xs font-medium ${config.color}`}>
                {config.label}
            </span>
        </div>
    );
};
```

### 2. Reconnect Flow

```jsx
// client-class/src/modules/social/components/ReconnectPrompt.jsx
const ReconnectPrompt = ({ account, onReconnect }) => {
    const issues = account.healthIssues || [];
    const criticalIssues = issues.filter(i => i.severity === 'CRITICAL');

    if (criticalIssues.length === 0) return null;

    return (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
            <div className="flex items-start gap-3">
                <HiExclamationCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                    <h4 className="font-bold text-red-900 mb-2">
                        Connection Issue with {getPlatformName(account.provider)}
                    </h4>
                    <ul className="space-y-1 mb-3">
                        {criticalIssues.map((issue, idx) => (
                            <li key={idx} className="text-sm text-red-700">
                                • {issue.message}
                            </li>
                        ))}
                    </ul>
                    <button
                        onClick={() => onReconnect(account)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
                    >
                        <HiArrowPath className="w-4 h-4" />
                        Reconnect Account
                    </button>
                </div>
            </div>
        </div>
    );
};
```

### 3. Publication Error Handling

```jsx
// Update PostsQueueManager to show account issues
async processPost(queueId, payload) {
    try {
        // ... existing code ...

        const response = await postsService.createPost(dataToSend);

        // Check for account health issues in response
        if (response.accountIssues) {
            const issues = response.accountIssues;
            const criticalAccounts = issues.filter(i => i.severity === 'CRITICAL');

            if (criticalAccounts.length > 0) {
                // Show reconnect prompt
                this.updateQueueItem(queueId, {
                    status: 'failed',
                    error: `Connection issue with ${criticalAccounts.length} account(s). Please reconnect.`,
                    accountIssues: issues
                });
                return;
            }
        }

        // ... rest of code ...
    } catch (error) {
        // ... error handling ...
    }
}
```

---

## 📈 Monitoring & Analytics

### 1. Health Metrics Dashboard

Track:
- Token refresh success rate
- Permission validation failures
- Account disconnection rate
- Publication error breakdown by platform
- Average time to detect issues

### 2. Alerting

Send alerts when:
- Token refresh failure rate > 5%
- More than 10 accounts disconnected in 1 hour
- Rate limiting errors spike
- Critical permission issues detected

---

## 🔄 Recovery Workflows

### Automatic Recovery
1. **Token Expired**: Auto-refresh using refresh token
2. **Rate Limited**: Retry with exponential backoff
3. **Temporary API Error**: Retry 3 times with delay

### Manual Recovery Required
1. **Permission Revoked**: User must reconnect and grant permissions
2. **Account Deleted**: User must add new account
3. **Refresh Token Expired**: User must re-authenticate

---

## ✅ Testing Plan

### Unit Tests
- Token validation logic
- Permission checking
- Error categorization
- Health status calculation

### Integration Tests
- Token refresh flow
- API error handling
- Notification delivery
- Background job execution

### E2E Tests
- User reconnects expired account
- Publication fails due to permission issue
- Health check detects and notifies user
- Token auto-refreshes before expiration

---

## 📝 Database Schema Updates

```typescript
// Add health tracking fields to SocialAccount
interface SocialAccount {
    // ... existing fields ...
    
    healthStatus: 'HEALTHY' | 'WARNING' | 'ERROR' | 'DISCONNECTED';
    lastHealthCheck: Date;
    healthIssues: {
        type: string;
        severity: string;
        message: string;
        detectedAt: Date;
    }[];
    tokenExpiresAt?: Date;
    lastTokenRefresh?: Date;
}

// Add AccountHealthLog collection
interface AccountHealthLog {
    id: string;
    accountId: string;
    userId: string;
    platform: string;
    status: string;
    issues: any[];
    checkedAt: Date;
}
```

---

## 🚀 Deployment Strategy

### Week 1-2: Token Management
- Deploy token validation
- Deploy auto-refresh mechanism
- Monitor refresh success rate

### Week 3-4: Permission & Health Checks
- Deploy permission validation
- Deploy health checker
- Start background jobs

### Week 5-6: Error Handling & Notifications
- Deploy error recovery middleware
- Deploy notification system
- Monitor notification delivery

### Week 7: Polish & Optimization
- Performance tuning
- Add monitoring dashboards
- Documentation

---

## 📚 Documentation Required

1. **Developer Docs**
   - Token manager API
   - Health check integration
   - Error handling patterns

2. **User Docs**
   - Why reconnection is needed
   - How to fix permission issues
   - Understanding account status

3. **Operations Docs**
   - Monitoring dashboards
   - Alert response procedures
   - Troubleshooting guide

---

## 🎯 Success Metrics

- **< 1%** of publications fail due to token issues
- **< 5 minutes** average time to detect account issues
- **> 95%** token refresh success rate
- **< 1 hour** average time for user to be notified
- **> 90%** of token expirations handled automatically

