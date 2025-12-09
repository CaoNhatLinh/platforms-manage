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
    },

    getInsights: async (pageId: string, accessToken: string) => {
        try {
            const [dailyRes, lifetimeRes] = await Promise.all([
                axios.get(`${BASE_URL}/${pageId}/insights`, {
                    params: {
                        metric: "page_impressions,page_impressions_unique,page_post_engagements,page_fan_adds",
                        period: "day",
                        access_token: accessToken
                    }
                }),
                axios.get(`${BASE_URL}/${pageId}/insights`, {
                    params: {
                        metric: "page_fans",
                        period: "lifetime",
                        access_token: accessToken
                    }
                })
            ]);

            const getDataValue = (arr: any[], key: string) => {
                const item = arr.find(i => i.name === key);
                return item ? item.values[item.values.length - 1]?.value : 0;
            };

            const dailyData = dailyRes.data.data;
            const lifetimeData = lifetimeRes.data.data;

            return {
                reach: getDataValue(dailyData, 'page_impressions_unique'),
                views: getDataValue(dailyData, 'page_impressions'),
                engagement: getDataValue(dailyData, 'page_post_engagements'),
                newFollowers: getDataValue(dailyData, 'page_fan_adds'),
                totalFollowers: getDataValue(lifetimeData, 'page_fans')
            };
        } catch (error: any) {
            handleFacebookError(error, 'Get Insights');
        }
    }
};
