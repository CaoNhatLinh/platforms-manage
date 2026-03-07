import ProtectedRoute from './features/accounts/auth/ProtectedRoute';
import FacebookCallback from './pages/FacebookCallback';
import GoogleCallback from './pages/GoogleCallback';
import TikTokCallback from './pages/TikTokCallback';
import Accounts from './pages/Accounts';
import SocialCalendar from './pages/SocialCalendar';
import Insights from './pages/Insights';
import Library from './pages/Library';
import Login from './pages/Login';
import PostManagement from './pages/PostManagement';
import Settings from './pages/Settings';
import { calendarService, insightsService, postsService } from './services';

const socialRoutes = [
    { path: 'posts', Component: PostManagement, name: 'Posts' },
    { path: 'calendar', Component: SocialCalendar, name: 'Calendar' },
    { path: 'insights', Component: Insights, name: 'Insights' },
    { path: 'insights/:accountId', Component: Insights, name: 'Insights Account' },
    { path: 'insights/:accountId/:tab', Component: Insights, name: 'Insights Tab' },
    { path: 'accounts', Component: Accounts, name: 'Accounts' },
    { path: 'settings', Component: Settings, name: 'Settings' },
    { path: 'callback/facebook', Component: FacebookCallback, name: 'Facebook Callback' },
    { path: 'callback/google', Component: GoogleCallback, name: 'Google Callback' },
    { path: 'callback/tiktok', Component: TikTokCallback, name: 'TikTok Callback' },
];

const socialConfig = {
    name: 'Social Management',
    description: 'Manage social media posts, scheduling, and insights',
    icon: 'Share2',
    basePath: '/social',
    requiredPermissions: ['social:read', 'social:write'],
    version: '1.0.0',
};

const socialServices = {
    posts: postsService,
    calendar: calendarService,
    insights: insightsService,
};

export {
    Accounts,
    FacebookCallback,
    GoogleCallback,
    Insights,
    Library,
    Login,
    PostManagement,
    ProtectedRoute,
    Settings,
    SocialCalendar,
    TikTokCallback,
    socialConfig,
    socialRoutes,
    socialServices,
};

export default {
    routes: socialRoutes,
    config: socialConfig,
    services: socialServices,
};
