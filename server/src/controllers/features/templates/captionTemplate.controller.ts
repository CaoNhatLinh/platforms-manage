
import { Request, Response, Router } from 'express';
import { ValidationError } from '../../../errors/AppError';

import {
  CreateCaptionTemplateUseCase,
  UpdateCaptionTemplateUseCase,
  DeleteCaptionTemplateUseCase,
  GetCaptionTemplateUseCase,
  ListCaptionTemplatesUseCase,
  ToggleFavoriteCaptionTemplateUseCase,
  DuplicateCaptionTemplateUseCase,
  RecordUsageCaptionTemplateUseCase,
  GetCaptionTemplateCategoriesUseCase,
  GetCaptionTemplateTagsUseCase,
  CreateCaptionTemplateCategoryUseCase,
  UpdateCaptionTemplateCategoryUseCase,
  DeleteCaptionTemplateCategoryUseCase,
  GetCaptionTemplateCategoriesWithDetailsUseCase,
} from '../../../application/use-cases/templates';
import { CaptionTemplateSort } from '../../../domain/ports/ICaptionTemplateRepository';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

export class CaptionTemplateController extends BaseController {
  private readonly router: Router;

  constructor(
    private readonly createUseCase: CreateCaptionTemplateUseCase,
    private readonly updateUseCase: UpdateCaptionTemplateUseCase,
    private readonly deleteUseCase: DeleteCaptionTemplateUseCase,
    private readonly getUseCase: GetCaptionTemplateUseCase,
    private readonly listUseCase: ListCaptionTemplatesUseCase,
    private readonly toggleFavoriteUseCase: ToggleFavoriteCaptionTemplateUseCase,
    private readonly duplicateUseCase: DuplicateCaptionTemplateUseCase,
    private readonly recordUsageUseCase: RecordUsageCaptionTemplateUseCase,
    private readonly getCategoriesUseCase: GetCaptionTemplateCategoriesUseCase,
    private readonly getTagsUseCase: GetCaptionTemplateTagsUseCase,
    private readonly createCategoryUseCase: CreateCaptionTemplateCategoryUseCase,
    private readonly updateCategoryUseCase: UpdateCaptionTemplateCategoryUseCase,
    private readonly deleteCategoryUseCase: DeleteCaptionTemplateCategoryUseCase,
    private readonly getCategoriesWithDetailsUseCase: GetCaptionTemplateCategoriesWithDetailsUseCase
  ) {
    super();
    this.router = Router();
    this.setupRoutes();
  }

  getRouter(): Router {
    return this.router;
  }

  private setupRoutes(): void {
    this.router.get('/categories', this.getCategoriesWithDetails.bind(this));
    this.router.post('/categories', this.createCategory.bind(this));
    this.router.patch('/categories/:id', this.updateCategory.bind(this));
    this.router.delete('/categories/:id', this.deleteCategory.bind(this));
    this.router.get('/meta/categories', this.getCategories.bind(this));
    this.router.get('/meta/tags', this.getTags.bind(this));
    this.router.get('/', this.list.bind(this));
    this.router.post('/', this.create.bind(this));
    this.router.get('/:id', this.getById.bind(this));
    this.router.patch('/:id', this.update.bind(this));
    this.router.delete('/:id', this.delete.bind(this));
    this.router.post('/:id/favorite', this.toggleFavorite.bind(this));
    this.router.post('/:id/usage', this.recordUsage.bind(this));
    this.router.post('/:id/duplicate', this.duplicate.bind(this));
  }
  private async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const { name, content, hashtags, category, tags } = req.body;

      if (!name || !content) {
        this.sendBadRequest(res, 'Name and content are required');
        return;
      }

      const result = await this.createUseCase.execute({
        userId,
        name,
        content,
        hashtags,
        category,
        tags,
      });

      this.sendSuccess(res, result.data, 'Template created successfully', 201);
    });
  }
  private async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const { category, tags, search, isFavorite, sortBy, sortDir } = req.query;
      const { page, limit } = this.parsePagination(req);

      const sort: CaptionTemplateSort | undefined = sortBy
        ? {
          field: sortBy as any,
          direction: (sortDir as 'asc' | 'desc') || 'desc',
        }
        : undefined;

      const result = await this.listUseCase.execute({
        userId,
        category: category as string,
        tags: tags ? (tags as string).split(',') : undefined,
        search: search as string,
        isFavorite: isFavorite === 'true' ? true : isFavorite === 'false' ? false : undefined,
        sort,
        page,
        pageSize: limit,
      });
      if (result.pagination) {
        this.sendPaginated(res, result.data, {
          page: result.pagination.page,
          limit: result.pagination.pageSize,
          total: result.pagination.total,
          totalPages: result.pagination.totalPages,
        });
      } else {
        this.sendSuccess(res, result.data, 'Templates retrieved successfully');
      }
    });
  }
  private async getById(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (_userId) => {
      const result = await this.getUseCase.execute({
        templateId: req.params.id as string,
      });

      if (!result.data) {
        this.sendNotFound(res, 'Template not found');
        return;
      }

      this.sendSuccess(res, result.data, 'Template retrieved successfully');
    });
  }
  private async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (_userId) => {
      try {
        const { name, content, hashtags, category, tags } = req.body;

        const result = await this.updateUseCase.execute({
          templateId: req.params.id as string,
          name,
          content,
          hashtags,
          category,
          tags,
        });

        this.sendSuccess(res, result.data, 'Template updated successfully');
      } catch (error) {
        if (error instanceof Error && error.message.includes('not found')) {
          this.sendNotFound(res, 'Template not found');
          return;
        }
        throw error;
      }
    });
  }
  private async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (_userId) => {
      const result = await this.deleteUseCase.execute({
        templateId: req.params.id as string,
      });

      this.sendSuccess(res, null, result.message);
    });
  }
  private async toggleFavorite(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (_userId) => {
      try {
        const result = await this.toggleFavoriteUseCase.execute({
          templateId: req.params.id as string,
        });

        this.sendSuccess(res, result.data, 'Favorite status updated successfully');
      } catch (error) {
        if (error instanceof Error && error.message.includes('not found')) {
          this.sendNotFound(res, 'Template not found');
          return;
        }
        throw error;
      }
    });
  }
  private async recordUsage(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (_userId) => {
      const result = await this.recordUsageUseCase.execute({
        templateId: req.params.id as string,
      });

      this.sendSuccess(res, null, result.message);
    });
  }
  private async duplicate(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      try {
        const result = await this.duplicateUseCase.execute({
          templateId: req.params.id as string,
          userId,
        });

        this.sendSuccess(res, result.data, 'Template duplicated successfully', 201);
      } catch (error) {
        if (error instanceof Error && error.message.includes('not found')) {
          this.sendNotFound(res, 'Template not found');
          return;
        }
        throw error;
      }
    });
  }
  private async getCategories(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const { page, limit } = this.parsePagination(req);

      const result = await this.getCategoriesUseCase.execute({
        userId,
        page,
        pageSize: limit,
      });
      if (result.pagination) {
        this.sendPaginated(res, result.data, result.pagination);
      } else {
        this.sendSuccess(res, result.data, 'Categories retrieved successfully');
      }
    });
  }
  private async getTags(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const result = await this.getTagsUseCase.execute({
        userId,
      });

      this.sendSuccess(res, result.data, 'Tags retrieved successfully');
    });
  }
  private async createCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const { name, description, color } = req.body;

      if (!name) {
        this.sendBadRequest(res, 'Name is required');
        return;
      }

      const result = await this.createCategoryUseCase.execute({
        userId,
        name,
        description,
        color,
      });

      this.sendSuccess(res, result.data, 'Category created successfully', 201);
    });
  }
  private async getCategoriesWithDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const result = await this.getCategoriesWithDetailsUseCase.execute({
        userId,
      });

      const formatted = (result.data || []).map((cat) => ({
        id: cat.id.value,
        userId: cat.userId,
        name: cat.name,
        description: cat.description,
        color: cat.color,
        createdAt: cat.createdAt,
        updatedAt: cat.updatedAt,
      }));

      this.sendSuccess(res, formatted, 'Categories retrieved successfully');
    });
  }
  private async updateCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const { id } = req.params;
      const { name, description, color } = req.body;

      if (!name) {
        this.sendBadRequest(res, 'Name is required');
        return;
      }

      const result = await this.updateCategoryUseCase.execute({
        userId,
        categoryId: id as string,
        name,
        description,
        color,
      });

      this.sendSuccess(res, result.data, 'Category updated successfully');
    });
  }
  private async deleteCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
    await this.withAuth(req, res, async (userId) => {
      const { id } = req.params;

      const result = await this.deleteCategoryUseCase.execute({
        userId,
        categoryId: id as string,
      });

      this.sendSuccess(res, result.data, 'Category deleted successfully');
    });
  }

}
