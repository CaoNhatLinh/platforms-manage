/**
 * Insights Page Constants
 * Configuration for PageInsights dashboard
 */

import { FileText, Image as PhotoIcon, Video as VideoIcon, Link as LinkIcon, Layers } from "lucide-react";

// Period options for insights filtering
export const INSIGHTS_PERIODS = [
    { value: "day", label: "Today" },
    { value: "week", label: "7 Days" },
    { value: "days_28", label: "28 Days" },
];

// Tab options for insights dashboard
export const INSIGHTS_TABS = [
    { id: "overview", label: "Overview" },
    { id: "posts", label: "Posts" },
    { id: "stories", label: "Stories" },
    { id: "audience", label: "Audience" },
];

// Colors for pie chart - gradient-friendly palette
export const CHART_COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#06b6d4"];

// Type icons mapping for post types
export const POST_TYPE_ICONS = {
    Text: FileText,
    Photo: PhotoIcon,
    Video: VideoIcon,
    Link: LinkIcon,
    Other: Layers,
};
