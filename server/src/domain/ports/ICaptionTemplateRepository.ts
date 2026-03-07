import { CaptionTemplate, CaptionTemplateId } from '../entities/CaptionTemplate';
import { CaptionTemplateCategory } from '../entities/CaptionTemplateCategory';

interface CaptionTemplateFilter {
  userId: string;
  category?: string;
  tags?: string[];
  search?: string;
  isFavorite?: boolean;
}

interface CaptionTemplateSort {
  field: 'name' | 'createdAt' | 'updatedAt' | 'usageCount' | 'lastUsedAt';
  direction: 'asc' | 'desc';
}

interface ICaptionTemplateRepository {
  save(template: CaptionTemplate): Promise<void>;
  findById(id: CaptionTemplateId): Promise<CaptionTemplate | null>;
  delete(id: CaptionTemplateId): Promise<void>;
  findAll(filter: CaptionTemplateFilter, sort?: CaptionTemplateSort): Promise<CaptionTemplate[]>;
  count(filter: CaptionTemplateFilter): Promise<number>;
  recordUsage(id: CaptionTemplateId): Promise<void>;
  getAllCategories(userId: string): Promise<string[]>;
  getAllTags(userId: string): Promise<string[]>;
  createCategory(data: {
    userId: string;
    name: string;
    description?: string;
    color?: string;
  }): Promise<CaptionTemplateCategory>;
  updateCategory(categoryId: string, data: {
    userId: string;
    name?: string;
    description?: string;
    color?: string;
  }): Promise<CaptionTemplateCategory>;
  deleteCategory(categoryId: string, userId: string): Promise<number>;
  getCategoriesWithDetails(userId: string): Promise<CaptionTemplateCategory[]>;
}

export {
  CaptionTemplateFilter,
  CaptionTemplateSort,
  ICaptionTemplateRepository
};
