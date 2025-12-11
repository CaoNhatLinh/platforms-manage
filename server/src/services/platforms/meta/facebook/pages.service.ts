import axios from 'axios';
import { BASE_URL, handleFacebookError } from './common';

export const facebookPageService = {
    getPages: async (accessToken: string) => {
        try {
            const response = await axios.get(`${BASE_URL}/me/accounts`, {
                params: {
                    access_token: accessToken,
                    fields: "id,name,access_token,category,tasks,fan_count,picture{url},instagram_business_account{id,username,name,profile_picture_url,followers_count}",
                    limit: 100,
                }
            });
            return response.data.data || [];
        } catch (error: any) {
            handleFacebookError(error, 'Get Pages');
        }
    }
};

