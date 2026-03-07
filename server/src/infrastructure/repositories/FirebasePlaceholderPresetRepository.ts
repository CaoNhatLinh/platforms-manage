
import admin from 'firebase-admin';

import { PlaceholderPreset, PlaceholderPresetId, PlaceholderType } from '../../domain/entities/PlaceholderPreset';
import {
    IPlaceholderPresetRepository,
    PlaceholderPresetFilter,
} from '../../domain/ports/IPlaceholderPresetRepository';

const COLLECTION_NAME = 'placeholder_presets';

interface PlaceholderPresetDocument {
    userId: string;
    key: string;
    label: string;
    category: string;
    type: PlaceholderType;
    sampleValue: string;
    description: string | null;
    isSystem: boolean;
    createdAt: admin.firestore.Timestamp;
    updatedAt: admin.firestore.Timestamp;
}

export class FirebasePlaceholderPresetRepository implements IPlaceholderPresetRepository {
    private readonly collection: admin.firestore.CollectionReference;

    constructor(private readonly firestore: admin.firestore.Firestore) {
        this.collection = this.firestore.collection(COLLECTION_NAME);
    }

    async save(preset: PlaceholderPreset): Promise<void> {
        const doc = this.mapToFirebase(preset);
        await this.collection.doc(preset.id.value).set(doc);
    }

    async findById(id: PlaceholderPresetId): Promise<PlaceholderPreset | null> {
        const doc = await this.collection.doc(id.value).get();
        if (!doc.exists) {
            return null;
        }
        return this.mapFromFirebase(doc.id, doc.data() as PlaceholderPresetDocument);
    }

    async findByKey(userId: string, key: string): Promise<PlaceholderPreset | null> {
        const snapshot = await this.collection
            .where('userId', '==', userId)
            .where('key', '==', key)
            .limit(1)
            .get();

        if (snapshot.empty) {
            return null;
        }

        const doc = snapshot.docs[0];
        return this.mapFromFirebase(doc.id, doc.data() as PlaceholderPresetDocument);
    }

    async delete(id: PlaceholderPresetId): Promise<void> {
        await this.collection.doc(id.value).delete();
    }

    async findAll(filter: PlaceholderPresetFilter): Promise<PlaceholderPreset[]> {
        let query: admin.firestore.Query = this.collection.where('userId', '==', filter.userId);

        if (filter.category !== undefined) {
            query = query.where('category', '==', filter.category);
        }

        if (filter.isSystem !== undefined) {
            query = query.where('isSystem', '==', filter.isSystem);
        }

        query = query.orderBy('category', 'asc').orderBy('key', 'asc');

        const snapshot = await query.get();
        return snapshot.docs.map((doc) =>
            this.mapFromFirebase(doc.id, doc.data() as PlaceholderPresetDocument)
        );
    }

    async getAllCategories(userId: string): Promise<string[]> {
        const snapshot = await this.collection
            .where('userId', '==', userId)
            .select('category')
            .get();

        const categories = new Set<string>();
        snapshot.docs.forEach((doc) => {
            const category = doc.data().category;
            if (category) {
                categories.add(category);
            }
        });

        return Array.from(categories).sort();
    }

    private mapToFirebase(preset: PlaceholderPreset): PlaceholderPresetDocument {
        return {
            userId: preset.userId,
            key: preset.key,
            label: preset.label,
            category: preset.category,
            type: preset.type,
            sampleValue: preset.sampleValue,
            description: preset.description,
            isSystem: preset.isSystem,
            createdAt: admin.firestore.Timestamp.fromDate(preset.createdAt),
            updatedAt: admin.firestore.Timestamp.fromDate(preset.updatedAt),
        };
    }

    private mapFromFirebase(id: string, doc: PlaceholderPresetDocument): PlaceholderPreset {
        return PlaceholderPreset.fromPersistence(id, {
            userId: doc.userId,
            key: doc.key,
            label: doc.label,
            category: doc.category,
            type: doc.type,
            sampleValue: doc.sampleValue,
            description: doc.description,
            isSystem: doc.isSystem,
            createdAt: doc.createdAt.toDate(),
            updatedAt: doc.updatedAt.toDate(),
        });
    }
}
