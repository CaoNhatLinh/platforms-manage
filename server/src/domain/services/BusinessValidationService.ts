import { PlatformCapabilitiesFactory } from '../../infrastructure/adapters/platforms/PlatformCapabilities';
import { ValidationError } from '../errors';
import { IPostRepository } from '../ports/IPostRepository';
import { IScheduleGroupRepository } from '../ports/IScheduleGroupRepository';
import { ISocialAccountRepository } from '../ports/ISocialAccountRepository';

const MAX_VIDEO_DURATION: Record<string, number> = {
    tiktok: 180,
    instagram: 90,
    default: 480,
};

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;
const TOKEN_EXPIRY_WARNING_DAYS = 50;
const DAILY_LIMIT_WARNING_THRESHOLD = 0.8;
const CONFLICT_SEVERITY_THRESHOLD_MINUTES = 5;
const FUTURE_SCHEDULE_DAYS = 30;

interface ValidationResult {
    isValid: boolean;
    errors: ValidationError[];
    warnings: string[];
    recommendations: string[];
}

interface ScheduleConflict {
    type: 'time_overlap' | 'platform_limit' | 'account_limit';
    severity: 'error' | 'warning';
    message: string;
    conflictingItems: Array<{
        id: string;
        time: Date;
        platform: string;
        accountId: string;
    }>;
}

interface BusinessRuleViolation {
    rule: string;
    severity: 'error' | 'warning';
    message: string;
    suggestedAction?: string;
}

class BusinessValidationService {
    private static readonly BUSINESS_RULES = {
        MAX_DAILY_POSTS: 50,
        MAX_HOURLY_POSTS: 10,
        BUSINESS_HOURS_START: 8,
        BUSINESS_HOURS_END: 18,
        MIN_POST_INTERVAL_MINUTES: 15,
        WEEKEND_POSTING_ALLOWED: true,
        MAX_TEXT_LENGTH_BUFFER: 0.9,
        MAX_TAGS_PER_MEDIA_ASSET: 15,
    };

    constructor(
        private readonly scheduleRepo: IScheduleGroupRepository,
        private readonly postRepo: IPostRepository,
        private readonly accountRepo: ISocialAccountRepository
    ) { }

    public validateBulkOperation = async (
        userId: string,
        items: Array<{
            id: string;
            platforms: string[];
            accountIds: string[];
            scheduledTime?: Date;
            content: {
                text?: string;
                mediaCount?: number;
                videoDuration?: number;
                formats?: string[];
            };
        }>
    ): Promise<ValidationResult> => {
        const errors: ValidationError[] = [];
        const warnings: string[] = [];
        const recommendations: string[] = [];

        const conflictResult = await this.validateScheduleConflicts(userId, items);
        errors.push(...conflictResult.errors);
        warnings.push(...conflictResult.warnings);
        recommendations.push(...conflictResult.recommendations);

        const compatibilityResult = await this.validatePlatformCompatibility(items);
        errors.push(...compatibilityResult.errors);
        warnings.push(...compatibilityResult.warnings);
        recommendations.push(...compatibilityResult.recommendations);

        const businessResult = await this.validateBusinessRules(userId, items);
        errors.push(...businessResult.errors);
        warnings.push(...businessResult.warnings);
        recommendations.push(...businessResult.recommendations);

        const accountResult = await this.validateAccountHealth(userId, items);
        errors.push(...accountResult.errors);
        warnings.push(...accountResult.warnings);
        recommendations.push(...accountResult.recommendations);

        return {
            isValid: errors.length === 0,
            errors,
            warnings,
            recommendations,
        };
    };

    public validateScheduleConflicts = async (
        userId: string,
        items: Array<{
            id: string;
            platforms: string[];
            accountIds: string[];
            scheduledTime?: Date;
        }>
    ): Promise<{ errors: ValidationError[]; warnings: string[]; recommendations: string[] }> => {
        const errors: ValidationError[] = [];
        const warnings: string[] = [];
        const recommendations: string[] = [];

        const accountTimeMap = new Map<string, Array<{ id: string; time: Date; platforms: string[] }>>();

        for (const item of items) {
            if (!item.scheduledTime) continue;

            for (const accountId of item.accountIds) {
                if (!accountTimeMap.has(accountId)) accountTimeMap.set(accountId, []);
                accountTimeMap.get(accountId)!.push({
                    id: item.id,
                    time: item.scheduledTime,
                    platforms: item.platforms,
                });
            }
        }

        for (const [accountId, scheduleItems] of Array.from(accountTimeMap.entries())) {
            const conflicts = this.findTimeConflicts(scheduleItems);

            for (const conflict of conflicts) {
                if (conflict.severity === 'error') {
                    errors.push(
                        new ValidationError(
                            {
                                requestId: 'bulk-validation',
                                businessId: userId,
                                platform: 'system',
                                action: 'validate_schedule_conflicts',
                                metadata: { accountId, conflict: conflict.message },
                            },
                            `Schedule conflict for account ${accountId}: ${conflict.message}`
                        )
                    );
                } else {
                    warnings.push(`Account ${accountId}: ${conflict.message}`);
                    recommendations.push('Consider spacing out posts by at least 15 minutes');
                }
            }
        }

        const scheduledItems = items.filter((item) => item.scheduledTime) as { id: string; accountIds: string[]; scheduledTime: Date }[];
        if (scheduledItems.length > 0) {
            const existingConflicts = await this.checkExistingScheduleConflicts(
                userId,
                scheduledItems
            );

            for (const conflict of existingConflicts) {
                if (conflict.severity === 'error') {
                    errors.push(
                        new ValidationError(
                            {
                                requestId: 'bulk-validation',
                                businessId: userId,
                                platform: 'system',
                                action: 'validate_existing_conflicts',
                                metadata: { conflict: conflict.message },
                            },
                            conflict.message
                        )
                    );
                } else {
                    warnings.push(conflict.message);
                }
            }
        }

        return { errors, warnings, recommendations };
    };

    public validatePlatformCompatibility = async (
        items: Array<{
            id: string;
            platforms: string[];
            content: {
                text?: string;
                mediaCount?: number;
                videoDuration?: number;
                formats?: string[];
            };
        }>
    ): Promise<{ errors: ValidationError[]; warnings: string[]; recommendations: string[] }> => {
        const errors: ValidationError[] = [];
        const warnings: string[] = [];
        const recommendations: string[] = [];

        for (const item of items) {
            for (const platform of item.platforms) {
                try {
                    const capabilities = PlatformCapabilitiesFactory.getCapabilities(platform);

                    if (item.content.text && item.content.text.length > capabilities.getMaxContentLength()) {
                        errors.push(
                            new ValidationError(
                                {
                                    requestId: 'bulk-validation',
                                    businessId: '',
                                    platform,
                                    action: 'validate_content_length',
                                    metadata: {
                                        itemId: item.id,
                                        textLength: item.content.text.length,
                                        maxLength: capabilities.getMaxContentLength(),
                                    },
                                },
                                `Text too long for ${platform}: ${item.content.text.length
                                }/${capabilities.getMaxContentLength()} characters`
                            )
                        );
                        recommendations.push(`Truncate text or split into multiple posts for ${platform}`);
                    }

                    if (
                        item.content.mediaCount &&
                        item.content.mediaCount > capabilities.getMaxMediaCount()
                    ) {
                        errors.push(
                            new ValidationError(
                                {
                                    requestId: 'bulk-validation',
                                    businessId: '',
                                    platform,
                                    action: 'validate_media_count',
                                    metadata: {
                                        itemId: item.id,
                                        mediaCount: item.content.mediaCount,
                                        maxCount: capabilities.getMaxMediaCount(),
                                    },
                                },
                                `Too many media files for ${platform}: ${item.content.mediaCount
                                }/${capabilities.getMaxMediaCount()}`
                            )
                        );
                        recommendations.push(`Reduce media count for ${platform}`);
                    }

                    if (item.content.formats) {
                        const supportedTypes = capabilities.getSupportedMediaTypes() as string[];
                        const unsupported = item.content.formats.filter((format) => {
                            const type = format.includes('video') ? 'video' : 'image';
                            return !supportedTypes.includes(type);
                        });

                        if (unsupported.length > 0) {
                            errors.push(
                                new ValidationError(
                                    {
                                        requestId: 'bulk-validation',
                                        businessId: '',
                                        platform,
                                        action: 'validate_media_types',
                                        metadata: { itemId: item.id, unsupportedFormats: unsupported },
                                    },
                                    `Unsupported media formats for ${platform}: ${unsupported.join(', ')}`
                                )
                            );
                            recommendations.push(
                                `Convert media to supported formats: ${supportedTypes.join(', ')}`
                            );
                        }
                    }

                    if (item.content.videoDuration && item.content.formats?.some((f) => f.includes('video'))) {
                        const maxDuration = MAX_VIDEO_DURATION[platform] ?? MAX_VIDEO_DURATION.default;

                        if (item.content.videoDuration > maxDuration) {
                            errors.push(
                                new ValidationError(
                                    {
                                        requestId: 'bulk-validation',
                                        businessId: '',
                                        platform,
                                        action: 'validate_video_duration',
                                        metadata: {
                                            itemId: item.id,
                                            duration: item.content.videoDuration,
                                            maxDuration,
                                        },
                                    },
                                    `Video too long for ${platform}: ${item.content.videoDuration}s (max ${maxDuration}s)`
                                )
                            );
                            recommendations.push(`Trim video for ${platform}`);
                        }
                    }
                } catch (error) {
                    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                    errors.push(
                        new ValidationError(
                            {
                                requestId: 'bulk-validation',
                                businessId: '',
                                platform,
                                action: 'validate_platform_capabilities',
                                metadata: { itemId: item.id, error: errorMessage },
                            },
                            `Failed to validate ${platform} capabilities: ${errorMessage}`
                        )
                    );
                }
            }
        }

        return { errors, warnings, recommendations };
    };

    public validateBusinessRules = async (
        userId: string,
        items: Array<{
            id: string;
            platforms: string[];
            accountIds: string[];
            scheduledTime?: Date;
        }>
    ): Promise<{ errors: ValidationError[]; warnings: string[]; recommendations: string[] }> => {
        const errors: ValidationError[] = [];
        const warnings: string[] = [];
        const recommendations: string[] = [];

        const dailyLimitResult = await this.validateDailyPostingLimits(userId, items);
        errors.push(...dailyLimitResult.errors);
        warnings.push(...dailyLimitResult.warnings);

        const businessHoursResult = this.validateBusinessHours(items);
        warnings.push(...businessHoursResult.warnings);
        recommendations.push(...businessHoursResult.recommendations);

        const frequencyResult = this.validatePostingFrequency(items);
        errors.push(...frequencyResult.errors);
        warnings.push(...frequencyResult.warnings);
        recommendations.push(...frequencyResult.recommendations);

        return { errors, warnings, recommendations };
    };

    public validateAccountHealth = async (
        userId: string,
        items: Array<{
            id: string;
            accountIds: string[];
        }>
    ): Promise<{ errors: ValidationError[]; warnings: string[]; recommendations: string[] }> => {
        const errors: ValidationError[] = [];
        const warnings: string[] = [];
        const recommendations: string[] = [];

        const allAccountIds = Array.from(new Set(items.flatMap((item) => item.accountIds)));
        const userAccounts = await this.accountRepo.findByUserId(userId);

        for (const accountId of allAccountIds) {
            try {
                const account = userAccounts.find(
                    (acc) => acc.id === accountId || acc.providerId === accountId
                );

                if (!account) {
                    errors.push(
                        new ValidationError(
                            {
                                requestId: 'bulk-validation',
                                businessId: userId,
                                platform: 'system',
                                action: 'validate_account_exists',
                                metadata: { accountId },
                            },
                            `Account not found: ${accountId}`
                        )
                    );
                    continue;
                }

                if (account.userId !== userId) {
                    errors.push(
                        new ValidationError(
                            {
                                requestId: 'bulk-validation',
                                businessId: userId,
                                platform: 'system',
                                action: 'validate_account_ownership',
                                metadata: { accountId, accountUserId: account.userId },
                            },
                            `Account ${accountId} does not belong to user`
                        )
                    );
                }

                if (account.updatedAt) {
                    const daysSinceUpdate = (Date.now() - account.updatedAt.getTime()) / MS_PER_DAY;
                    if (daysSinceUpdate > TOKEN_EXPIRY_WARNING_DAYS) {
                        warnings.push(`Account ${account.name} token may be expired`);
                        recommendations.push(`Refresh token for account ${account.name}`);
                    }
                }
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                errors.push(
                    new ValidationError(
                        {
                            requestId: 'bulk-validation',
                            businessId: userId,
                            platform: 'system',
                            action: 'validate_account_health',
                            metadata: { accountId, error: errorMessage },
                        },
                        `Failed to validate account ${accountId}: ${errorMessage}`
                    )
                );
            }
        }

        return { errors, warnings, recommendations };
    };

    private findTimeConflicts = (
        items: Array<{ id: string; time: Date; platforms: string[] }>
    ): ScheduleConflict[] => {
        const conflicts: ScheduleConflict[] = [];
        const sortedItems = [...items].sort((a, b) => a.time.getTime() - b.time.getTime());

        for (let i = 0; i < sortedItems.length - 1; i++) {
            const current = sortedItems[i];
            const next = sortedItems[i + 1];
            const timeDiff = (next.time.getTime() - current.time.getTime()) / MS_PER_MINUTE;

            if (timeDiff < BusinessValidationService.BUSINESS_RULES.MIN_POST_INTERVAL_MINUTES) {
                conflicts.push({
                    type: 'time_overlap',
                    severity: timeDiff < CONFLICT_SEVERITY_THRESHOLD_MINUTES ? 'error' : 'warning',
                    message: `Posts too close together: ${Math.round(timeDiff)} minutes apart`,
                    conflictingItems: [
                        { id: current.id, time: current.time, platform: current.platforms[0], accountId: '' },
                        { id: next.id, time: next.time, platform: next.platforms[0], accountId: '' },
                    ],
                });
            }
        }

        return conflicts;
    };

    private checkExistingScheduleConflicts = async (
        userId: string,
        newItems: Array<{ id: string; accountIds: string[]; scheduledTime: Date }>
    ): Promise<ScheduleConflict[]> => {
        const conflicts: ScheduleConflict[] = [];

        for (const newItem of newItems) {
            for (const accountId of newItem.accountIds) {
                const existingGroups = await this.scheduleRepo.findByFilter({
                    userId,
                    accountId,
                    includeDeleted: false,
                });

                for (const group of existingGroups.groups) {
                    for (const scheduleTime of group.scheduleTimes) {
                        const minutesDiff =
                            Math.abs(scheduleTime.time.getTime() - newItem.scheduledTime.getTime()) / MS_PER_MINUTE;

                        if (minutesDiff < BusinessValidationService.BUSINESS_RULES.MIN_POST_INTERVAL_MINUTES) {
                            conflicts.push({
                                type: 'time_overlap',
                                severity: minutesDiff < CONFLICT_SEVERITY_THRESHOLD_MINUTES ? 'error' : 'warning',
                                message: `Conflicts with existing schedule group ${group.id.value}`,
                                conflictingItems: [
                                    { id: newItem.id, time: newItem.scheduledTime, platform: '', accountId },
                                    {
                                        id: group.id.value,
                                        time: scheduleTime.time,
                                        platform: group.platform,
                                        accountId,
                                    },
                                ],
                            });
                        }
                    }
                }

                const existingPosts = await this.postRepo.findByDateRange(
                    { value: userId },
                    new Date(Date.now() - MS_PER_DAY),
                    new Date(Date.now() + 30 * MS_PER_DAY),
                    [{ value: accountId }]
                );

                for (const post of existingPosts) {
                    if (!post.scheduledTime) continue;
                    const minutesDiff =
                        Math.abs(post.scheduledTime.value.getTime() - newItem.scheduledTime.getTime()) /
                        MS_PER_MINUTE;

                    if (minutesDiff < BusinessValidationService.BUSINESS_RULES.MIN_POST_INTERVAL_MINUTES) {
                        conflicts.push({
                            type: 'time_overlap',
                            severity: minutesDiff < CONFLICT_SEVERITY_THRESHOLD_MINUTES ? 'error' : 'warning',
                            message: `Conflicts with existing post ${post.id.value}`,
                            conflictingItems: [
                                { id: newItem.id, time: newItem.scheduledTime, platform: '', accountId },
                                {
                                    id: post.id.value,
                                    time: post.scheduledTime.value,
                                    platform: post.platform || '',
                                    accountId,
                                },
                            ],
                        });
                    }
                }
            }
        }

        return conflicts;
    };

    private validateDailyPostingLimits = async (
        userId: string,
        items: Array<{ accountIds: string[]; scheduledTime?: Date }>
    ): Promise<{ errors: ValidationError[]; warnings: string[] }> => {
        const errors: ValidationError[] = [];
        const warnings: string[] = [];

        const scheduledItems = items.filter((item) => item.scheduledTime);
        if (scheduledItems.length === 0) return { errors, warnings };

        const dateAccountMap = new Map<string, number>();

        for (const item of scheduledItems) {
            const date = item.scheduledTime!.toISOString().split('T')[0].replace(/-/g, '');

            for (const accountId of item.accountIds) {
                const key = `${date}-${accountId}`;
                dateAccountMap.set(key, (dateAccountMap.get(key) || 0) + 1);
            }
        }

        for (const [key, count] of Array.from(dateAccountMap.entries())) {
            const [date, accountId] = key.split('-');
            if (count > BusinessValidationService.BUSINESS_RULES.MAX_DAILY_POSTS) {
                errors.push(
                    new ValidationError(
                        {
                            requestId: 'bulk-validation',
                            businessId: userId,
                            platform: 'system',
                            action: 'validate_daily_limits',
                            metadata: {
                                date,
                                accountId,
                                count,
                                limit: BusinessValidationService.BUSINESS_RULES.MAX_DAILY_POSTS,
                            },
                        },
                        `Daily limit exceeded for account ${accountId} on ${date}: ${count}/${BusinessValidationService.BUSINESS_RULES.MAX_DAILY_POSTS} posts`
                    )
                );
            } else if (count > BusinessValidationService.BUSINESS_RULES.MAX_DAILY_POSTS * DAILY_LIMIT_WARNING_THRESHOLD) {
                warnings.push(
                    `Approaching daily limit for account ${accountId}: ${count}/${BusinessValidationService.BUSINESS_RULES.MAX_DAILY_POSTS} posts`
                );
            }
        }

        return { errors, warnings };
    };

    private validateBusinessHours = (
        items: Array<{ id: string; scheduledTime?: Date }>
    ): { warnings: string[]; recommendations: string[] } => {
        const warnings: string[] = [];
        const recommendations: string[] = [];

        for (const item of items) {
            if (!item.scheduledTime) continue;

            const hour = item.scheduledTime.getUTCHours();

            if (
                hour < BusinessValidationService.BUSINESS_RULES.BUSINESS_HOURS_START ||
                hour > BusinessValidationService.BUSINESS_RULES.BUSINESS_HOURS_END
            ) {
                warnings.push(`Post ${item.id} scheduled outside business hours (${hour}:00)`);
                recommendations.push(
                    `Consider scheduling between ${BusinessValidationService.BUSINESS_RULES.BUSINESS_HOURS_START}:00-${BusinessValidationService.BUSINESS_RULES.BUSINESS_HOURS_END}:00`
                );
            }
        }

        return { warnings, recommendations };
    };

    private validatePostingFrequency = (
        items: Array<{ id: string; scheduledTime?: Date }>
    ): { errors: ValidationError[]; warnings: string[]; recommendations: string[] } => {
        const errors: ValidationError[] = [];
        const warnings: string[] = [];
        const recommendations: string[] = [];

        const scheduledItems = items.filter((item) => item.scheduledTime);
        if (scheduledItems.length < 2) return { errors, warnings, recommendations };

        const sortedItems = [...scheduledItems].sort(
            (a, b) => a.scheduledTime!.getTime() - b.scheduledTime!.getTime()
        );

        for (let i = 1; i < sortedItems.length; i++) {
            const prev = sortedItems[i - 1];
            const current = sortedItems[i];
            const intervalMinutes =
                (current.scheduledTime!.getTime() - prev.scheduledTime!.getTime()) / MS_PER_MINUTE;

            if (intervalMinutes < BusinessValidationService.BUSINESS_RULES.MIN_POST_INTERVAL_MINUTES) {
                errors.push(
                    new ValidationError(
                        {
                            requestId: 'bulk-validation',
                            businessId: '',
                            platform: 'system',
                            action: 'validate_posting_frequency',
                            metadata: {
                                item1: prev.id,
                                item2: current.id,
                                intervalMinutes: Math.round(intervalMinutes),
                            },
                        },
                        `Posts too frequent: ${prev.id} and ${current.id} only ${Math.round(
                            intervalMinutes
                        )} minutes apart`
                    )
                );
                recommendations.push('Increase spacing between posts to avoid platform restrictions');
            }
        }

        return { errors, warnings, recommendations };
    };

    public validateMediaAssetTags = (
        userId: string,
        assetId: string,
        tagIds: string[]
    ): { errors: ValidationError[]; warnings: string[]; recommendations: string[] } => {
        const errors: ValidationError[] = [];
        const warnings: string[] = [];
        const recommendations: string[] = [];

        if (tagIds.length > BusinessValidationService.BUSINESS_RULES.MAX_TAGS_PER_MEDIA_ASSET) {
            errors.push(
                new ValidationError(
                    {
                        requestId: 'media-validation',
                        businessId: userId,
                        platform: 'media',
                        action: 'validate_asset_tags_limit',
                        metadata: {
                            assetId,
                            tagCount: tagIds.length,
                            maxTags: BusinessValidationService.BUSINESS_RULES.MAX_TAGS_PER_MEDIA_ASSET,
                        },
                    },
                    `Too many tags for media asset: ${tagIds.length}/${BusinessValidationService.BUSINESS_RULES.MAX_TAGS_PER_MEDIA_ASSET} tags allowed`
                )
            );
            recommendations.push(
                `Remove ${tagIds.length - BusinessValidationService.BUSINESS_RULES.MAX_TAGS_PER_MEDIA_ASSET
                } tags to meet the limit`
            );
        } else if (tagIds.length === BusinessValidationService.BUSINESS_RULES.MAX_TAGS_PER_MEDIA_ASSET) {
            warnings.push(
                `Media asset has reached maximum tags limit (${BusinessValidationService.BUSINESS_RULES.MAX_TAGS_PER_MEDIA_ASSET})`
            );
        }

        return { errors, warnings, recommendations };
    };
}

export {
    BusinessRuleViolation,
    BusinessValidationService,
    ScheduleConflict,
    ValidationResult,
};
