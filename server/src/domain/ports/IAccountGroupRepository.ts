import { AccountGroup, AccountGroupId } from '../entities/AccountGroup';

interface AccountGroupFilter {
  userId: string;
  search?: string;
  accountId?: string;
}

interface AccountGroupPaginationOptions {
  page: number;
  limit: number;
}

interface PaginatedAccountGroups {
  groups: AccountGroup[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface IAccountGroupRepository {
  save(group: AccountGroup): Promise<void>;
  findById(id: AccountGroupId): Promise<AccountGroup | null>;
  update(group: AccountGroup): Promise<void>;
  delete(id: AccountGroupId): Promise<void>;
  addAccountAtomic(groupId: AccountGroupId, accountId: string): Promise<void>;
  removeAccountAtomic(groupId: AccountGroupId, accountId: string): Promise<void>;
  findByFilter(filter: AccountGroupFilter, options?: AccountGroupPaginationOptions): Promise<PaginatedAccountGroups>;
  findByUserId(userId: string): Promise<AccountGroup[]>;
  findByAccountId(userId: string, accountId: string): Promise<AccountGroup[]>;
  removeAccountFromAllGroups(userId: string, accountId: string): Promise<number>;
}

export {
  AccountGroupFilter,
  AccountGroupPaginationOptions,
  IAccountGroupRepository,
  PaginatedAccountGroups
};
