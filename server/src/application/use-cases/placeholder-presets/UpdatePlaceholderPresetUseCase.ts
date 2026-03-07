/**
 * UpdatePlaceholderPresetUseCase
 *
 * Cập nhật dữ liệu mẫu của placeholder preset.
 */

import { PlaceholderPresetId } from '../../../domain/entities/PlaceholderPreset';
import { IPlaceholderPresetRepository } from '../../../domain/ports/IPlaceholderPresetRepository';

import { VALID_DYNAMIC_FORMULAS } from '../../../domain/constants/placeholder';

export interface UpdatePlaceholderPresetInput {
    userId: string;
    presetId: string;
    label?: string;
    sampleValue?: string;
    description?: string | null;
}

export interface UpdatePlaceholderPresetOutput {
    data: {
        id: string;
        key: string;
        label: string;
        category: string;
        type: string;
        sampleValue: string;
        description: string | null;
        isSystem: boolean;
        createdAt: string;
        updatedAt: string;
    };
    message: string;
}

export class UpdatePlaceholderPresetUseCase {
    constructor(private readonly repository: IPlaceholderPresetRepository) { }

    async execute(input: UpdatePlaceholderPresetInput): Promise<UpdatePlaceholderPresetOutput> {
        const preset = await this.repository.findById(new PlaceholderPresetId(input.presetId));

        if (!preset) {
            throw new Error('Placeholder preset not found');
        }
        if (preset.userId !== input.userId) {
            throw new Error('Unauthorized to update this preset');
        }
        if (input.sampleValue && preset.isDynamic) {
            if (!VALID_DYNAMIC_FORMULAS.includes(input.sampleValue)) {
                throw new Error(`Invalid dynamic formula: ${input.sampleValue}`);
            }
        }
        const updated = preset.update({
            label: input.label,
            sampleValue: input.sampleValue,
            description: input.description,
        });

        await this.repository.save(updated);

        return {
            data: updated.toDTO(),
            message: 'Placeholder preset updated successfully',
        };
    }
}
