/**
 * CreateAccountGroupUseCase
 *
 * Creates a new account group for organizing social accounts.
 */

import { AccountGroup } from '../../../domain/entities/AccountGroup';
import { IAccountGroupRepository } from '../../../domain/ports/IAccountGroupRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { ValidationError } from '../../../errors/AppError';

export interface CreateAccountGroupRequest {
  userId: string;
  name: string;
  description?: string;
  color?: string;
  accountIds?: string[];
}

export class CreateAccountGroupUseCase {
  constructor(
    private readonly groupRepo: IAccountGroupRepository,
    private readonly accountRepo: ISocialAccountRepository,
    private readonly logger: ILogger
  ) {}

  async execute(request: CreateAccountGroupRequest) {
    if (request.accountIds && request.accountIds.length > 0) {
      const accounts = await this.accountRepo.findByUserId(request.userId);
      const validIds = new Set(accounts.filter((a) => a.id).map((a) => a.id as string));
      const invalidIds = request.accountIds.filter((id) => !validIds.has(id));

      if (invalidIds.length > 0) {
        throw new ValidationError(`Invalid account IDs: ${invalidIds.join(', ')}`);
      }
    }

    const group = AccountGroup.create({
      userId: request.userId,
      name: request.name,
      description: request.description,
      color: request.color,
      accountIds: request.accountIds || [],
    });

    await this.groupRepo.save(group);

    this.logger.info('Account group created', {
      requestId: 'use-case',
      businessId: request.userId,
      platform: 'system',
      action: 'create-account-group',
      metadata: { groupId: group.id.value, name: group.name, accountCount: group.accountCount },
    });

    return {
      success: true,
      data: {
        id: group.id.value,
        name: group.name,
        description: group.description,
        color: group.color,
        accountIds: group.accountIds,
        accountCount: group.accountCount,
        createdAt: group.createdAt.toISOString(),
        updatedAt: group.updatedAt.toISOString(),
      },
    };
  }
}
