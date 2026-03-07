
import Redis from 'ioredis';

import { AccountIssueNotifier } from '../../application/services/AccountIssueNotifier';
import { ApprovalCleanupService } from '../../application/services/ApprovalCleanupService';
import { ApprovalArchiverService } from '../../application/services/ApprovalArchiverService';
import { BulkMediaProcessor } from '../../application/services/bulk/BulkMediaProcessor';
import { BulkPersistenceService } from '../../application/services/bulk/BulkPersistenceService';
import { BulkProgressTracker } from '../../application/services/bulk/BulkProgressTracker';
import { BulkPublishExecutor } from '../../application/services/bulk/BulkPublishExecutor';
import { BulkValidationService } from '../../application/services/bulk/BulkValidationService';
import { BusinessValidationService } from '../../domain/services/BusinessValidationService';
import { ContentPublishingService } from '../../application/services/ContentPublishingService';
import { FirstCommentService } from '../../application/services/FirstCommentService';
import { InsightsFetchService } from '../../application/services/InsightsFetchService';
import { PlatformExecutionService } from '../../application/services/PlatformExecutionService';
import { db } from '../../config/firebase.config';
import { IPostRepository } from '../../domain/ports/IPostRepository';
import { FirebasePostRepository } from '../repositories/FirebasePostRepository';
import { CircuitBreakerRepository } from '../decorators/CircuitBreakerRepository';
import { FirebaseSocialAccountRepository } from '../repositories/FirebaseSocialAccountRepository';
import { FirebaseNotificationRepository } from '../repositories/FirebaseNotificationRepository';
import { FirebaseHashtagRepository } from '../repositories/FirebaseHashtagRepository';
import { CacheFactory, ICache } from '../cache';
import { ConsoleLogger } from '../adapters/logging/ConsoleLogger';
import { platformAdapterFactory } from '../factories/PlatformAdapterFactory';
import { GeminiAdapter } from '../adapters/ai/GeminiAdapter';
import { CloudinaryAdapter } from '../adapters/storage/CloudinaryAdapter';
import { MediaEditAdapter } from '../adapters/media/MediaEditAdapter';
import { CronScheduler } from '../adapters/scheduler/CronScheduler';
import { DeadlineScheduler } from '../adapters/scheduler/DeadlineScheduler';
import { ArchiveScheduler } from '../adapters/scheduler/ArchiveScheduler';
import { FirebaseTaskRepository } from '../repositories/FirebaseTaskRepository';
import { HybridTaskRepository } from '../repositories/HybridTaskRepository';
import { ITaskPort } from '../../domain/ports/ITaskPort';
import { ISocketPort } from '../../domain/ports/ISocketPort';
import { SocketIOAdapter } from '../adapters/platforms/SocketIOAdapter';
import { BullQueueAdapter } from '../adapters/queue/BullQueueAdapter';
import { FacebookAuthProvider } from '../adapters/auth/FacebookAuthProvider';
import { GoogleAuthProvider } from '../adapters/auth/GoogleAuthProvider';
import { TikTokAuthProvider } from '../adapters/auth/TikTokAuthProvider';
import { IAuthProviderPort } from '../../domain/ports/IAuthProviderPort';
import { PlatformProvider } from '../../types/platform.types';
import { GetCalendarEventsUseCase } from '../../application/use-cases/calendar/GetCalendarEventsUseCase';
import { AccountsUseCase } from '../../application/use-cases/accounts/AccountsUseCase';
import { InsightsUseCase } from '../../application/use-cases/insights/InsightsUseCase';
import { AIUseCase } from '../../application/use-cases/ai/AIUseCase';
import { AuthUseCase } from '../../application/use-cases/auth/AuthUseCase';
import { MediaUseCase } from '../../application/use-cases/media/MediaUseCase';
import { UserUseCase } from '../../application/use-cases/accounts/UserUseCase';
import { BulkCreateUseCase } from '../../application/use-cases/bulk/BulkCreateUseCase';
import { CreatePostUseCase } from '../../application/use-cases/posts/CreatePostUseCase';
import { GetPostsUseCase } from '../../application/use-cases/posts/GetPostsUseCase';
import { DeletePostUseCase } from '../../application/use-cases/posts/DeletePostUseCase';
import { UpdatePostUseCase } from '../../application/use-cases/posts/UpdatePostUseCase';
import { SyncStoriesUseCase } from '../../application/use-cases/posts/SyncStoriesUseCase';
import { PublishNowUseCase } from '../../application/use-cases/posts/PublishNowUseCase';
import { UpdatePostStatusUseCase } from '../../application/use-cases/posts/UpdatePostStatusUseCase';
import { DuplicatePostUseCase } from '../../application/use-cases/posts/DuplicatePostUseCase';
import { HashtagUseCase } from '../../application/use-cases/hashtags/HashtagUseCase';
import { GetPostUseCase } from '../../application/use-cases/posts/GetPostUseCase';
import { GetAccountProfileUseCase } from '../../application/use-cases/accounts/GetAccountProfileUseCase';
import { AccountHealthUseCase } from '../../application/use-cases/accounts/AccountHealthUseCase';
import { PublicationErrorHandler } from '../../application/services/PublicationErrorHandler';
import { CreateScheduleGroupUseCase } from '../../application/use-cases/schedule-groups/CreateScheduleGroupUseCase';
import { UpdateScheduleGroupUseCase } from '../../application/use-cases/schedule-groups/UpdateScheduleGroupUseCase';
import {
  AddAccountToGroupUseCase,
  RemoveAccountFromGroupUseCase,
} from '../../application/use-cases/schedule-groups/AccountManagementUseCases';
import { PauseResumeGroupUseCase } from '../../application/use-cases/schedule-groups/PauseResumeGroupUseCase';
import { RecalculateGroupStatusUseCase } from '../../application/use-cases/schedule-groups/RecalculateGroupStatusUseCase';
import { GetScheduleGroupUseCase } from '../../application/use-cases/schedule-groups/GetScheduleGroupUseCase';
import { DeleteScheduleGroupUseCase } from '../../application/use-cases/schedule-groups/DeleteScheduleGroupUseCase';
import { FirebaseScheduleGroupRepository } from '../repositories/FirebaseScheduleGroupRepository';
import { IScheduleGroupRepository } from '../../domain/ports/IScheduleGroupRepository';
import { IDistributedLock } from '../../domain/ports/IDistributedLock';
import { InMemoryLockAdapter } from '../adapters/locks/InMemoryLockAdapter';
import { RedisLockAdapter } from '../adapters/locks/RedisLockAdapter';
import { FirebaseAuthAdapter } from '../adapters/auth/FirebaseAuthAdapter';
import { calendarController } from '../../controllers/features/calendar/calendar.controller';
import { socialAccountsController } from '../../controllers/features/accounts/accounts.controller';
import { postsController } from '../../controllers/features/posts/posts.controller';
import { insightsController } from '../../controllers/features/insights/insights.controller';
import { aiController } from '../../controllers/features/ai/ai.controller';
import { authController } from '../../controllers/features/auth/auth.controller';
import { mediaController } from '../../controllers/features/media/media.controller';
import { userController } from '../../controllers/features/user/user.controller';
import { bulkCreateController } from '../../controllers/features/bulk/bulk.controller';
import { notificationsController } from '../../controllers/features/notifications/notifications.controller';
import { hashtagController } from '../../controllers/features/hashtags/hashtag.controller';
import { scheduleGroupsController } from '../../controllers/features/schedule-groups/scheduleGroups.controller';
import { MediaLibraryController } from '../../controllers/features/mediaLibrary/mediaLibrary.controller';
import { ListMediaAssetsUseCase } from '../../application/use-cases/mediaLibrary/ListMediaAssetsUseCase';
import { CreateMediaAssetUseCase } from '../../application/use-cases/mediaLibrary/CreateMediaAssetUseCase';
import { UpdateMediaAssetUseCase } from '../../application/use-cases/mediaLibrary/UpdateMediaAssetUseCase';
import { ArchiveMediaAssetUseCase } from '../../application/use-cases/mediaLibrary/ArchiveMediaAssetUseCase';
import { RestoreMediaAssetUseCase } from '../../application/use-cases/mediaLibrary/RestoreMediaAssetUseCase';
import { DeleteMediaAssetUseCase } from '../../application/use-cases/mediaLibrary/DeleteMediaAssetUseCase';
import { CreateFolderUseCase } from '../../application/use-cases/mediaLibrary/CreateFolderUseCase';
import { UpdateFolderUseCase } from '../../application/use-cases/mediaLibrary/UpdateFolderUseCase';
import { DeleteFolderUseCase } from '../../application/use-cases/mediaLibrary/DeleteFolderUseCase';
import { ListFoldersUseCase } from '../../application/use-cases/mediaLibrary/ListFoldersUseCase';
import { GetFolderTreeUseCase } from '../../application/use-cases/mediaLibrary/GetFolderTreeUseCase';
import { GetMediaTagsUseCase } from '../../application/use-cases/mediaLibrary/GetMediaTagsUseCase';
import { MoveAssetUseCase } from '../../application/use-cases/mediaLibrary/MoveAssetUseCase';
import { MoveFolderUseCase } from '../../application/use-cases/mediaLibrary/MoveFolderUseCase';
import { BatchMoveAssetsUseCase } from '../../application/use-cases/mediaLibrary/BatchMoveAssetsUseCase';
import { CreateTagUseCase } from '../../application/use-cases/mediaLibrary/CreateTagUseCase';
import { DeleteTagUseCase } from '../../application/use-cases/mediaLibrary/DeleteTagUseCase';
import { SearchTagsUseCase } from '../../application/use-cases/mediaLibrary/SearchTagsUseCase';
import { UpdateTagUseCase } from '../../application/use-cases/mediaLibrary/UpdateTagUseCase';
import { RecordUsageMediaAssetUseCase } from '../../application/use-cases/mediaLibrary/RecordUsageMediaAssetUseCase';
import { GetMediaAssetUseCase } from '../../application/use-cases/mediaLibrary/GetMediaAssetUseCase';
import { FirebaseMediaAssetRepository } from '../repositories/FirebaseMediaAssetRepository';
import { FirebaseMediaFolderRepository } from '../repositories/FirebaseMediaFolderRepository';
import { FirebaseMediaTagRepository } from '../repositories/FirebaseMediaTagRepository';
import { IMediaAssetRepository } from '../../domain/ports/IMediaAssetRepository';
import { IMediaFolderRepository } from '../../domain/ports/IMediaFolderRepository';
import { IMediaTagRepository } from '../../domain/ports/IMediaTagRepository';
import { FirebaseCaptionTemplateRepository } from '../repositories/FirebaseCaptionTemplateRepository';
import { ICaptionTemplateRepository } from '../../domain/ports/ICaptionTemplateRepository';
import {
  CreateCaptionTemplateUseCase,
  UpdateCaptionTemplateUseCase,
  DeleteCaptionTemplateUseCase,
  GetCaptionTemplateUseCase,
  ListCaptionTemplatesUseCase,
  ToggleFavoriteCaptionTemplateUseCase,
  DuplicateCaptionTemplateUseCase,
  RecordUsageCaptionTemplateUseCase,
  GetCaptionTemplateCategoriesUseCase,
  GetCaptionTemplateTagsUseCase,
  CreateCaptionTemplateCategoryUseCase,
  UpdateCaptionTemplateCategoryUseCase,
  DeleteCaptionTemplateCategoryUseCase,
  GetCaptionTemplateCategoriesWithDetailsUseCase,
} from '../../application/use-cases/templates';
import { CaptionTemplateController } from '../../controllers/features/templates/captionTemplate.controller';
import { FirebasePlaceholderPresetRepository } from '../repositories/FirebasePlaceholderPresetRepository';
import { IPlaceholderPresetRepository } from '../../domain/ports/IPlaceholderPresetRepository';
import {
  ListPlaceholderPresetsUseCase,
  UpdatePlaceholderPresetUseCase,
  CreatePlaceholderPresetUseCase,
  DeletePlaceholderPresetUseCase,
} from '../../application/use-cases/placeholder-presets';
import { PlaceholderPresetController } from '../../controllers/features/placeholder-presets/placeholderPreset.controller';
import { PlaceholderResolverService } from '../../application/services/PlaceholderResolverService';
import { FirebaseAccountGroupRepository } from '../repositories/FirebaseAccountGroupRepository';
import { IAccountGroupRepository } from '../../domain/ports/IAccountGroupRepository';
import {
  CreateAccountGroupUseCase,
  UpdateAccountGroupUseCase,
  DeleteAccountGroupUseCase,
  GetAccountGroupUseCase,
  ListAccountGroupsUseCase,
  AddAccountToAccountGroupUseCase,
  RemoveAccountFromAccountGroupUseCase,
} from '../../application/use-cases/account-groups';
import { AccountGroupController } from '../../controllers/features/account-groups/accountGroup.controller';
import { FirebaseApprovalCommentRepository } from '../repositories/FirebaseApprovalCommentRepository';
import { IApprovalCommentRepository } from '../../domain/ports/IApprovalCommentRepository';
import {
  SubmitForApprovalUseCase,
  ReviewPostUseCase,
  GetPendingPostsUseCase,
  ApprovalCommentUseCase,
  ResubmitRevisionUseCase,
  ApprovalEnhancedUseCase,
  ApprovalLifecycleUseCase,
} from '../../application/use-cases/approval';
import { ApprovalController } from '../../controllers/features/approval/approval.controller';
import { ApprovalEnhancedController } from '../../controllers/features/approval/ApprovalEnhancedController';
import {
  FirebaseReactionRepository,
  FirebaseVersionRepository,
  FirebaseDeadlineRepository,
  FirebaseQuickReplyTemplateRepository,
  FirebaseReadReceiptRepository,
} from '../repositories/FirebaseApprovalEnhancedRepository';
import { FirebaseApprovalMetricsRepository } from '../repositories/FirebaseApprovalMetricsRepository';
import {
  IReactionRepository,
  IVersionRepository,
  IDeadlineRepository,
  IQuickReplyTemplateRepository,
  IReadReceiptRepository,
  IApprovalMetricsRepository,
} from '../../domain/ports/IApprovalEnhancedRepository';
class Container {
  private static instance: Container;
  private initialized = false;
  public cache!: ICache;
  public logger!: ConsoleLogger;
  public geminiAdapter!: GeminiAdapter;
  public cloudinaryAdapter!: CloudinaryAdapter;
  public mediaEditAdapter!: MediaEditAdapter;
  public cronScheduler!: CronScheduler;
  public taskPort!: ITaskPort;
  public socketPort!: ISocketPort;
  public queuePort?: BullQueueAdapter;
  public platformExecutionService!: PlatformExecutionService;
  public contentPublishingService!: ContentPublishingService;
  public businessValidationService!: BusinessValidationService;
  public postRepository!: IPostRepository;
  public accountRepository!: FirebaseSocialAccountRepository;
  public notificationRepository!: FirebaseNotificationRepository;
  public hashtagRepository!: FirebaseHashtagRepository;
  public platformAdapterFactory = platformAdapterFactory;
  public getCalendarEventsUseCase!: GetCalendarEventsUseCase;
  public accountsUseCase!: AccountsUseCase;
  public insightsUseCase!: InsightsUseCase;
  public aiUseCase!: AIUseCase;
  public authUseCase!: AuthUseCase;
  public mediaUseCase!: MediaUseCase;
  public userUseCase!: UserUseCase;
  public bulkCreateUseCase!: BulkCreateUseCase;
  public createPostUseCase!: CreatePostUseCase;
  public getPostsUseCase!: GetPostsUseCase;
  public getPostUseCase!: GetPostUseCase;
  public deletePostUseCase!: DeletePostUseCase;
  public updatePostUseCase!: UpdatePostUseCase;
  public syncStoriesUseCase!: SyncStoriesUseCase;
  public publishNowUseCase!: PublishNowUseCase;
  public updatePostStatusUseCase!: UpdatePostStatusUseCase;
  public duplicatePostUseCase!: DuplicatePostUseCase;
  public hashtagUseCase!: HashtagUseCase;
  public getAccountProfileUseCase!: GetAccountProfileUseCase;
  public accountHealthUseCase!: AccountHealthUseCase;
  private accountIssueNotifier!: AccountIssueNotifier;
  private publicationErrorHandler!: PublicationErrorHandler;
  public scheduleGroupRepository!: IScheduleGroupRepository;
  public createScheduleGroupUseCase!: CreateScheduleGroupUseCase;
  public updateScheduleGroupUseCase!: UpdateScheduleGroupUseCase;
  public addAccountToGroupUseCase!: AddAccountToGroupUseCase;
  public removeAccountFromGroupUseCase!: RemoveAccountFromGroupUseCase;
  public pauseResumeGroupUseCase!: PauseResumeGroupUseCase;
  public recalculateGroupStatusUseCase!: RecalculateGroupStatusUseCase;
  public getScheduleGroupUseCase!: GetScheduleGroupUseCase;
  public deleteScheduleGroupUseCase!: DeleteScheduleGroupUseCase;
  public mediaAssetRepository!: IMediaAssetRepository;
  public mediaFolderRepository!: IMediaFolderRepository;
  public listMediaAssetsUseCase!: ListMediaAssetsUseCase;
  public createMediaAssetUseCase!: CreateMediaAssetUseCase;
  public updateMediaAssetUseCase!: UpdateMediaAssetUseCase;
  public archiveMediaAssetUseCase!: ArchiveMediaAssetUseCase;
  public restoreMediaAssetUseCase!: RestoreMediaAssetUseCase;
  public deleteMediaAssetUseCase!: DeleteMediaAssetUseCase;
  public createFolderUseCase!: CreateFolderUseCase;
  public updateFolderUseCase!: UpdateFolderUseCase;
  public deleteFolderUseCase!: DeleteFolderUseCase;
  public listFoldersUseCase!: ListFoldersUseCase;
  public getFolderTreeUseCase!: GetFolderTreeUseCase;
  public getMediaTagsUseCase!: GetMediaTagsUseCase;
  public moveAssetUseCase!: MoveAssetUseCase;
  public moveFolderUseCase!: MoveFolderUseCase;
  public batchMoveAssetsUseCase!: BatchMoveAssetsUseCase;
  public mediaTagRepository!: IMediaTagRepository;
  public createTagUseCase!: CreateTagUseCase;
  public deleteTagUseCase!: DeleteTagUseCase;
  public searchTagsUseCase!: SearchTagsUseCase;
  public updateTagUseCase!: UpdateTagUseCase;
  public captionTemplateRepository!: ICaptionTemplateRepository;
  public createCaptionTemplateUseCase!: CreateCaptionTemplateUseCase;
  public updateCaptionTemplateUseCase!: UpdateCaptionTemplateUseCase;
  public deleteCaptionTemplateUseCase!: DeleteCaptionTemplateUseCase;
  public getCaptionTemplateUseCase!: GetCaptionTemplateUseCase;
  public listCaptionTemplatesUseCase!: ListCaptionTemplatesUseCase;
  public toggleFavoriteCaptionTemplateUseCase!: ToggleFavoriteCaptionTemplateUseCase;
  public duplicateCaptionTemplateUseCase!: DuplicateCaptionTemplateUseCase;
  public recordUsageCaptionTemplateUseCase!: RecordUsageCaptionTemplateUseCase;
  public getCaptionTemplateCategoriesUseCase!: GetCaptionTemplateCategoriesUseCase;
  public getCaptionTemplateTagsUseCase!: GetCaptionTemplateTagsUseCase;
  public createCaptionTemplateCategoryUseCase!: CreateCaptionTemplateCategoryUseCase;
  public updateCaptionTemplateCategoryUseCase!: UpdateCaptionTemplateCategoryUseCase;
  public deleteCaptionTemplateCategoryUseCase!: DeleteCaptionTemplateCategoryUseCase;
  public getCaptionTemplateCategoriesWithDetailsUseCase!: GetCaptionTemplateCategoriesWithDetailsUseCase;
  public getMediaAssetUseCase!: GetMediaAssetUseCase;
  public recordUsageMediaAssetUseCase!: RecordUsageMediaAssetUseCase;
  public placeholderPresetRepository!: IPlaceholderPresetRepository;
  public listPlaceholderPresetsUseCase!: ListPlaceholderPresetsUseCase;
  public updatePlaceholderPresetUseCase!: UpdatePlaceholderPresetUseCase;
  public createPlaceholderPresetUseCase!: CreatePlaceholderPresetUseCase;
  public deletePlaceholderPresetUseCase!: DeletePlaceholderPresetUseCase;
  public placeholderResolverService!: PlaceholderResolverService;
  public accountGroupRepository!: IAccountGroupRepository;
  public createAccountGroupUseCase!: CreateAccountGroupUseCase;
  public updateAccountGroupUseCase!: UpdateAccountGroupUseCase;
  public deleteAccountGroupUseCase!: DeleteAccountGroupUseCase;
  public getAccountGroupUseCase!: GetAccountGroupUseCase;
  public listAccountGroupsUseCase!: ListAccountGroupsUseCase;
  public addAccountToAccountGroupUseCase!: AddAccountToAccountGroupUseCase;
  public removeAccountFromAccountGroupUseCase!: RemoveAccountFromAccountGroupUseCase;
  public mediaLibraryController!: MediaLibraryController;
  public placeholderPresetController!: PlaceholderPresetController;
  public captionTemplateController!: CaptionTemplateController;
  public accountGroupController!: AccountGroupController;
  public approvalCommentRepository!: IApprovalCommentRepository;
  public submitForApprovalUseCase!: SubmitForApprovalUseCase;
  public reviewPostUseCase!: ReviewPostUseCase;
  public getPendingPostsUseCase!: GetPendingPostsUseCase;
  public approvalCommentUseCase!: ApprovalCommentUseCase;
  public resubmitRevisionUseCase!: ResubmitRevisionUseCase;
  public approvalLifecycleUseCase!: ApprovalLifecycleUseCase;
  public approvalArchiverService!: ApprovalArchiverService;
  public approvalController!: ApprovalController;
  public reactionRepository!: IReactionRepository;
  public versionRepository!: IVersionRepository;
  public deadlineRepository!: IDeadlineRepository;
  public quickReplyTemplateRepository!: IQuickReplyTemplateRepository;
  public readReceiptRepository!: IReadReceiptRepository;
  public approvalMetricsRepository!: IApprovalMetricsRepository;
  public approvalEnhancedUseCase!: ApprovalEnhancedUseCase;
  public approvalEnhancedController!: ApprovalEnhancedController;
  public approvalCleanupService!: ApprovalCleanupService;
  public deadlineScheduler!: DeadlineScheduler;
  public archiveScheduler!: ArchiveScheduler;
  private distributedLock!: IDistributedLock;

  private constructor() { }

  public static getInstance(): Container {
    if (!Container.instance) {
      Container.instance = new Container();
    }
    return Container.instance;
  }
  public initialize(): void {
    if (this.initialized) {
      return;
    }
    this.cache = CacheFactory.create();
    this.logger = new ConsoleLogger();
    this.geminiAdapter = new GeminiAdapter(this.logger);
    this.cloudinaryAdapter = new CloudinaryAdapter(this.logger);
    this.mediaEditAdapter = new MediaEditAdapter(this.logger);
    this.socketPort = new SocketIOAdapter(this.logger);
    const firebaseTaskRepo = new FirebaseTaskRepository(db);
    this.taskPort = new HybridTaskRepository(db, this.cache, firebaseTaskRepo);
    if (process.env.REDIS_ENABLED === 'true') {
      this.queuePort = new BullQueueAdapter();
    }
    this.notificationRepository = new FirebaseNotificationRepository(db);
    this.hashtagRepository = new FirebaseHashtagRepository(db);
    const basePostRepo = new FirebasePostRepository(db);
    this.postRepository = new CircuitBreakerRepository(basePostRepo, this.logger);
    this.accountRepository = new FirebaseSocialAccountRepository(db);
    this.scheduleGroupRepository = new FirebaseScheduleGroupRepository(db);
    this.placeholderPresetRepository = new FirebasePlaceholderPresetRepository(db);
    this.placeholderResolverService = new PlaceholderResolverService(
      this.placeholderPresetRepository,
      this.logger
    );
    const authProviders = new Map<PlatformProvider, IAuthProviderPort>();
    authProviders.set('facebook_page', new FacebookAuthProvider(this.logger));
    authProviders.set('instagram_business', new FacebookAuthProvider(this.logger));
    authProviders.set('google_business', new GoogleAuthProvider(this.logger));
    authProviders.set('tiktok_business', new TikTokAuthProvider(this.logger));

    this.accountsUseCase = new AccountsUseCase(
      this.accountRepository,
      authProviders,
      this.cache,
      this.logger
    );
    this.platformExecutionService = new PlatformExecutionService(
      this.accountRepository,
      this.accountsUseCase,
      this.logger
    );

    this.contentPublishingService = new ContentPublishingService(
      this.platformAdapterFactory,
      this.logger
    );

    this.businessValidationService = new BusinessValidationService(
      this.scheduleGroupRepository,
      this.postRepository,
      this.accountRepository
    );

    this.getCalendarEventsUseCase = new GetCalendarEventsUseCase(
      this.postRepository,
      this.accountRepository,
      this.platformAdapterFactory,
      this.accountsUseCase
    );
    this.createPostUseCase = new CreatePostUseCase(
      this.platformAdapterFactory,
      this.accountRepository,
      this.postRepository,
      this.scheduleGroupRepository,
      this.contentPublishingService,
      this.logger
    );

    this.getPostsUseCase = new GetPostsUseCase(
      this.postRepository,
      this.accountRepository,
      this.platformAdapterFactory,
      this.accountsUseCase,
      this.logger
    );

    this.deletePostUseCase = new DeletePostUseCase(
      this.platformAdapterFactory,
      this.postRepository,
      this.accountRepository,
      this.scheduleGroupRepository,
      this.logger
    );
    this.updatePostUseCase = new UpdatePostUseCase(
      this.platformAdapterFactory,
      this.postRepository,
      this.accountRepository,
      this.logger
    );
    this.syncStoriesUseCase = new SyncStoriesUseCase(
      this.platformAdapterFactory,
      this.postRepository,
      this.accountRepository,
      this.logger
    );
    this.publishNowUseCase = new PublishNowUseCase(
      this.platformAdapterFactory,
      this.postRepository,
      this.accountRepository,
      this.contentPublishingService,
      this.logger,
      this.placeholderResolverService
    );
    this.updatePostStatusUseCase = new UpdatePostStatusUseCase(this.postRepository, this.logger);
    this.duplicatePostUseCase = new DuplicatePostUseCase(
      this.postRepository,
      this.accountRepository,
      this.platformAdapterFactory
    );
    this.mediaUseCase = new MediaUseCase(
      this.cloudinaryAdapter,
      this.mediaEditAdapter,
      this.logger
    );
    const insightsFetchService = new InsightsFetchService(
      this.accountRepository,
      this.platformAdapterFactory,
      this.platformExecutionService,
      this.cache,
      this.logger
    );
    this.insightsUseCase = new InsightsUseCase(
      insightsFetchService,
      this.accountRepository,
      this.platformAdapterFactory,
      this.cache,
      this.logger
    );
    this.aiUseCase = new AIUseCase(
      this.geminiAdapter,
      this.accountRepository,
      this.postRepository,
      this.cache,
      this.logger
    );
    const firebaseAuthAdapter = new FirebaseAuthAdapter();
    this.authUseCase = new AuthUseCase(firebaseAuthAdapter, this.logger);
    this.userUseCase = new UserUseCase(this.accountRepository, this.postRepository, this.logger);

    this.hashtagUseCase = new HashtagUseCase(this.hashtagRepository, this.logger);
    const notificationRepoAdapter = {
      create: async (notification: {
        userId: string;
        type: string;
        message: string;
        severity: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
        postId?: string;
        platform?: string;
        accountName?: string;
      }) => {
        return this.notificationRepository.create({
          userId: notification.userId,
          type: notification.type as any,
          message: notification.message,
          severity: notification.severity.toLowerCase() as any,
          postId: notification.postId,
          platform: notification.platform,
          accountName: notification.accountName,
        } as any);
      },
    };

    this.accountIssueNotifier = new AccountIssueNotifier(
      notificationRepoAdapter as any,
      this.logger
    );

    this.publicationErrorHandler = new PublicationErrorHandler(
      this.logger,
      notificationRepoAdapter as any
    );
    this.getPostUseCase = new GetPostUseCase(this.platformAdapterFactory, this.logger);
    this.getAccountProfileUseCase = new GetAccountProfileUseCase(
      this.accountRepository,
      this.platformAdapterFactory,
      this.logger
    );
    this.accountHealthUseCase = new AccountHealthUseCase(
      this.accountRepository,
      this.platformAdapterFactory,
      this.logger,
      this.accountIssueNotifier
    );

    this.createScheduleGroupUseCase = new CreateScheduleGroupUseCase(
      this.scheduleGroupRepository,
      this.postRepository,
      this.accountRepository,
      this.logger
    );

    this.updateScheduleGroupUseCase = new UpdateScheduleGroupUseCase(
      this.scheduleGroupRepository,
      this.postRepository,
      this.logger
    );

    this.addAccountToGroupUseCase = new AddAccountToGroupUseCase(
      this.scheduleGroupRepository,
      this.postRepository,
      this.accountRepository,
      this.logger
    );

    this.removeAccountFromGroupUseCase = new RemoveAccountFromGroupUseCase(
      this.scheduleGroupRepository,
      this.postRepository,
      this.logger
    );

    this.pauseResumeGroupUseCase = new PauseResumeGroupUseCase(
      this.scheduleGroupRepository,
      this.postRepository,
      this.logger
    );

    this.recalculateGroupStatusUseCase = new RecalculateGroupStatusUseCase(
      this.scheduleGroupRepository,
      this.postRepository,
      this.logger
    );

    this.getScheduleGroupUseCase = new GetScheduleGroupUseCase(
      this.scheduleGroupRepository,
      this.postRepository
    );
    this.mediaAssetRepository = new FirebaseMediaAssetRepository(db);
    this.mediaFolderRepository = new FirebaseMediaFolderRepository(db);
    this.mediaTagRepository = new FirebaseMediaTagRepository(db);

    this.listMediaAssetsUseCase = new ListMediaAssetsUseCase(
      this.mediaAssetRepository,
      this.mediaTagRepository,
      this.logger
    );

    this.createMediaAssetUseCase = new CreateMediaAssetUseCase(
      this.mediaAssetRepository,
      this.mediaFolderRepository,
      this.mediaTagRepository,
      this.cloudinaryAdapter,
      this.logger,
      this.businessValidationService
    );

    this.updateMediaAssetUseCase = new UpdateMediaAssetUseCase(
      this.mediaAssetRepository,
      this.mediaTagRepository,
      this.logger,
      this.businessValidationService
    );

    this.archiveMediaAssetUseCase = new ArchiveMediaAssetUseCase(
      this.mediaAssetRepository,
      this.logger
    );

    this.restoreMediaAssetUseCase = new RestoreMediaAssetUseCase(
      this.mediaAssetRepository,
      this.mediaFolderRepository,
      this.logger
    );

    this.deleteMediaAssetUseCase = new DeleteMediaAssetUseCase(
      this.mediaAssetRepository,
      this.mediaFolderRepository,
      this.cloudinaryAdapter,
      this.logger
    );

    this.createFolderUseCase = new CreateFolderUseCase(this.mediaFolderRepository, this.logger);

    this.updateFolderUseCase = new UpdateFolderUseCase(this.mediaFolderRepository, this.logger);

    this.deleteFolderUseCase = new DeleteFolderUseCase(
      this.mediaFolderRepository,
      this.mediaAssetRepository,
      this.logger
    );

    this.listFoldersUseCase = new ListFoldersUseCase(this.mediaFolderRepository, this.logger);

    this.getFolderTreeUseCase = new GetFolderTreeUseCase(this.mediaFolderRepository, this.logger);

    this.getMediaTagsUseCase = new GetMediaTagsUseCase(this.mediaTagRepository, this.logger);

    this.moveAssetUseCase = new MoveAssetUseCase(
      this.mediaAssetRepository,
      this.mediaFolderRepository,
      this.logger
    );

    this.moveFolderUseCase = new MoveFolderUseCase(this.mediaFolderRepository, this.logger);

    this.batchMoveAssetsUseCase = new BatchMoveAssetsUseCase(
      this.mediaAssetRepository,
      this.mediaFolderRepository,
      this.logger
    );

    this.createTagUseCase = new CreateTagUseCase(this.mediaTagRepository, this.logger);

    this.deleteTagUseCase = new DeleteTagUseCase(
      this.mediaTagRepository,
      this.mediaAssetRepository,
      this.logger
    );

    this.searchTagsUseCase = new SearchTagsUseCase(this.mediaTagRepository);

    this.updateTagUseCase = new UpdateTagUseCase(this.mediaTagRepository, this.logger);

    this.getMediaAssetUseCase = new GetMediaAssetUseCase(
      this.mediaAssetRepository,
      this.mediaTagRepository,
      this.logger
    );

    this.recordUsageMediaAssetUseCase = new RecordUsageMediaAssetUseCase(this.mediaAssetRepository, this.logger);
    this.updatePostUseCase = new UpdatePostUseCase(
      this.platformAdapterFactory,
      this.postRepository,
      this.accountRepository,
      this.logger,
      this.mediaUseCase,
      this.recalculateGroupStatusUseCase // NOW available for injection
    );
    const distributedLock: IDistributedLock = this.initializeDistributedLock();
    this.distributedLock = distributedLock;

    const firstCommentService = new FirstCommentService(
      this.postRepository,
      this.platformAdapterFactory,
      this.logger
    );

    this.cronScheduler = new CronScheduler(
      this.postRepository,
      this.accountRepository,
      this.contentPublishingService,
      firstCommentService, // NEW: Idempotent first comment posting
      this.mediaUseCase,
      this.logger,
      this.notificationRepository,
      this.platformAdapterFactory,
      this.recalculateGroupStatusUseCase, // NEW: for group status update after publish
      distributedLock, // NEW: for multi-instance race condition prevention
      this.socketPort,
      this.placeholderResolverService // Resolve placeholders at publish time
    );
    this.cronScheduler.start(); // Auto-start on init
    const businessValidationService = new BusinessValidationService(
      this.scheduleGroupRepository,
      this.postRepository,
      this.accountRepository
    );

    const bulkValidationService = new BulkValidationService(
      this.accountRepository,
      this.logger,
      businessValidationService // Inject business validator
    );

    const bulkMediaProcessor = new BulkMediaProcessor(
      this.mediaUseCase, // MediaUseCase must be initialized first
      this.cloudinaryAdapter,
      this.cache,
      this.logger
    );

    const bulkPublishExecutor = new BulkPublishExecutor(
      this.contentPublishingService,
      this.platformExecutionService,
      bulkMediaProcessor,
      this.logger,
      this.platformAdapterFactory,
      this.publicationErrorHandler, // NEW: Centralized error handling for user-friendly messages
      firstCommentService, // NEW: Idempotent first comment posting
      this.placeholderResolverService // Resolve placeholders at publish time
    );

    const bulkProgressTracker = new BulkProgressTracker(
      this.taskPort, // TaskPort must be initialized first
      this.logger,
      this.socketPort
    );

    const bulkPersistenceService = new BulkPersistenceService(
      this.postRepository,
      this.scheduleGroupRepository,
      bulkMediaProcessor,
      this.logger
    );
    this.bulkCreateUseCase = new BulkCreateUseCase(
      bulkValidationService,
      bulkMediaProcessor,
      bulkPublishExecutor,
      bulkProgressTracker,
      bulkPersistenceService, // Injected Service
      this.platformAdapterFactory,
      this.accountRepository,
      this.logger,
      this.cache,
      this.platformExecutionService,
      this.scheduleGroupRepository, // NEW: For creating ScheduleGroup entity
      this.taskPort,
      this.queuePort
    );
    calendarController.setUseCases({
      getCalendarEvents: this.getCalendarEventsUseCase,
    });
    socialAccountsController.setUseCase(this.accountsUseCase);
    postsController.setUseCases(
      this.createPostUseCase,
      this.getPostsUseCase,
      this.deletePostUseCase,
      this.updatePostUseCase,
      this.mediaUseCase,
      this.syncStoriesUseCase,
      this.publishNowUseCase,
      this.updatePostStatusUseCase,
      this.duplicatePostUseCase,
      this.postRepository // For domain-based approval updates
    );
    insightsController.setUseCase(this.insightsUseCase);
    aiController.setUseCase(this.aiUseCase);
    authController.setUseCase(this.authUseCase);
    mediaController.setUseCase(this.mediaUseCase);
    userController.setUseCase(this.userUseCase);
    bulkCreateController.setUseCase(this.bulkCreateUseCase);
    notificationsController.setRepository(this.notificationRepository);
    hashtagController.setUseCase(this.hashtagUseCase);
    this.deleteScheduleGroupUseCase = new DeleteScheduleGroupUseCase(
      this.scheduleGroupRepository,
      this.postRepository,
      this.logger
    );

    scheduleGroupsController.setUseCases({
      createScheduleGroup: this.createScheduleGroupUseCase,
      updateScheduleGroup: this.updateScheduleGroupUseCase,
      addAccountToGroup: this.addAccountToGroupUseCase,
      removeAccountFromGroup: this.removeAccountFromGroupUseCase,
      pauseResumeGroup: this.pauseResumeGroupUseCase,
      recalculateGroupStatus: this.recalculateGroupStatusUseCase,
      getScheduleGroup: this.getScheduleGroupUseCase,
      deleteScheduleGroup: this.deleteScheduleGroupUseCase,
    });
    this.mediaLibraryController = new MediaLibraryController(
      this.listMediaAssetsUseCase,
      this.getMediaAssetUseCase,
      this.createMediaAssetUseCase,
      this.updateMediaAssetUseCase,
      this.archiveMediaAssetUseCase,
      this.restoreMediaAssetUseCase,
      this.deleteMediaAssetUseCase,
      this.createFolderUseCase,
      this.updateFolderUseCase,
      this.deleteFolderUseCase,
      this.listFoldersUseCase,
      this.moveAssetUseCase,
      this.moveFolderUseCase,
      this.batchMoveAssetsUseCase,
      this.getFolderTreeUseCase,
      this.getMediaTagsUseCase,
      this.createTagUseCase,
      this.deleteTagUseCase,
      this.searchTagsUseCase,
      this.updateTagUseCase,
      this.recordUsageMediaAssetUseCase
    );
    this.captionTemplateRepository = new FirebaseCaptionTemplateRepository(db);
    this.createCaptionTemplateUseCase = new CreateCaptionTemplateUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.updateCaptionTemplateUseCase = new UpdateCaptionTemplateUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.deleteCaptionTemplateUseCase = new DeleteCaptionTemplateUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.getCaptionTemplateUseCase = new GetCaptionTemplateUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.listCaptionTemplatesUseCase = new ListCaptionTemplatesUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.toggleFavoriteCaptionTemplateUseCase = new ToggleFavoriteCaptionTemplateUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.duplicateCaptionTemplateUseCase = new DuplicateCaptionTemplateUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.recordUsageCaptionTemplateUseCase = new RecordUsageCaptionTemplateUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.getCaptionTemplateCategoriesUseCase = new GetCaptionTemplateCategoriesUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.getCaptionTemplateTagsUseCase = new GetCaptionTemplateTagsUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.createCaptionTemplateCategoryUseCase = new CreateCaptionTemplateCategoryUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.updateCaptionTemplateCategoryUseCase = new UpdateCaptionTemplateCategoryUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.deleteCaptionTemplateCategoryUseCase = new DeleteCaptionTemplateCategoryUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.getCaptionTemplateCategoriesWithDetailsUseCase = new GetCaptionTemplateCategoriesWithDetailsUseCase(
      this.captionTemplateRepository,
      this.logger
    );
    this.captionTemplateController = new CaptionTemplateController(
      this.createCaptionTemplateUseCase,
      this.updateCaptionTemplateUseCase,
      this.deleteCaptionTemplateUseCase,
      this.getCaptionTemplateUseCase,
      this.listCaptionTemplatesUseCase,
      this.toggleFavoriteCaptionTemplateUseCase,
      this.duplicateCaptionTemplateUseCase,
      this.recordUsageCaptionTemplateUseCase,
      this.getCaptionTemplateCategoriesUseCase,
      this.getCaptionTemplateTagsUseCase,
      this.createCaptionTemplateCategoryUseCase,
      this.updateCaptionTemplateCategoryUseCase,
      this.deleteCaptionTemplateCategoryUseCase,
      this.getCaptionTemplateCategoriesWithDetailsUseCase
    );

    this.listPlaceholderPresetsUseCase = new ListPlaceholderPresetsUseCase(
      this.placeholderPresetRepository
    );
    this.updatePlaceholderPresetUseCase = new UpdatePlaceholderPresetUseCase(
      this.placeholderPresetRepository
    );
    this.createPlaceholderPresetUseCase = new CreatePlaceholderPresetUseCase(
      this.placeholderPresetRepository
    );
    this.deletePlaceholderPresetUseCase = new DeletePlaceholderPresetUseCase(
      this.placeholderPresetRepository
    );
    this.placeholderPresetController = new PlaceholderPresetController(
      this.listPlaceholderPresetsUseCase,
      this.updatePlaceholderPresetUseCase,
      this.createPlaceholderPresetUseCase,
      this.deletePlaceholderPresetUseCase
    );
    this.accountGroupRepository = new FirebaseAccountGroupRepository(db);

    this.createAccountGroupUseCase = new CreateAccountGroupUseCase(
      this.accountGroupRepository,
      this.accountRepository,
      this.logger
    );
    this.updateAccountGroupUseCase = new UpdateAccountGroupUseCase(
      this.accountGroupRepository,
      this.logger
    );
    this.deleteAccountGroupUseCase = new DeleteAccountGroupUseCase(
      this.accountGroupRepository,
      this.logger
    );
    this.getAccountGroupUseCase = new GetAccountGroupUseCase(
      this.accountGroupRepository,
      this.accountRepository
    );
    this.listAccountGroupsUseCase = new ListAccountGroupsUseCase(
      this.accountGroupRepository,
      this.accountRepository
    );
    this.addAccountToAccountGroupUseCase = new AddAccountToAccountGroupUseCase(
      this.accountGroupRepository,
      this.accountRepository,
      this.logger
    );
    this.removeAccountFromAccountGroupUseCase = new RemoveAccountFromAccountGroupUseCase(
      this.accountGroupRepository,
      this.logger
    );

    this.accountGroupController = new AccountGroupController(
      this.createAccountGroupUseCase,
      this.updateAccountGroupUseCase,
      this.deleteAccountGroupUseCase,
      this.getAccountGroupUseCase,
      this.listAccountGroupsUseCase,
      this.addAccountToAccountGroupUseCase,
      this.removeAccountFromAccountGroupUseCase
    );
    this.approvalCommentRepository = new FirebaseApprovalCommentRepository(db);
    this.deadlineRepository = new FirebaseDeadlineRepository(db);

    this.submitForApprovalUseCase = new SubmitForApprovalUseCase(
      this.postRepository,
      this.approvalCommentRepository,
      this.logger,
      this.socketPort
    );

    this.resubmitRevisionUseCase = new ResubmitRevisionUseCase(
      this.postRepository,
      this.approvalCommentRepository,
      this.logger,
      this.socketPort,
      this.approvalEnhancedUseCase
    );

    this.approvalArchiverService = new ApprovalArchiverService(
      this.postRepository,
      this.logger
    );

    this.approvalLifecycleUseCase = new ApprovalLifecycleUseCase(
      this.postRepository,
      this.approvalCommentRepository,
      this.logger,
      this.socketPort
    );

    this.reviewPostUseCase = new ReviewPostUseCase(
      this.postRepository,
      this.approvalCommentRepository,
      this.logger,
      this.socketPort,
      this.deadlineRepository,
      this.approvalLifecycleUseCase
    );

    this.getPendingPostsUseCase = new GetPendingPostsUseCase(
      this.postRepository,
      this.approvalCommentRepository,
      this.accountRepository,
      this.logger
    );

    this.approvalCommentUseCase = new ApprovalCommentUseCase(
      this.postRepository,
      this.approvalCommentRepository,
      this.logger,
      this.socketPort,
      this.notificationRepository,
      this.cloudinaryAdapter
    );

    this.resubmitRevisionUseCase = new ResubmitRevisionUseCase(
      this.postRepository,
      this.approvalCommentRepository,
      this.logger,
      this.socketPort
    );

    this.approvalController = new ApprovalController(
      this.submitForApprovalUseCase,
      this.reviewPostUseCase,
      this.getPendingPostsUseCase,
      this.approvalCommentUseCase,
      this.resubmitRevisionUseCase
    );
    this.reactionRepository = new FirebaseReactionRepository(db);
    this.versionRepository = new FirebaseVersionRepository(db);
    this.quickReplyTemplateRepository = new FirebaseQuickReplyTemplateRepository(db);
    this.readReceiptRepository = new FirebaseReadReceiptRepository(db);
    this.approvalMetricsRepository = new FirebaseApprovalMetricsRepository(db);

    this.approvalEnhancedUseCase = new ApprovalEnhancedUseCase(
      this.reactionRepository,
      this.quickReplyTemplateRepository,
      this.readReceiptRepository,
      this.deadlineRepository,
      this.versionRepository,
      this.approvalMetricsRepository,
      this.logger,
      this.socketPort,
      this.notificationRepository,
      this.postRepository,
      this.approvalLifecycleUseCase
    );
    (this.resubmitRevisionUseCase as any).approvalEnhancedUseCase = this.approvalEnhancedUseCase;
    this.approvalCleanupService = new ApprovalCleanupService(
      this.approvalCommentRepository,
      this.reactionRepository,
      this.versionRepository,
      this.readReceiptRepository,
      this.deadlineRepository,
      this.logger
    );
    this.deletePostUseCase.setApprovalCleanupService(this.approvalCleanupService);

    this.approvalEnhancedController = new ApprovalEnhancedController(
      this.approvalEnhancedUseCase,
      this.reviewPostUseCase
    );
    this.deadlineScheduler = new DeadlineScheduler(
      this.approvalEnhancedUseCase,
      this.logger,
      this.distributedLock
    );
    this.deadlineScheduler.start();

    this.archiveScheduler = new ArchiveScheduler(
      this.approvalArchiverService,
      this.logger,
      this.distributedLock
    );
    this.archiveScheduler.start();

    this.initialized = true;
  }
  private initializeDistributedLock(): IDistributedLock {
    const redisEnabled = process.env.REDIS_ENABLED === 'true';
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

    if (redisEnabled) {
      try {
        this.logger.info('?? Initializing Redis Distributed Lock', {
          requestId: 'container-init',
          businessId: 'system',
          platform: 'redis',
          action: 'init-lock',
        });

        const redis = new Redis(redisUrl, {
          password: process.env.REDIS_PASSWORD || undefined,
          retryStrategy: (times) => {
            return Math.min(times * 50, 2000);
          },
          maxRetriesPerRequest: 3,
          enableReadyCheck: true,
          lazyConnect: false,
        });
        redis.on('error', (err) => {
          this.logger.error(
            'Redis connection error - falling back to InMemory lock',
            {
              requestId: 'container-init',
              businessId: 'system',
              platform: 'redis',
              action: 'connection-error',
            },
            err
          );
        });

        redis.on('ready', () => {
          this.logger.info('? Redis Distributed Lock ready', {
            requestId: 'container-init',
            businessId: 'system',
            platform: 'redis',
            action: 'ready',
          });
        });

        return new RedisLockAdapter(redis, this.logger);
      } catch (error) {
        this.logger.error(
          'Failed to initialize Redis lock - falling back to InMemory',
          {
            requestId: 'container-init',
            businessId: 'system',
            platform: 'redis',
            action: 'init-error',
          },
          error as Error
        );

        return new InMemoryLockAdapter(this.logger);
      }
    } else {
      this.logger.warn(
        '?? Using InMemory lock (single-instance only) - Set REDIS_ENABLED=true for production',
        {
          requestId: 'container-init',
          businessId: 'system',
          platform: 'memory',
          action: 'init-lock',
        }
      );

      return new InMemoryLockAdapter(this.logger);
    }
  }
}
export function initializeDependencies(): void {
  const container = Container.getInstance();
  container.initialize();
}

export const container = Container.getInstance();
