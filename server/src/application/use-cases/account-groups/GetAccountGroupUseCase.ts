/**
 * GetAccountGroupUseCase
 *
 * Get a single group by ID with details.
 */

import { IAccountGroupRepository } from '../../../domain/ports/IAccountGroupRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { NotFoundError, ForbiddenError } from '../../../errors/AppError';
import { getStableAvatarUrl } from '../../../helpers/avatar.helper';

export class GetAccountGroupUseCase {
  constructor(
    private readonly groupRepo: IAccountGroupRepository,
    private readonly accountRepo: ISocialAccountRepository
  ) {}

  async execute(userId: string, groupId: string) {
    const group = await this.groupRepo.findById({ value: groupId });

    if (!group) {
      throw new NotFoundError('Account group', groupId);
    }

    if (group.userId !== userId) {
      throw new ForbiddenError('Cannot access another user\'s group');
    }

    // Enrich with account details
    const allAccounts = await this.accountRepo.findByUserId(userId);
    const groupAccounts = allAccounts.filter(
      (a) => a.id && group.accountIds.includes(a.id)
    );

    return {
      success: true,
      data: {
        id: group.id.value,
        name: group.name,
        description: group.description,
        color: group.color,
        accountIds: group.accountIds,
        accountCount: group.accountCount,
        accounts: groupAccounts.map((a) => ({
          id: a.id!,
          name: a.name,
          provider: a.provider,
          avatar: getStableAvatarUrl(a.provider, a.providerId, a.avatar),
          providerId: a.providerId,
        })),
        createdAt: group.createdAt.toISOString(),
        updatedAt: group.updatedAt.toISOString(),
      },
    };
  }
}
