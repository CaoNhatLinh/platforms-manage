/**
 * DeletePlaceholderPresetUseCase
 *
 * Xóa custom placeholder preset (không cho phép xóa system presets).
 */

import { PlaceholderPresetId } from '../../../domain/entities/PlaceholderPreset';
import { IPlaceholderPresetRepository } from '../../../domain/ports/IPlaceholderPresetRepository';

export interface DeletePlaceholderPresetInput {
    userId: string;
    presetId: string;
}

export interface DeletePlaceholderPresetOutput {
    message: string;
}

export class DeletePlaceholderPresetUseCase {
    constructor(private readonly repository: IPlaceholderPresetRepository) { }

    async execute(input: DeletePlaceholderPresetInput): Promise<DeletePlaceholderPresetOutput> {
        const preset = await this.repository.findById(new PlaceholderPresetId(input.presetId));

        if (!preset) {
            throw new Error('Placeholder preset not found');
        }

        // Xác minh quyền sở hữu
        if (preset.userId !== input.userId) {
            throw new Error('Unauthorized to delete this preset');
        }

        // Không cho phép xóa system presets
        if (preset.isSystem) {
            throw new Error('Cannot delete system placeholders. You can only edit their sample values.');
        }

        await this.repository.delete(preset.id);

        return {
            message: 'Custom placeholder deleted successfully',
        };
    }
}
