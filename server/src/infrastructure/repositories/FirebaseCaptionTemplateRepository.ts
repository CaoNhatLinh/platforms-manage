
import admin from 'firebase-admin';

import { CaptionTemplate, CaptionTemplateId } from '../../domain/entities/CaptionTemplate';
import { CaptionTemplateCategory } from '../../domain/entities/CaptionTemplateCategory';
import {
  ICaptionTemplateRepository,
  CaptionTemplateFilter,
  CaptionTemplateSort,
} from '../../domain/ports/ICaptionTemplateRepository';

const COLLECTION_NAME = 'caption_templates';
const CATEGORIES_COLLECTION_NAME = 'caption_template_categories';

interface CaptionTemplateDocument {
  userId: string;
  name: string;
  content: string;
  hashtags: string[];
  category: string | null;
  tags: string[];
  usageCount: number;
  isFavorite: boolean;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
  lastUsedAt: admin.firestore.Timestamp | null;
}

interface CaptionTemplateCategoryDocument {
  userId: string;
  name: string;
  description: string | null;
  color: string | null;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
  [key: string]: unknown;
}

export class FirebaseCaptionTemplateRepository implements ICaptionTemplateRepository {
  private readonly collection: admin.firestore.CollectionReference;
  private readonly categoriesCollection: admin.firestore.CollectionReference;

  constructor(private readonly firestore: admin.firestore.Firestore) {
    this.collection = this.firestore.collection(COLLECTION_NAME);
    this.categoriesCollection = this.firestore.collection(CATEGORIES_COLLECTION_NAME);
  }

  async save(template: CaptionTemplate): Promise<void> {
    const doc = this.mapToFirebase(template);
    await this.collection.doc(template.id.value).set(doc);
  }

  async findById(id: CaptionTemplateId): Promise<CaptionTemplate | null> {
    const doc = await this.collection.doc(id.value).get();
    if (!doc.exists) {
      return null;
    }
    return this.mapFromFirebase(doc.id, doc.data() as CaptionTemplateDocument);
  }

  async delete(id: CaptionTemplateId): Promise<void> {
    await this.collection.doc(id.value).delete();
  }

  async findAll(
    filter: CaptionTemplateFilter,
    sort: CaptionTemplateSort = { field: 'createdAt', direction: 'desc' }
  ): Promise<CaptionTemplate[]> {
    let query: admin.firestore.Query = this.collection.where('userId', '==', filter.userId);
    if (filter.category) {
      query = query.where('category', '==', filter.category);
    }

    if (filter.isFavorite !== undefined) {
      query = query.where('isFavorite', '==', filter.isFavorite);
    }
    if (filter.tags && filter.tags.length > 0) {
      query = query.where('tags', 'array-contains-any', filter.tags);
    }
    query = query.orderBy(sort.field, sort.direction);

    const snapshot = await query.get();
    let results = snapshot.docs.map((doc) =>
      this.mapFromFirebase(doc.id, doc.data() as CaptionTemplateDocument)
    );
    if (filter.search) {
      const searchLower = filter.search.toLowerCase();
      results = results.filter(
        (t) =>
          t.name.toLowerCase().includes(searchLower) ||
          t.content.toLowerCase().includes(searchLower)
      );
    }

    return results;
  }

  async count(filter: CaptionTemplateFilter): Promise<number> {
    let query: admin.firestore.Query = this.collection.where('userId', '==', filter.userId);

    if (filter.category) {
      query = query.where('category', '==', filter.category);
    }

    if (filter.isFavorite !== undefined) {
      query = query.where('isFavorite', '==', filter.isFavorite);
    }

    const snapshot = await query.count().get();
    return snapshot.data().count;
  }

  async recordUsage(id: CaptionTemplateId): Promise<void> {
    const template = await this.findById(id);
    if (!template) {
      return;
    }

    const updated = template.recordUsage();
    await this.save(updated);
  }

  async getAllCategories(userId: string): Promise<string[]> {
    try {
      const snapshot = await this.collection.where('userId', '==', userId).select('category').get();

      const categories = new Set<string>();
      snapshot.docs.forEach((doc) => {
        const category = doc.data().category;
        if (category) {
          categories.add(category);
        }
      });

      return Array.from(categories).sort();
    } catch (error) {
      return [];
    }
  }

  async getAllTags(userId: string): Promise<string[]> {
    try {
      const snapshot = await this.collection.where('userId', '==', userId).select('tags').get();

      const tags = new Set<string>();
      snapshot.docs.forEach((doc) => {
        const docTags = doc.data().tags;
        if (Array.isArray(docTags)) {
          docTags.forEach((t) => tags.add(t));
        }
      });

      return Array.from(tags).sort();
    } catch (error) {
      return [];
    }
  }

  async createCategory(data: {
    userId: string;
    name: string;
    description?: string;
    color?: string;
  }): Promise<CaptionTemplateCategory> {
    const category = CaptionTemplateCategory.create({
      userId: data.userId,
      name: data.name,
      description: data.description,
      color: data.color,
    });

    const doc = this.mapCategoryToFirebase(category);
    await this.categoriesCollection.doc(category.id.value).set(doc);

    return category;
  }

  async updateCategory(categoryId: string, data: {
    userId: string;
    name?: string;
    description?: string;
    color?: string;
  }): Promise<CaptionTemplateCategory> {
    const existingCategory = await this.getCategoriesWithDetails(data.userId)
      .then(categories => categories.find(c => c.id.value === categoryId));

    if (!existingCategory) {
      throw new Error('Category not found');
    }

    const updatedCategory = existingCategory.update({
      name: data.name,
      description: data.description,
      color: data.color,
    });

    const doc = this.mapCategoryToFirebase(updatedCategory);
    await this.categoriesCollection.doc(categoryId).update(doc);

    return updatedCategory;
  }

  async deleteCategory(categoryId: string, userId: string): Promise<number> {
    const templatesUsingCategory = await this.collection
      .where('userId', '==', userId)
      .where('category', '==', categoryId)
      .get();

    await this.categoriesCollection.doc(categoryId).delete();

    return templatesUsingCategory.size;
  }

  async getCategoriesWithDetails(userId: string): Promise<CaptionTemplateCategory[]> {
    try {
      const snapshot = await this.categoriesCollection.where('userId', '==', userId).get();
      return snapshot.docs.map((doc) =>
        this.mapCategoryFromFirebase(doc.id, doc.data() as CaptionTemplateCategoryDocument)
      );
    } catch (error) {
      return [];
    }
  }

  private mapToFirebase(template: CaptionTemplate): CaptionTemplateDocument {
    return {
      userId: template.userId,
      name: template.name,
      content: template.content,
      hashtags: template.hashtags,
      category: template.category,
      tags: template.tags,
      usageCount: template.usageCount,
      isFavorite: template.isFavorite,
      createdAt: admin.firestore.Timestamp.fromDate(template.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(template.updatedAt),
      lastUsedAt: template.lastUsedAt
        ? admin.firestore.Timestamp.fromDate(template.lastUsedAt)
        : null,
    };
  }

  private mapFromFirebase(id: string, doc: CaptionTemplateDocument): CaptionTemplate {
    return CaptionTemplate.fromPersistence(id, {
      userId: doc.userId,
      name: doc.name,
      content: doc.content,
      hashtags: doc.hashtags || [],
      category: doc.category,
      tags: doc.tags || [],
      usageCount: doc.usageCount || 0,
      isFavorite: doc.isFavorite || false,
      createdAt: doc.createdAt.toDate(),
      updatedAt: doc.updatedAt.toDate(),
      lastUsedAt: doc.lastUsedAt?.toDate() || null,
    });
  }

  private mapCategoryToFirebase(category: CaptionTemplateCategory): CaptionTemplateCategoryDocument {
    return {
      userId: category.userId,
      name: category.name,
      description: category.description,
      color: category.color,
      createdAt: admin.firestore.Timestamp.fromDate(category.createdAt),
      updatedAt: admin.firestore.Timestamp.fromDate(category.updatedAt),
    };
  }

  private mapCategoryFromFirebase(id: string, doc: CaptionTemplateCategoryDocument): CaptionTemplateCategory {
    return CaptionTemplateCategory.fromPersistence(id, {
      userId: doc.userId,
      name: doc.name,
      description: doc.description,
      color: doc.color,
      createdAt: doc.createdAt.toDate(),
      updatedAt: doc.updatedAt.toDate(),
    });
  }
}
