import { db } from '../config/firebase.config';

export interface AIUserSettings {
    defaultOptions?: {
        tone?: string;
        length?: string;
        emojiLevel?: string;
        ctaStyle?: string;
        integrateHashtags?: boolean;
        imageSuggestion?: boolean;
    };
}

export class UserSettingsRepository {
    private collection = 'users';

    async getAISettings(userId: string): Promise<AIUserSettings | null> {
        try {
            const doc = await db.collection(this.collection).doc(userId).get();
            if (!doc.exists) return null;

            const data = doc.data();
            return data?.aiSettings || null;
        } catch (error) {
            console.error('Error getting user AI settings:', error);
            throw new Error('Failed to get user settings');
        }
    }

    async saveAISettings(userId: string, settings: AIUserSettings): Promise<void> {
        try {
            await db.collection(this.collection).doc(userId).set({
                aiSettings: settings
            }, { merge: true });
        } catch (error) {
            console.error('Error saving user AI settings:', error);
            throw new Error('Failed to save user settings');
        }
    }
}
