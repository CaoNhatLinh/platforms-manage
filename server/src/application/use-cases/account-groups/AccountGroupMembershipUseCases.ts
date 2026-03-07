/**
 * AccountGroupMembershipUseCases
 *
 * Add/Remove accounts from groups.
 * Only modifies the relationship — never deletes the account itself.
 */

import { IAccountGroupRepository } from '../../../domain/ports/IAccountGroupRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { NotFoundError, ForbiddenError } from '../../../errors/AppError';

// ═══════════════════════════════════════════════════════════════════
// ADD ACCOUNT TO GROUP
// ═══════════════════════════════════════════════════════════════════

export class AddAccountToAccountGroupUseCase {
  constructor(
    private readonly groupRepo: IAccountGroupRepository,
    private readonly accountRepo: ISocialAccountRepository,
    private readonly logger: ILogger
  ) {}

  async execute(userId: string, groupId: string, accountId: string) {
    const group = await this.groupRepo.findById({ value: groupId });
    if (!group) throw new NotFoundError('Account group', groupId);
    if (group.userId !== userId) throw new ForbiddenError('Cannot modify another user\'s group');

    // Verify account exists and belongs to user
    const account = await this.accountRepo.findById(accountId);
    if (!account) throw new NotFoundError('Account', accountId);
    if (account.userId !== userId) throw new ForbiddenError('Account does not belong to user');

    if (group.hasAccount(accountId)) {
      return {
        success: true,
        data: { message: 'Account already in group' },
      };
    }

    // Atomic Firestore operation — safe for concurrent calls
    await this.groupRepo.addAccountAtomic({ value: groupId }, accountId);

    // Re-read for accurate response
    const updated = await this.groupRepo.findById({ value: groupId });

    this.logger.info('Account added to group', {
      requestId: 'use-case',
      businessId: userId,
      platform: 'system',
      action: 'add-account-to-group',
      metadata: { groupId, accountId },
    });

    return {
      success: true,
      data: {
        groupId,
        accountIds: updated?.accountIds ?? [...group.accountIds, accountId],
        accountCount: updated?.accountCount ?? group.accountCount + 1,
      },
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
// REMOVE ACCOUNT FROM GROUP
// ═══════════════════════════════════════════════════════════════════

export class RemoveAccountFromAccountGroupUseCase {
  constructor(
    private readonly groupRepo: IAccountGroupRepository,
    private readonly logger: ILogger
  ) {}

  async execute(userId: string, groupId: string, accountId: string) {
    const group = await this.groupRepo.findById({ value: groupId });
    if (!group) throw new NotFoundError('Account group', groupId);
    if (group.userId !== userId) throw new ForbiddenError('Cannot modify another user\'s group');

    if (!group.hasAccount(accountId)) {
      return {
        success: true,
        data: { message: 'Account not in group' },
      };
    }

    // Atomic Firestore operation — safe for concurrent calls
    await this.groupRepo.removeAccountAtomic({ value: groupId }, accountId);

    // Re-read for accurate response
    const updated = await this.groupRepo.findById({ value: groupId });

    this.logger.info('Account removed from group', {
      requestId: 'use-case',
      businessId: userId,
      platform: 'system',
      action: 'remove-account-from-group',
      metadata: { groupId, accountId },
    });

    return {
      success: true,
      data: {
        groupId,
        accountIds: updated?.accountIds ?? group.accountIds.filter((id) => id !== accountId),
        accountCount: updated?.accountCount ?? group.accountCount - 1,
      },
    };
  }
}
