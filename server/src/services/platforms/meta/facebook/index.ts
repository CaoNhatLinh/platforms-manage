import { facebookPageService } from './pages.service';
import { facebookPostService } from './posts.service';
import { facebookMediaService } from './media.service';
import { facebookInsightsService } from './insights.service';
import { facebookStoriesService } from './stories.service';
import { facebookReelsService } from './reels.service';

export const facebookService = {
    ...facebookPageService,
    ...facebookPostService,
    ...facebookMediaService,
    ...facebookInsightsService,
    ...facebookStoriesService,
    ...facebookReelsService
};

// Re-export individual services cho granular imports
export { facebookPageService } from './pages.service';
export { facebookPostService } from './posts.service';
export { facebookMediaService } from './media.service';
export { facebookInsightsService } from './insights.service';
export { facebookStoriesService } from './stories.service';
export { facebookReelsService, reelsService } from './reels.service';
