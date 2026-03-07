/**
 * ListAccountGroupsUseCase
 *
 * List groups with filter, search, pagination.
 */

import { IAccountGroupRepository } from '../../../domain/ports/IAccountGroupRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { getStableAvatarUrl } from '../../../helpers/avatar.helper';

export interface ListAccountGroupsRequest {
  userId: string;
  search?: string;
  accountId?: string;
  page?: number;
  limit?: number;
}

export class ListAccountGroupsUseCase {
  constructor(
    private readonly groupRepo: IAccountGroupRepository,
    private readonly accountRepo: ISocialAccountRepository
  ) {}

  async execute(request: ListAccountGroupsRequest) {
    const page = request.page || 1;
    const limit = request.limit || 20;

    const result = await this.groupRepo.findByFilter(
      {
        userId: request.userId,
        search: request.search,
        accountId: request.accountId,
      },
      { page, limit }
    );

    // Enrich groups with account previews
    const allAccounts = await this.accountRepo.findByUserId(request.userId);
    const accountMap = new Map(
      allAccounts.filter((a) => a.id).map((a) => [a.id as string, a])
    );

    const enrichedGroups = result.groups.map((group) => {
      const accounts = group.accountIds
        .map((id) => accountMap.get(id))
        .filter((a): a is NonNullable<typeof a> => a != null)
        .map((a) => ({
          id: a.id!,
          name: a.name,
          provider: a.provider,
          avatar: getStableAvatarUrl(a.provider, a.providerId, a.avatar),
        }));

      return {
        id: group.id.value,
        name: group.name,
        description: group.description,
        color: group.color,
        accountIds: group.accountIds,
        accountCount: group.accountCount,
        accounts,
        createdAt: group.createdAt.toISOString(),
        updatedAt: group.updatedAt.toISOString(),
      };
    });

    return {
      success: true,
      data: enrichedGroups,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    };
  }
}
