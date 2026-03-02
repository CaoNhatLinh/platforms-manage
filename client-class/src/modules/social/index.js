import Posts from '@/modules/social/pages/Posts';
import PostManagement from '@/modules/social/pages/PostManagement';
import Approval from '@/modules/social/pages/Approval';
import Calendar from '@/modules/social/pages/Calendar';
import InsightsDashboard from '@/modules/social/pages/InsightsDashboard';
import Accounts from '@/modules/social/pages/Accounts';
import Settings from '@/modules/social/pages/Settings';
import FacebookCallback from '@/modules/social/features/auth/pages/FacebookCallback';
import GoogleCallback from '@/modules/social/features/auth/pages/GoogleCallback';
import TikTokCallback from '@/modules/social/features/auth/pages/TikTokCallback';
import Login from '@/modules/social/pages/Login';
import Library from '@/modules/social/pages/Library';

import ProtectedRoute from '@/modules/social/features/auth/components/ProtectedRoute';

export {
    Posts,
    PostManagement,
    Calendar,
    InsightsDashboard,
    Accounts,
    Settings,
    FacebookCallback,
    GoogleCallback,
    TikTokCallback,
    Login,
    Library,
    ProtectedRoute
};

import { postsService } from '@/shared/services/postsService';
import { calendarService } from '@/shared/services/calendarService';
import insightsService from '@/shared/services/insightsService';


export const socialRoutes = [
    { path: 'posts', Component: Posts, name: 'Posts' },
    { path: 'calendar', Component: Calendar, name: 'Calendar' },
    { path: 'insights', Component: InsightsDashboard, name: 'Insights' },
    { path: 'insights/:accountId', Component: InsightsDashboard, name: 'Insights Account' },
    { path: 'insights/:accountId/:tab', Component: InsightsDashboard, name: 'Insights Tab' },
    { path: 'accounts', Component: Accounts, name: 'Accounts' },
    { path: 'settings', Component: Settings, name: 'Settings' },
    { path: 'callback/facebook', Component: FacebookCallback, name: 'Facebook Callback' },
    { path: 'callback/google', Component: GoogleCallback, name: 'Google Callback' },
    { path: 'callback/tiktok', Component: TikTokCallback, name: 'TikTok Callback' },
];

export const socialConfig = {
    name: 'Social Management',
    description: 'Manage social media posts, scheduling, and insights',
    icon: 'Share2',
    basePath: '/social',
    requiredPermissions: ['social:read', 'social:write'],
    version: '1.0.0',
};


export const socialServices = {
    posts: postsService,
    calendar: calendarService,
    insights: insightsService,
};

export default {
    routes: socialRoutes,
    config: socialConfig,
    services: socialServices,
};
