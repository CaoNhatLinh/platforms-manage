import * as cron from 'node-cron';
import { postsRepository, ScheduledPost } from '../../repositories/posts.repository';
import { SocialAccountsRepository } from '../../repositories/socialAccounts.repository';
import { facebookPostService } from '../platforms/facebook/posts.service';
import { instagramService } from '../platforms/instagram/instagram.service';
import { googleService } from '../platforms/google/google.service';

const socialAccountsRepository = new SocialAccountsRepository();

export class SchedulerService {
    private job: cron.ScheduledTask | null = null;

    init() {
        this.job = cron.schedule('* * * * *', async () => {
            console.log('Running scheduled post check...');
            await this.checkDuePosts();
        });
        this.job.start();
    }

    async checkDuePosts() {
        try {
            const now = new Date();
            const duePosts = await postsRepository.getDuePosts(now);

            if (duePosts.length === 0) return;
            for (const post of duePosts) {
                await this.publishPost(post);
            }
        } catch (error) {
            console.error('Error in scheduler check:', error);
        }
    }

    private async publishPost(post: ScheduledPost) {
        console.log(`Publishing post ${post.id} to ${post.platform}...`);
        try {
            if (!post.socialAccountIds || post.socialAccountIds.length === 0) {
                throw new Error('No social account associated with this post');
            }

            const accountId = post.socialAccountIds[0];
            const account = await socialAccountsRepository.getSocialAccountById(accountId);

            if (!account) {
                throw new Error(`Social account not found: ${accountId}`);
            }

            let result;

            if (post.platform === 'facebook') {
                
                result = await facebookPostService.publishFacebookPost(
                    account.providerId,
                    post.content,
                    post.mediaUrls || [],
                    post.link,
                    account.accessToken,
                    undefined,
                    post.isReel,
                    post.reelTitle
                );
            } else if (post.platform === 'instagram') {
                if (!post.mediaUrls || post.mediaUrls.length === 0) {
                    throw new Error('Instagram posts require media');
                }


                const allAccounts = await socialAccountsRepository.getSocialAccountsByUserId(post.userId);
                const facebookPage = allAccounts.find((acc: any) =>
                    acc.provider === 'facebook_page' &&
                    acc.connectedInstagram?.instagramId === account.providerId
                );

                if (!facebookPage) {
                    throw new Error('Facebook Page not found for this Instagram account. Please reconnect your Instagram account.');
                }

                result = await instagramService.publishInstagramPost(
                    facebookPage.providerId, 
                    post.content,
                    post.mediaUrls,
                    facebookPage.accessToken 
                );
            } else if (post.platform === 'google') {
                result = await googleService.createPost(
                    account.providerId,
                    account.accessToken,
                    {
                        message: post.content,
                        mediaUrls: post.mediaUrls,
                        callToAction: post.link ? {
                            actionType: 'LEARN_MORE',
                            url: post.link
                        } : undefined
                    }
                );
            }

            console.log(`Successfully published post ${post.id}`);

            
            await postsRepository.updatePostStatus(post.id, 'PUBLISHED');

        } catch (error: any) {
            console.error(`Failed to publish post ${post.id}:`, error);
            await postsRepository.updatePostStatus(post.id, 'FAILED', error.message || 'Unknown error');
        }
    }
}

export const schedulerService = new SchedulerService();