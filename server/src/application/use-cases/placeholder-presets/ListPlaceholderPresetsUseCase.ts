/**
 * ListPlaceholderPresetsUseCase
 *
 * Lấy danh sách placeholder presets của user.
 */

import { IPlaceholderPresetRepository } from '../../../domain/ports/IPlaceholderPresetRepository';

export interface ListPlaceholderPresetsInput {
    userId: string;
    category?: string;
}

export interface ListPlaceholderPresetsOutput {
    data: Array<{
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
    }>;
}

export class ListPlaceholderPresetsUseCase {
    constructor(private readonly repository: IPlaceholderPresetRepository) { }

    async execute(input: ListPlaceholderPresetsInput): Promise<ListPlaceholderPresetsOutput> {
        const presets = await this.repository.findAll({
            userId: input.userId,
            category: input.category,
        });
        return {
            data: presets
                .map((preset) => preset.toDTO()),
        };
    }
}
