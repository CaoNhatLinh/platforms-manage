import { db } from '../config/firebase.config';
import { Timestamp } from 'firebase-admin/firestore';

export type DraftType = 'post' | 'reel' | 'story';

export interface Draft {
  id: string;
  userId: string;
  type: DraftType;
  content: string;
  mediaUrls?: string[];
  link?: string;
  socialAccountIds: string[];
  isReel?: boolean;
  reelTitle?: string;
  platformSpecific?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export class DraftsRepository {
  private collection = db.collection('drafts');

  async createDraft(draftData: Omit<Draft, 'id' | 'createdAt' | 'updatedAt'>): Promise<Draft> {
    try {
      const docRef = this.collection.doc();
      const now = Timestamp.now();

      const data = {
        id: docRef.id,
        ...draftData,
        createdAt: now,
        updatedAt: now
      };

      await docRef.set(data);

      return {
        ...data,
        createdAt: now.toDate(),
        updatedAt: now.toDate()
      };
    } catch (error: any) {
      throw new Error(`Failed to create draft: ${error.message}`);
    }
  }

  async getDrafts(userId: string, type?: DraftType): Promise<Draft[]> {
    try {
      let query: FirebaseFirestore.Query = this.collection
        .where('userId', '==', userId);


      if (type) {
        query = query.where('type', '==', type);
      }

      const snapshot = await query.orderBy('updatedAt', 'desc').get();

      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
          updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : data.updatedAt,
        } as Draft;
      });
    } catch (error: any) {
      throw new Error(`Failed to get drafts: ${error.message}`);
    }
  }

  async getDraftById(draftId: string): Promise<Draft | null> {
    try {
      const doc = await this.collection.doc(draftId).get();
      if (!doc.exists) return null;

      const data = doc.data();
      return {
        ...data,
        createdAt: data!.createdAt instanceof Timestamp ? data!.createdAt.toDate() : data!.createdAt,
        updatedAt: data!.updatedAt instanceof Timestamp ? data!.updatedAt.toDate() : data!.updatedAt,
      } as Draft;
    } catch (error: any) {
      throw new Error(`Failed to get draft: ${error.message}`);
    }
  }

  async updateDraft(draftId: string, updateData: Partial<Draft>): Promise<Draft | null> {
    try {
      const docRef = this.collection.doc(draftId);
      const now = Timestamp.now();

      await docRef.update({
        ...updateData,
        updatedAt: now
      });

      const updatedDoc = await docRef.get();
      const data = updatedDoc.data();

      return data ? {
        ...data,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
        updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : data.updatedAt,
      } as Draft : null;
    } catch (error: any) {
      throw new Error(`Failed to update draft: ${error.message}`);
    }
  }

  async deleteDraft(draftId: string): Promise<void> {
    try {
      await this.collection.doc(draftId).delete();
    } catch (error: any) {
      throw new Error(`Failed to delete draft: ${error.message}`);
    }
  }
}

export const draftsRepository = new DraftsRepository();