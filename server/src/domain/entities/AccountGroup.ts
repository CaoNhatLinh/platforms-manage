import { ValidationError } from '../../errors/AppError';
import { IdGenerator } from '../services/IdGenerator';

const ACCOUNT_GROUP_CONSTRAINTS = {
  NAME_MIN_LENGTH: 1,
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 500,
  MAX_ACCOUNTS_PER_GROUP: 50,
} as const;

interface AccountGroupId {
  readonly value: string;
}

interface AccountGroupProps {
  id: AccountGroupId;
  userId: string;
  name: string;
  description: string | null;
  color: string | null;
  accountIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

type CreateAccountGroupProps = Pick<AccountGroupProps, 'userId' | 'name'> & Partial<Omit<AccountGroupProps, 'id' | 'userId' | 'name'>>;

const validateName = (name: string): string => {
  const trimmed = name.trim();
  if (!trimmed) throw new ValidationError('Group name is required');
  if (trimmed.length > ACCOUNT_GROUP_CONSTRAINTS.NAME_MAX_LENGTH) {
    throw new ValidationError(`Group name must be at most ${ACCOUNT_GROUP_CONSTRAINTS.NAME_MAX_LENGTH} characters`);
  }
  return trimmed;
};

const validateDescription = (description?: string | null): string | null => {
  if (!description) return null;
  const trimmed = description.trim();
  if (trimmed.length > ACCOUNT_GROUP_CONSTRAINTS.DESCRIPTION_MAX_LENGTH) {
    throw new ValidationError(`Description must be at most ${ACCOUNT_GROUP_CONSTRAINTS.DESCRIPTION_MAX_LENGTH} characters`);
  }
  return trimmed || null;
};

const validateAccountIds = (accountIds: string[]): string[] => {
  const unique = [...new Set(accountIds)];
  if (unique.length > ACCOUNT_GROUP_CONSTRAINTS.MAX_ACCOUNTS_PER_GROUP) {
    throw new ValidationError(`A group can have at most ${ACCOUNT_GROUP_CONSTRAINTS.MAX_ACCOUNTS_PER_GROUP} accounts`);
  }
  return unique;
};

const validateColor = (color?: string | null): string | null => {
  if (!color) return null;
  const trimmed = color.trim();
  if (trimmed && !/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    throw new ValidationError('Color must be a valid hex code (e.g. #3B82F6)');
  }
  return trimmed || null;
};

class AccountGroup {
  private constructor(private readonly props: AccountGroupProps) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get name() { return this.props.name; }
  get description() { return this.props.description; }
  get color() { return this.props.color; }
  get accountIds() { return this.props.accountIds; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }
  get accountCount() { return this.props.accountIds.length; }

  public static create = (props: CreateAccountGroupProps): AccountGroup => {
    const now = new Date();
    return new AccountGroup({
      id: { value: IdGenerator.generateAccountGroupId() },
      userId: props.userId,
      name: validateName(props.name),
      description: validateDescription(props.description),
      accountIds: validateAccountIds(props.accountIds || []),
      color: validateColor(props.color),
      createdAt: props.createdAt || now,
      updatedAt: props.updatedAt || now,
    });
  };

  public static fromPersistence = (id: string, props: Omit<AccountGroupProps, 'id'>): AccountGroup =>
    new AccountGroup({ id: { value: id }, ...props });

  private copyWith = (updates: Partial<AccountGroupProps>): AccountGroup =>
    new AccountGroup({ ...this.props, ...updates, updatedAt: new Date() });

  public updateInfo = (name: string, description?: string | null, color?: string | null): AccountGroup =>
    this.copyWith({
      name: validateName(name),
      description: description !== undefined ? validateDescription(description) : this.props.description,
      color: color !== undefined ? validateColor(color) : this.props.color,
    });

  public addAccount = (accountId: string): AccountGroup => {
    if (this.props.accountIds.includes(accountId)) return this;
    if (this.props.accountIds.length >= ACCOUNT_GROUP_CONSTRAINTS.MAX_ACCOUNTS_PER_GROUP) {
      throw new ValidationError(`A group can have at most ${ACCOUNT_GROUP_CONSTRAINTS.MAX_ACCOUNTS_PER_GROUP} accounts`);
    }
    return this.copyWith({ accountIds: [...this.props.accountIds, accountId] });
  };

  public removeAccount = (accountId: string): AccountGroup =>
    !this.props.accountIds.includes(accountId) ? this : this.copyWith({ accountIds: this.props.accountIds.filter(id => id !== accountId) });

  public setAccounts = (accountIds: string[]): AccountGroup =>
    this.copyWith({ accountIds: validateAccountIds(accountIds) });

  public hasAccount = (accountId: string): boolean => this.props.accountIds.includes(accountId);
}

export {
  ACCOUNT_GROUP_CONSTRAINTS,
  AccountGroup,
  AccountGroupId,
  AccountGroupProps,
};
