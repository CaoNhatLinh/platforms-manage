/**
 * DeleteAccountGroupUseCase
 *
 * Deletes the group and removes all account-group relationships.
 * Does NOT delete the accounts themselves.
 */

import { IAccountGroupRepository } from '../../../domain/ports/IAccountGroupRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { NotFoundError, ForbiddenError } from '../../../errors/AppError';

export interface DeleteAccountGroupRequest {
  userId: string;
  groupId: string;
}

export class DeleteAccountGroupUseCase {
  constructor(
    private readonly groupRepo: IAccountGroupRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: DeleteAccountGroupRequest) {
    const group = await this.groupRepo.findById({ value: request.groupId });

    if (!group) {
      throw new NotFoundError('Account group', request.groupId);
    }

    if (group.userId !== request.userId) {
      throw new ForbiddenError('Cannot delete another user\'s group');
    }

    await this.groupRepo.delete({ value: request.groupId });

    this.logger.info('Account group deleted', {
      requestId: 'use-case',
      businessId: request.userId,
      platform: 'system',
      action: 'delete-account-group',
      metadata: {
        groupId: request.groupId,
        name: group.name,
        accountCount: group.accountCount,
      },
    });

    return {
      success: true,
      message: `Group "${group.name}" deleted successfully`,
    };
  }
}
