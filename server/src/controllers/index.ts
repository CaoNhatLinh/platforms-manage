/**
 * Controllers Index
 * Re-export all controller modules
 * 
 * TODO: Migrate to features/ structure:
 * - controllers/features/posts/
 * - controllers/features/stories/
 * - controllers/features/accounts/
 * - controllers/features/ai/
 * - controllers/features/calendar/
 * - controllers/features/user/
 */

// Posts controllers
export { postsController } from './posts/posts.controller';
export { draftsController } from './posts/drafts.controller';
export { scheduledPostsController } from './posts/scheduledPosts.controller';
export { facebookPostsController } from './posts/facebook.posts.controller';
export { bulkReelsController } from './posts/bulkReels.controller';

// Main controllers
export { storiesController } from './stories.controller';
export { calendarController } from './calendar.controller';
export { socialAccountsController } from './socialAccounts.controller';
export { userController } from './user.controller';
export { aiController } from './ai.controller';
export { verifyAuth } from './auth.controller';
export { facebookController } from './facebook.controller';
export { soundsController } from './sounds.controller';
