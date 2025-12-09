import { db } from '../config/firebase';
import { Timestamp } from 'firebase-admin/firestore';


export interface ScheduledStory {
    id: string;
    userId: string;
    mediaUrls: string[];
    thumbnailUrl?: string; 
    socialAccountIds: string[]; 
    
    facebookTargets?: string[];
    instagramTargets?: string[];
    status: 'scheduled' | 'failed';
    scheduledTime: Date;
    createdAt: Date;
    updatedAt: Date;
}

export class StoriesRepository {
    private collection = db.collection('scheduledStories');

    

    async createStory(storyData: Omit<ScheduledStory, 'id' | 'createdAt' | 'updatedAt'>): Promise<ScheduledStory> {
        try {
            const docRef = this.collection.doc();
            const now = Timestamp.now();

            const data = {
                id: docRef.id,
                ...storyData,
                scheduledTime: storyData.scheduledTime
                    ? Timestamp.fromDate(new Date(storyData.scheduledTime))
                    : null,
                createdAt: now,
                updatedAt: now
            };

            await docRef.set(data);

            return this.mapToEntity(data);
        } catch (error: any) {
            throw new Error(`Failed to create scheduled story: ${error.message}`);
        }
    }

    async getScheduledStories(userId: string): Promise<ScheduledStory[]> {
        try {
            const snapshot = await this.collection
                .where('userId', '==', userId)
                .where('status', '==', 'scheduled')
                .orderBy('scheduledTime', 'asc')
                .get();

            return snapshot.docs.map(doc => this.mapToEntity(doc.data()));
        } catch (error: any) {
            throw new Error(`Failed to get scheduled stories: ${error.message}`);
        }
    }

    async getStoryById(storyId: string): Promise<ScheduledStory | null> {
        try {
            const doc = await this.collection.doc(storyId).get();
            if (!doc.exists) return null;

            return this.mapToEntity(doc.data());
        } catch (error: any) {
            throw new Error(`Failed to get story: ${error.message}`);
        }
    }

    async updateStorySchedule(storyId: string, scheduledTime: Date): Promise<ScheduledStory | null> {
        try {
            const docRef = this.collection.doc(storyId);
            const now = Timestamp.now();

            await docRef.update({
                scheduledTime: Timestamp.fromDate(scheduledTime),
                status: 'scheduled',
                updatedAt: now
            });

            const updatedDoc = await docRef.get();
            return updatedDoc.exists ? this.mapToEntity(updatedDoc.data()) : null;
        } catch (error: any) {
            throw new Error(`Failed to update story schedule: ${error.message}`);
        }
    }

    async deleteStory(storyId: string): Promise<void> {
        try {
            await this.collection.doc(storyId).delete();
        } catch (error: any) {
            throw new Error(`Failed to delete story: ${error.message}`);
        }
    }

    async updateStoryStatus(storyId: string, status: 'failed'): Promise<void> {
        try {
            await this.collection.doc(storyId).update({
                status,
                updatedAt: Timestamp.now()
            });
        } catch (error: any) {
            throw new Error(`Failed to update story status: ${error.message}`);
        }
    }

    

    private mapToEntity(data: any): ScheduledStory {
        return {
            ...data,
            scheduledTime: data.scheduledTime instanceof Timestamp ? data.scheduledTime.toDate() : data.scheduledTime,
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
            updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : data.updatedAt,
        };
    }
}

export const storiesRepository = new StoriesRepository();