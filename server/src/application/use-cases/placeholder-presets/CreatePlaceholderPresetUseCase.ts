/**
 * CreatePlaceholderPresetUseCase
 *
 * Tạo custom placeholder preset mới.
 */

import { PlaceholderPreset, PlaceholderType } from '../../../domain/entities/PlaceholderPreset';
import { IPlaceholderPresetRepository } from '../../../domain/ports/IPlaceholderPresetRepository';

import { VALID_DYNAMIC_FORMULAS } from '../../../domain/constants/placeholder';

export interface CreatePlaceholderPresetInput {
    userId: string;
    key: string;
    label: string;
    category: string;
    type: PlaceholderType;
    sampleValue: string;
    description?: string;
}

export interface CreatePlaceholderPresetOutput {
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

export class CreatePlaceholderPresetUseCase {
    constructor(private readonly repository: IPlaceholderPresetRepository) { }

    async execute(input: CreatePlaceholderPresetInput): Promise<CreatePlaceholderPresetOutput> {
        const existing = await this.repository.findByKey(input.userId, input.key);
        if (existing && !existing.isSystem) {
            throw new Error(`Placeholder with key "${input.key}" already exists`);
        }
        if (!/^[a-zA-Z][a-zA-Z0-9_.]*$/.test(input.key)) {
            throw new Error('Invalid placeholder key format. Must start with a letter and contain only letters, numbers, dots, and underscores.');
        }

        // Validate dynamic formulas
        if (input.type === 'dynamic' && !VALID_DYNAMIC_FORMULAS.includes(input.sampleValue)) {
            throw new Error(`Invalid dynamic formula: ${input.sampleValue}. Valid formulas: ${VALID_DYNAMIC_FORMULAS.join(', ')}`);
        }

        const preset = PlaceholderPreset.create({
            userId: input.userId,
            key: input.key,
            label: input.label,
            category: input.category,
            type: input.type,
            sampleValue: input.sampleValue,
            description: input.description,
            isSystem: false,
        });

        await this.repository.save(preset);

        return {
            data: preset.toDTO(),
            message: 'Custom placeholder created successfully',
        };
    }
}
