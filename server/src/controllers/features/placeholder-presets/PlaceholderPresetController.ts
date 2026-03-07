
import { Request, Response, Router } from 'express';

import {
    ListPlaceholderPresetsUseCase,
    UpdatePlaceholderPresetUseCase,
    CreatePlaceholderPresetUseCase,
    DeletePlaceholderPresetUseCase,
} from '../../../application/use-cases/placeholder-presets';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

export class PlaceholderPresetController extends BaseController {
    private readonly router: Router;

    constructor(
        private readonly listUseCase: ListPlaceholderPresetsUseCase,
        private readonly updateUseCase: UpdatePlaceholderPresetUseCase,
        private readonly createUseCase: CreatePlaceholderPresetUseCase,
        private readonly deleteUseCase: DeletePlaceholderPresetUseCase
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
        this.router.patch('/:id', this.update.bind(this));
        this.router.delete('/:id', this.delete.bind(this));
    }
    private async list(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { category } = req.query;

            const result = await this.listUseCase.execute({
                userId,
                category: category as string | undefined,
            });

            this.sendSuccess(res, result.data, 'Placeholder presets retrieved successfully');
        } catch (error) {
            this.sendError(res, error as Error);
        }
    }
    private async create(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { key, label, category, type, sampleValue, description } = req.body;

            if (!key || !label || !category || !sampleValue) {
                this.sendBadRequest(res, 'key, label, category, and sampleValue are required');
                return;
            }

            const result = await this.createUseCase.execute({
                userId,
                key,
                label,
                category,
                type,
                sampleValue,
                description,
            });

            this.sendSuccess(res, result.data, result.message, 201);
        } catch (error) {
            this.sendError(res, error as Error);
        }
    }
    private async update(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { id } = req.params;
            const presetId = Array.isArray(id) ? id[0] : id;
            const { label, sampleValue, description } = req.body;

            const result = await this.updateUseCase.execute({
                userId,
                presetId,
                label,
                sampleValue,
                description,
            });

            this.sendSuccess(res, result.data, result.message);
        } catch (error) {
            if ((error as Error).message.includes('not found')) {
                this.sendNotFound(res, 'Placeholder preset not found');
            } else if ((error as Error).message.includes('Unauthorized')) {
                this.sendUnauthorized(res);
            } else {
                this.sendError(res, error as Error);
            }
        }
    }
    private async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                this.sendUnauthorized(res);
                return;
            }

            const { id } = req.params;
            const presetId = Array.isArray(id) ? id[0] : id;

            const result = await this.deleteUseCase.execute({
                userId,
                presetId,
            });

            this.sendSuccess(res, null, result.message);
        } catch (error) {
            if ((error as Error).message.includes('not found')) {
                this.sendNotFound(res, 'Placeholder preset not found');
            } else if ((error as Error).message.includes('Cannot delete system')) {
                this.sendBadRequest(res, (error as Error).message);
            } else {
                this.sendError(res, error as Error);
            }
        }
    }
}
