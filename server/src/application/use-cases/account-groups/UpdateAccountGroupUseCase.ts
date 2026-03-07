/**
 * UpdateAccountGroupUseCase
 *
 * Updates an existing account group's info.
 */

import { IAccountGroupRepository } from '../../../domain/ports/IAccountGroupRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { NotFoundError, ForbiddenError } from '../../../errors/AppError';

export interface UpdateAccountGroupRequest {
  userId: string;
  groupId: string;
  name?: string;
  description?: string | null;
  color?: string | null;
}

export class UpdateAccountGroupUseCase {
  constructor(
    private readonly groupRepo: IAccountGroupRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: UpdateAccountGroupRequest) {
    const group = await this.groupRepo.findById({ value: request.groupId });

    if (!group) {
      throw new NotFoundError('Account group', request.groupId);
    }

    if (group.userId !== request.userId) {
      throw new ForbiddenError('Cannot update another user\'s group');
    }

    const updated = group.updateInfo(
      request.name || group.name,
      request.description !== undefined ? request.description : group.description,
      request.color !== undefined ? request.color : group.color
    );

    await this.groupRepo.update(updated);

    this.logger.info('Account group updated', {
      requestId: 'use-case',
      businessId: request.userId,
      platform: 'system',
      action: 'update-account-group',
      metadata: { groupId: request.groupId },
    });

    return {
      success: true,
      data: {
        id: updated.id.value,
        name: updated.name,
        description: updated.description,
        color: updated.color,
        accountIds: updated.accountIds,
        accountCount: updated.accountCount,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
  }
}
