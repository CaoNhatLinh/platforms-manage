/**
 * Account Group Constants
 *
 * Shared constants for account group UI components.
 * Separated from components to comply with react-refresh/only-export-components.
 */

/** Color options for group tags */
export const ACCOUNT_GROUP_COLORS = [
    '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
    '#EC4899', '#06B6D4', '#F97316', '#6366F1', '#14B8A6',
    '#84CC16', '#A855F7',
];

/** Max accounts per group (mirrors backend ACCOUNT_GROUP_CONSTRAINTS) */
export const MAX_ACCOUNTS_PER_GROUP = 50;

/** Default color for groups with no color set */
export const DEFAULT_GROUP_COLOR = '#94A3B8';
