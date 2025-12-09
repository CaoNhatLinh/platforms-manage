import { db } from '../config/firebase';
import { Timestamp } from 'firebase-admin/firestore';
import { PostDTO } from '../types/dtos';

export interface ScheduledPost {
    id: string;
    userId: string;
    content: string;
    mediaUrls?: string[];
    link?: string;
    platform: string;
    socialAccountIds?: string[];
    scheduledTime: Date;
    isReel?: boolean;
    reelTitle?: string;
    status: string;
}

export class PostsRepository {
    private collection = db.collection('posts');

    async createPost(postData: any) {
        try {
            const docRef = this.collection.doc();
            const now = Timestamp.now();
            const scheduledTimestamp = Timestamp.fromDate(postData.scheduledTime ? new Date(postData.scheduledTime) : new Date());

            const data = {
                id: docRef.id,
                ...postData,
                scheduledTime: scheduledTimestamp,
                createdAt: now,
                updatedAt: now
            };

            await docRef.set(data);
            return {
                ...data,
                scheduledTime: postData.scheduledTime,
                createdAt: now.toDate(),
                updatedAt: now.toDate()
            };
        } catch (error: any) {
            throw new Error(`Failed to create scheduled post: ${error.message}`);
        }
    }

    async getScheduledPosts(userId: string) {
        try {
            const snapshot = await this.collection
                .where('userId', '==', userId)
                .where('status', 'in', ['SCHEDULED', 'FAILED'])
                .orderBy('scheduledTime', 'asc')
                .get();

            return snapshot.docs.map(doc => {
                const data = doc.data();
                return this.mapDocToPost(data);
            });
        } catch (error: any) {
            throw new Error(`Failed to get scheduled posts: ${error.message}`);
        }
    }

    async getDuePosts(currentTime: Date) {
        try {
            const timestamp = Timestamp.fromDate(currentTime);
            const snapshot = await this.collection
                .where('status', '==', 'SCHEDULED')
                .where('scheduledTime', '<=', timestamp)
                .get();

            return snapshot.docs.map(doc => {
                const data = doc.data();
                return this.mapDocToPost(data);
            });
        } catch (error: any) {
            console.error('Error fetching due posts:', error);
            return [];
        }
    }

    async updatePostStatus(postId: string, status: string, errorMessage?: string) {
        try {
            const updateData: any = {
                status,
                updatedAt: Timestamp.now()
            };
            if (errorMessage) {
                updateData.errorMessage = errorMessage;
            }

            
            
            if (status === 'PUBLISHED') {
                await this.collection.doc(postId).delete();
            } else {
                await this.collection.doc(postId).update(updateData);
            }
        } catch (error: any) {
            throw new Error(`Failed to update post status: ${error.message}`);
        }
    }

    async updateScheduledTime(postId: string, newTime: Date) {
        try {
            await this.collection.doc(postId).update({
                scheduledTime: Timestamp.fromDate(newTime),
                updatedAt: Timestamp.now(),
                status: 'SCHEDULED', 
                errorMessage: null
            });
        } catch (error: any) {
            throw new Error(`Failed to update scheduled time: ${error.message}`);
        }
    }

    async getPostById(postId: string) {
        try {
            const doc = await this.collection.doc(postId).get();
            if (!doc.exists) {
                return null;
            }
            return this.mapDocToPost(doc.data());
        } catch (error: any) {
            console.error(`Failed to get post by ID: ${error.message}`);
            return null;
        }
    }

    async deleteScheduledPost(postId: string) {
        try {
            await this.collection.doc(postId).delete();
        } catch (error: any) {
            throw new Error(`Failed to delete scheduled post: ${error.message}`);
        }
    }

    private mapDocToPost(data: any) {
        return {
            ...data,
            scheduledTime: data.scheduledTime instanceof Timestamp ? data.scheduledTime.toDate() : data.scheduledTime,
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : data.createdAt,
            updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : data.updatedAt
        };
    }
}

export const postsRepository = new PostsRepository();