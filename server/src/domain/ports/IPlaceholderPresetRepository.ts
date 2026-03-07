import { PlaceholderPreset, PlaceholderPresetId } from '../entities/PlaceholderPreset';

interface PlaceholderPresetFilter {
    userId: string;
    category?: string;
    isSystem?: boolean;
}

interface IPlaceholderPresetRepository {
    save(preset: PlaceholderPreset): Promise<void>;
    findById(id: PlaceholderPresetId): Promise<PlaceholderPreset | null>;
    findByKey(userId: string, key: string): Promise<PlaceholderPreset | null>;
    delete(id: PlaceholderPresetId): Promise<void>;
    findAll(filter: PlaceholderPresetFilter): Promise<PlaceholderPreset[]>;
    getAllCategories(userId: string): Promise<string[]>;
}

export { IPlaceholderPresetRepository, PlaceholderPresetFilter };
