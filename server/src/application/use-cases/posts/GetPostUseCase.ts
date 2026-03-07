/**
 * GetPostUseCase - Application Layer
 *
 * Use Case: Lấy chi tiết một post từ platform
 * Tuân thủ SRP: Chỉ thực hiện một việc - get post details
 */

import { DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPlatformAdapter, PostDetailResult } from '../../../domain/ports/IPlatformAdapter';
import { Platform } from '../../../domain/value-objects/Platform';

export interface GetPostRequest {
  userId: string;
  platform: string;
  accessToken: string;
  postId: string;
  accountId: string;
}

export class GetPostUseCase {
  constructor(
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly logger: ILogger
  ) {}

  /**
   * Execute: Lấy post details từ platform
   */
  public async execute(request: GetPostRequest, requestId: string): Promise<PostDetailResult> {
    try {
      const platform = Platform.fromString(request.platform);
      const adapter = this.adapterFactory.getAdapter(platform);

      const result = await adapter.getPostDetails(
        request.postId,
        request.accessToken,
        request.userId,
        {
          id: request.accountId,
          providerId: request.accountId,
          name: '',
          accessToken: request.accessToken,
          provider: request.platform,
        }
      );

      this.logger.info('Post details retrieved', {
        requestId,
        businessId: request.userId,
        platform: request.platform,
        action: 'get_post_details',
        metadata: { postId: request.postId },
      });

      return result;
    } catch (error) {
      this.logger.error(
        'Failed to get post details',
        {
          requestId,
          businessId: request.userId,
          platform: request.platform,
          action: 'get_post_details',
          metadata: { postId: request.postId },
        },
        error as Error
      );

      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Không thể lấy thông tin bài viết',
        context: {
          platform: request.platform,
          action: 'get_post_details',
          requestId,
          businessId: request.userId,
        },
        isRecoverable: true,
      });
    }
  }
}
