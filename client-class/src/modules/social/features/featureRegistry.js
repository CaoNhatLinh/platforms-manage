export const featureRegistry = {
    approval: {
        componentsPath: 'src/modules/social/components/approval',
        barrelPath: 'src/modules/social/components/approval/index.js',
        componentGroups: ['feature-root', 'panels', 'toolbar', 'modals', 'preview', 'items', 'chat', 'utils'],
        services: ['approvalService'],
        utils: ['chatSocketManager'],
    },
    accounts: {
        componentsPath: 'src/modules/social/components/account',
        barrelPath: 'src/modules/social/components/account/index.js',
        services: ['accountService', 'accountHealthService', 'accountGroupsService'],
        utils: ['accountUtils', 'facebookOAuth', 'googleOAuth', 'tiktokOAuth'],
    },
    insights: {
        componentsPath: 'src/modules/social/components/insights',
        barrelPath: 'src/modules/social/components/insights/index.js',
        services: ['insightsService'],
        utils: ['insightsPlatformConfig'],
    },
    content: {
        componentsPath: 'src/modules/social/components/library',
        barrelPath: 'src/modules/social/components/library/index.js',
        componentGroups: ['feature-root', 'panels', 'toolbar', 'modals', 'preview', 'items', 'utils'],
        services: ['mediaLibraryService', 'captionTemplateService', 'hashtagService'],
        utils: ['mediaUtils', 'mediaProcessor'],
    },
};

export default featureRegistry;
