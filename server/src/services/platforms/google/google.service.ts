import axios from 'axios';
import { GOOGLE_API } from '../../../constants/api.constants';



const GOOGLE_BASE_URL = GOOGLE_API.BUSINESS_URL;

export const googleService = {
    
    createPost: async (accountId: string, accessToken: string, postData: {
        message?: string;
        mediaUrls?: string[];
        callToAction?: any;
    }) => {
        try {
            const payload: any = {
                languageCode: 'en-US'
            };

            if (postData.message) {
                payload.summary = postData.message;
            }

            if (postData.mediaUrls && postData.mediaUrls.length > 0) {
                payload.media = postData.mediaUrls.map(url => ({
                    mediaFormat: 'PHOTO',
                    sourceUrl: url
                }));
            }

            if (postData.callToAction) {
                payload.callToAction = postData.callToAction;
            }

            const response = await axios.post(
                `${GOOGLE_BASE_URL}/accounts/${accountId}/locations/posts`,
                payload,
                {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            return response.data;
        } catch (error: any) {
            throw new Error(`Google post creation failed: ${error.message}`);
        }
    },

    getLocations: async (accountId: string, accessToken: string) => {
        try {
            const response = await axios.get(
                `${GOOGLE_BASE_URL}/accounts/${accountId}/locations`,
                {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`
                    }
                }
            );

            return response.data.locations || [];
        } catch (error: any) {
            throw new Error(`Failed to get Google locations: ${error.message}`);
        }
    },

    
    getPosts: async (accountId: string, accessToken: string) => {
        try {
            const locations = await googleService.getLocations(accountId, accessToken);
            const postsPromises = locations.map(async (location: any) => {
                try {
                    const response = await axios.get(
                        `${GOOGLE_BASE_URL}/${location.name}/localPosts`,
                        {
                            headers: {
                                'Authorization': `Bearer ${accessToken}`
                            }
                        }
                    );
                    return response.data.localPosts || [];
                } catch (err) {
                    console.error(`Failed to fetch posts for location ${location.name}:`, err);
                    return [];
                }
            });

            const postsResults = await Promise.all(postsPromises);
            return postsResults.flat();
        } catch (error: any) {
            console.error(`Failed to get Google posts: ${error.message}`);
            return [];
        }
    },

    getPost: async (name: string, accessToken: string) => {
        try {
            const response = await axios.get(
                `${GOOGLE_BASE_URL}/${name}`,
                {
                    headers: { 'Authorization': `Bearer ${accessToken}` }
                }
            );
            return response.data;
        } catch (error: any) {
            throw new Error(`Failed to get Google post: ${error.message}`);
        }
    }
};