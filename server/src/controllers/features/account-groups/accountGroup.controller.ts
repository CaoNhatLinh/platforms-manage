
import { Response, Router } from 'express';

import {
  CreateAccountGroupUseCase,
  UpdateAccountGroupUseCase,
  DeleteAccountGroupUseCase,
  GetAccountGroupUseCase,
  ListAccountGroupsUseCase,
  AddAccountToAccountGroupUseCase,
  RemoveAccountFromAccountGroupUseCase,
} from '../../../application/use-cases/account-groups';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

export class AccountGroupController extends BaseController {
  private readonly router: Router;

  constructor(
    private readonly createUseCase: CreateAccountGroupUseCase,
    private readonly updateUseCase: UpdateAccountGroupUseCase,
    private readonly deleteUseCase: DeleteAccountGroupUseCase,
    private readonly getUseCase: GetAccountGroupUseCase,
    private readonly listUseCase: ListAccountGroupsUseCase,
    private readonly addAccountUseCase: AddAccountToAccountGroupUseCase,
    private readonly removeAccountUseCase: RemoveAccountFromAccountGroupUseCase
  ) {
    super();
    this.router = Router();
    this.setupRoutes();
  }

  getRouter(): Router {
    return this.router;
  }

  private setupRoutes(): void {
    this.router.get('/', this.list.bind(this));
    this.router.post('/', this.create.bind(this));
    this.router.get('/:id', this.getById.bind(this));
    this.router.patch('/:id', this.update.bind(this));
    this.router.delete('/:id', this.delete.bind(this));
    this.router.post('/:id/accounts', this.addAccount.bind(this));
    this.router.delete('/:id/accounts/:accountId', this.removeAccount.bind(this));
  }
  private async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const { name, description, color, accountIds } = req.body;

      if (!name || !name.trim()) {
        this.sendBadRequest(res, 'Group name is required');
        return;
      }

      const result = await this.createUseCase.execute({
        userId,
        name,
        description,
        color,
        accountIds,
      });

      this.sendSuccess(res, result.data, 'Group created successfully', 201);
    });
  }
  private async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const search = req.query.search as string | undefined;
      const accountId = req.query.accountId as string | undefined;

      const result = await this.listUseCase.execute({
        userId,
        search,
        accountId,
        page,
        limit,
      });

      this.sendPaginated(res, result.data, {
        page: result.meta.page,
        limit: result.meta.limit,
        total: result.meta.total,
        totalPages: result.meta.totalPages,
      });
    });
  }
  private async getById(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const id = req.params.id as string;
      const result = await this.getUseCase.execute(userId, id);

      this.sendSuccess(res, result.data);
    });
  }
  private async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const id = req.params.id as string;
      const { name, description, color } = req.body;

      const result = await this.updateUseCase.execute({
        userId,
        groupId: id,
        name,
        description,
        color,
      });

      this.sendSuccess(res, result.data, 'Group updated successfully');
    });
  }
  private async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const id = req.params.id as string;
      const result = await this.deleteUseCase.execute({ userId, groupId: id });

      this.sendSuccess(res, null, result.message);
    });
  }
  private async addAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const id = req.params.id as string;
      const { accountId } = req.body;

      if (!accountId) {
        this.sendBadRequest(res, 'accountId is required');
        return;
      }

      const result = await this.addAccountUseCase.execute(userId, id, accountId);

      this.sendSuccess(res, result.data, 'Account added to group');
    });
  }
  private async removeAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const id = req.params.id as string;
      const accountId = req.params.accountId as string;

      const result = await this.removeAccountUseCase.execute(userId, id, accountId);

      this.sendSuccess(res, result.data, 'Account removed from group');
    });
  }
}
