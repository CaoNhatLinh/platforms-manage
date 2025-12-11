/**
 * PageInsights - Dashboard that displays insights for Facebook Fanpages
 * Route: /accounts/:accountId
 * Features: Tabs, Period selector, Trend charts, Top Performing Posts
 * 
 * Architecture: Class component with HOC wrapper for React Router v6 compatibility
 * - Uses componentDidMount, componentDidUpdate for lifecycle management
 * - Implements lazy loading for tab-based data fetching
 * - HOC wrapper injects useParams and useNavigate as props
 */

import React, { Component } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
    ArrowLeft,
    Users,
    Eye,
    TrendingUp,
    TrendingDown,
    Play,
    FileText,
    AlertCircle,
    BarChart2,
    Heart,
    MessageCircle,
    Share2,
    MoreHorizontal,
    Layers,
    Image as PhotoIcon,
    Video as VideoIcon,
    Link as LinkIcon,
    X,
    ChevronRight,
    ChevronLeft,
    Clock,
    Navigation
} from "lucide-react";
import insightsService from "@/common/services/insightsService";
import { apiClient } from "@/features/auth/services/authService";
import PostCard from "@/features/posts/components/PostCard";

// Period options
const PERIODS = [
    { value: "day", label: "Today" },
    { value: "week", label: "7 days" },
    { value: "days_28", label: "28 days" },
];

// Tab options
const TABS = [
    { id: "overview", label: "Overview" },
    { id: "posts", label: "Posts" },
    { id: "stories", label: "Stories" },
    { id: "audience", label: "Audience" },
];

// Skeleton Components
const HeaderSkeleton = () => (
    <div className="flex flex-col md:flex-row items-start md:items-center gap-6 mb-6 pb-6 border-b border-slate-200 animate-pulse">
        <div className="w-[100px] h-10 bg-slate-200 rounded-lg"></div>
        <div className="flex items-center gap-4 flex-1">
            <div className="w-14 h-14 rounded-full bg-slate-200 flex-shrink-0"></div>
            <div className="flex flex-col gap-2">
                <div className="w-[180px] h-6 bg-slate-200 rounded"></div>
                <div className="w-[120px] h-4 bg-slate-200 rounded"></div>
            </div>
        </div>
        <div className="w-[140px] h-11 bg-slate-200 rounded-lg ml-auto"></div>
    </div>
);

const MetricCardSkeleton = () => (
    <div className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
        <div className="w-20 h-8 bg-slate-200 rounded mb-2"></div>
        <div className="w-[100px] h-4 bg-slate-200 rounded"></div>
    </div>
);

const MetricsGridSkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
    </div>
);

const ChartSkeleton = () => (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-6 animate-pulse">
        <div className="h-[200px] bg-slate-200 rounded-lg w-full"></div>
    </div>
);

const TopPostsSkeleton = () => (
    <div className="mb-6 animate-pulse">
        <div className="w-[180px] h-6 bg-slate-200 rounded mb-4"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 p-3 bg-white border border-slate-200 rounded-xl">
                    <div className="w-20 h-20 bg-slate-200 rounded-lg flex-shrink-0"></div>
                    <div className="flex-1 flex flex-col gap-2">
                        <div className="w-[80%] h-4 bg-slate-200 rounded"></div>
                        <div className="w-[60%] h-3.5 bg-slate-200 rounded"></div>
                    </div>
                </div>
            ))}
        </div>
    </div>
);

// Trend Indicator Component
const TrendIndicator = ({ value, isPositive }) => {
    if (value === undefined || value === null) return null;

    const Icon = isPositive ? TrendingUp : TrendingDown;
    const colorClass = isPositive ? "text-emerald-500 bg-emerald-50" : "text-red-500 bg-red-50";

    return (
        <span className={`inline-flex items-center gap-1 text-[13px] font-semibold px-2 py-0.5 rounded-xl ${colorClass}`}>
            <Icon size={14} />
            {isPositive ? "+" : ""}
            {value}%
        </span>
    );
};

// Metric Card Component
const MetricCard = ({ value, label, trend, loading }) => {
    if (loading) return <MetricCardSkeleton />;

    const isPositive = trend >= 0;

    return (
        <div className="bg-white border border-slate-200 rounded-xl p-5 transition-all duration-200 hover:shadow-lg">
            <div className="flex items-center gap-2.5 mb-1">
                <span className="text-[32px] font-bold text-slate-800 leading-none">{value}</span>
                {trend !== undefined && (
                    <TrendIndicator value={Math.abs(trend)} isPositive={isPositive} />
                )}
            </div>
            <span className="text-sm text-slate-500">{label}</span>
        </div>
    );
};

// Recharts implementation
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
} from "recharts";

// Colors for pie chart - gradient-friendly palette
const PIE_COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#06b6d4"];

// Type icons mapping
const TYPE_ICONS = {
    Text: FileText,
    Photo: PhotoIcon,
    Video: VideoIcon,
    Link: LinkIcon,
    Other: Layers,
};

// Format number utility (defined outside for access by child components)
const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    if (!num) return "0";
    return num.toLocaleString();
};

// Story Lightbox Component (Updated: Light Theme & Simple UI)
const StoryLightbox = ({ story, onClose }) => {
    if (!story) return null;

    const isVideo = story.mediaType === "video" || story.mediaType === "VIDEO" || story.media_product_type === "STORY";
    // Determine source: prioritize full_picture (which we mapped to best available source)
    const mediaSource = story.full_picture;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-200">
            {/* Close Button */}
            <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50 cursor-pointer border-none"
            >
                <X size={24} />
            </button>

            <div className="flex flex-col md:flex-row w-full h-full max-w-7xl mx-auto overflow-hidden">
                {/* Media Section (Left/Center) */}
                <div className="flex-1 flex items-center justify-center p-4 relative">
                    {isVideo ? (
                        <div className="aspect-[9/16] h-[90vh] max-w-full rounded-xl overflow-hidden shadow-2xl">
                            <video
                                src={mediaSource}
                                className="w-full h-full object-cover"
                                controls
                                autoPlay
                                loop
                            />
                        </div>
                    ) : (
                        <div className="h-[90vh] max-w-full flex items-center justify-center">
                            <img
                                src={mediaSource}
                                alt="Story Content"
                                className="max-h-full max-w-full object-contain rounded-xl shadow-2xl"
                            />
                        </div>
                    )}
                </div>

                {/* Insights Section (Right Sidebar) - White Theme */}
                <div className="w-full md:w-[350px] bg-white border-l border-slate-100 flex flex-col h-[40vh] md:h-full overflow-y-auto">
                    <div className="p-6">
                        {/* Header */}
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-bold text-lg">
                                {story.accountName?.charAt(0) || "P"}
                            </div>
                            <div>
                                <h3 className="text-slate-800 font-semibold text-sm">{story.accountName || "Your Story"}</h3>
                                <div className="flex items-center gap-2 text-slate-500 text-xs mt-0.5">
                                    <Clock size={12} />
                                    {story.created_time ? new Date(story.created_time).toLocaleString('vi-VN') : 'Unknown Date'}
                                </div>
                            </div>
                        </div>

                        {/* Main Metrics */}
                        <div className="mb-8">
                            <h4 className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-4">Hiệu suất</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <p className="text-3xl font-bold text-slate-800 tracking-tight mb-1">
                                        {formatNumber(story.insights?.views || story.insights?.impressions || 0)}
                                    </p>
                                    <p className="text-slate-500 text-xs font-medium">Lượt xem</p>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <p className="text-3xl font-bold text-slate-800 tracking-tight mb-1">
                                        {formatNumber(story.insights?.reach || 0)}
                                    </p>
                                    <p className="text-slate-500 text-xs font-medium">Tiếp cận</p>
                                </div>
                            </div>

                            {/* Total Interactions Bar */}
                            <div className="mt-6 pt-6 border-t border-slate-100">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-medium text-slate-600">Tổng tương tác</span>
                                    <span className="text-lg font-bold text-slate-800">{story.insights?.interactions || 0}</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                    <div className="bg-blue-500 h-full rounded-full" style={{ width: '100%' }}></div>
                                </div>
                            </div>
                        </div>

                        {/* Interaction Details */}
                        <div>
                            <h4 className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-4">Chi tiết</h4>
                            <div className="space-y-2">
                                <div className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                                    <div className="flex items-center gap-3 text-slate-700">
                                        <div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center text-rose-500">
                                            <Heart size={16} fill="currentColor" className="text-rose-500" />
                                        </div>
                                        <span className="text-sm font-medium">Cảm xúc</span>
                                    </div>
                                    <span className="text-slate-800 font-bold">{story.insights?.reactions || 0}</span>
                                </div>

                                <div className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                                    <div className="flex items-center gap-3 text-slate-700">
                                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
                                            <MessageCircle size={16} />
                                        </div>
                                        <span className="text-sm font-medium">Phản hồi</span>
                                    </div>
                                    <span className="text-slate-800 font-bold">{story.insights?.replies || 0}</span>
                                </div>

                                <div className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                                    <div className="flex items-center gap-3 text-slate-700">
                                        <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-500">
                                            <Share2 size={16} />
                                        </div>
                                        <span className="text-sm font-medium">Chia sẻ</span>
                                    </div>
                                    <span className="text-slate-800 font-bold">{story.insights?.shares || 0}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Post Type Pie Chart - Enhanced UI
const PostTypePieChart = ({ data, loading }) => {
    if (loading) {
        return (
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 h-[320px] animate-pulse">
                <div className="h-5 w-[150px] bg-slate-200 rounded mb-4"></div>
                <div className="flex gap-6">
                    <div className="w-[160px] h-[160px] rounded-full bg-slate-200"></div>
                    <div className="flex-1 space-y-2">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="h-8 bg-slate-200 rounded-lg"></div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (!data || data.length === 0) {
        return (
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 text-center text-slate-400">
                <Layers size={40} className="mx-auto mb-3 opacity-50" />
                <p>No posts data available</p>
            </div>
        );
    }

    // Compute total number of posts
    const total = data.reduce((sum, item) => sum + item.value, 0);

    // Render custom legend inline
    const renderLegendItems = () =>
        data.map((item, index) => {
            const Icon = TYPE_ICONS[item.name] || Layers;
            const percentage = total > 0 ? Math.round((item.value / total) * 100) : 0;
            const color = PIE_COLORS[index % PIE_COLORS.length];

            return (
                <div
                    key={item.name}
                    className="flex items-center gap-3 p-2.5 bg-white rounded-xl shadow-sm border border-slate-100 transition-all duration-200"
                >
                    <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${color}15` }}
                    >
                        <Icon size={16} style={{ color: color }} />
                    </div>
                    <div className="flex-1">
                        <div className="text-[13px] font-semibold text-slate-800">
                            {item.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                            {item.value} posts
                        </div>
                    </div>
                    <div
                        className="text-sm font-bold"
                        style={{ color: color }}
                    >
                        {percentage}%
                    </div>
                </div>
            );
        });

    return (
        <div className="bg-gradient-to-br from-white to-slate-50 rounded-2xl p-6 shadow-sm border border-slate-200">
            <h4 className="text-[15px] font-semibold text-slate-700 mb-5 flex items-center gap-2">
                <Layers size={18} className="text-indigo-500" />
                Post Breakdown
            </h4>

            <div className="flex flex-col sm:flex-row gap-6 items-center">
                {/* Pie Chart with center label */}
                <div className="relative w-[160px] h-[160px] flex-shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={45}
                                outerRadius={70}
                                paddingAngle={3}
                                dataKey="value"
                                stroke="none"
                            >
                                {data.map((entry, index) => (
                                    <Cell
                                        key={index}
                                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                                        style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.1))" }}
                                    />
                                ))}
                            </Pie>
                            <Tooltip
                                formatter={(value, name) => [`${value} bài`, name]}
                                contentStyle={{
                                    borderRadius: 10,
                                    border: "none",
                                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                                    padding: "8px 12px",
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    {/* Center label */}
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
                        <div className="text-[22px] font-bold text-slate-800">{total}</div>
                        <div className="text-[11px] text-slate-400">Posts</div>
                    </div>
                </div>

                {/* Custom Legend inline */}
                <div className="flex flex-col gap-2 flex-1 w-full">
                    {renderLegendItems()}
                </div>
            </div>
        </div>
    );
};

// Video Analytics Cards Section
const VideoAnalyticsSection = ({ data, loading, formatNumber }) => {
    if (loading) return <MetricsGridSkeleton />;

    return (
        <div className="mb-6">
            <h3 className="text-base font-semibold text-slate-800 mb-4">
                Video Analytics
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200">
                    <div className="flex items-center gap-2.5 mb-1">
                        <span className="text-[32px] font-bold text-slate-800 leading-none">
                            {formatNumber(data?.totalViews || 0)}
                        </span>
                    </div>
                    <span className="text-sm text-slate-500">Lượt xem video</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200">
                    <div className="flex items-center gap-2.5 mb-1">
                        <span className="text-[32px] font-bold text-slate-800 leading-none">
                            {formatNumber(data?.uniqueViewers || 0)}
                        </span>
                    </div>
                    <span className="text-sm text-slate-500">Người xem unique</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200">
                    <div className="flex items-center gap-2.5 mb-1">
                        <span className="text-[32px] font-bold text-slate-800 leading-none">
                            {formatNumber(data?.views30s || 0)}
                        </span>
                    </div>
                    <span className="text-sm text-slate-500">Xem 30s+</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200">
                    <div className="flex items-center gap-2.5 mb-1">
                        <span className="text-[32px] font-bold text-slate-800 leading-none">{data?.completionRate || 0}%</span>
                    </div>
                    <span className="text-sm text-slate-500">Tỷ lệ hoàn thành</span>
                </div>
            </div>
        </div>
    );
};

// Audience Growth Chart
const AudienceGrowthChart = ({ data, loading }) => {
    if (loading) return <ChartSkeleton />;

    if (!data?.dailyData || data.dailyData.length === 0) {
        return (
            <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6 flex items-center justify-center min-h-[200px] text-slate-400">
                <p>No tracking data available</p>
            </div>
        );
    }

    return (
        <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-semibold text-slate-800">
                    Follower Growth
                </h3>
                <div className="flex gap-4">
                    <span className="text-emerald-500 text-sm">
                        +{data.newFollowers || 0} new
                    </span>
                    <span className="text-red-500 text-sm">
                        -{data.unfollows || 0} unfollows
                    </span>
                    <span className={`text-sm font-semibold ${data.netGrowth >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                        Net: {data.netGrowth >= 0 ? "+" : ""}
                        {data.netGrowth || 0}
                    </span>
                </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={data.dailyData}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                        <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#e2e8f0"
                        />
                        <XAxis
                            dataKey="date"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "#64748b", fontSize: 11 }}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "#64748b", fontSize: 12 }}
                        />
                        <Tooltip
                            contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0" }}
                            formatter={(value, name) => [
                                value,
                                name === "adds"
                                    ? "New followers"
                                    : name === "removes"
                                        ? "Unfollows"
                                        : "Net",
                            ]}
                        />
                        <Bar dataKey="adds" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="removes" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

const TrendChart = ({ data, loading }) => {
    if (loading) return <ChartSkeleton />;

    const chartData =
        data && data.length > 0
            ? data.map((d) => ({
                day: d.date || d.day,
                value: d.value || 0,
            }))
            : [];

    if (chartData.length === 0) {
        return (
            <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6 flex items-center justify-center min-h-[200px] text-slate-400">
                <p>No chart data available</p>
            </div>
        );
    }

    return (
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                    <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                    />
                    <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                        dy={10}
                    />
                    <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: "#fff",
                            borderRadius: "8px",
                            border: "1px solid #e2e8f0",
                            boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                        }}
                        itemStyle={{ color: "#1e293b", fontWeight: 600 }}
                        formatter={(value) => [value, "Interactions"]}
                    />
                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke="#3b82f6"
                        fillOpacity={1}
                        fill="url(#colorValue)"
                        strokeWidth={2}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};

// Top Post Card Component
const TopPostCard = ({ post }) => {
    const thumbnail =
        post.thumbnailUrl || post.media?.[0]?.url || "/placeholder-image.jpg";

    return (
        <div className="flex gap-3 p-3 bg-white border border-slate-200 rounded-xl transition-all duration-200 hover:shadow-lg">
            <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 relative">
                <img src={thumbnail} alt="" className="w-full h-full object-cover" />
                {post.mediaType === "VIDEO" && (
                    <div className="absolute bottom-1 right-1 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center text-white">
                        <Play size={12} />
                    </div>
                )}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-[13px] text-slate-700 mb-2 leading-snug line-clamp-2 h-10">
                    {post.content?.slice(0, 60) || "Post"}...
                </p>
                <div className="flex gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                        <Heart size={12} /> {post.engagement?.totalReactions || 0}
                    </span>
                    <span className="flex items-center gap-1">
                        <MessageCircle size={12} /> {post.engagement?.totalComments || 0}
                    </span>
                    <span className="flex items-center gap-1">
                        <Share2 size={12} /> {post.engagement?.totalShares || 0}
                    </span>
                </div>
            </div>
            <button className="p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded bg-transparent border-none cursor-pointer self-start">
                <MoreHorizontal size={16} />
            </button>
        </div>
    );
};

class PageInsightsClass extends Component {
    constructor(props) {
        super(props);
        this.state = {
            pageInfo: null,
            platform: null, // 'facebook' | 'instagram'
            metrics: null,
            topPosts: [],
            activeTab: "overview",
            selectedPeriod: "days_28",
            selectedStory: null,
            pageLoading: true,
            metricsLoading: true,
            postsLoading: true,
            videoAnalytics: null,
            videoLoading: true,
            audienceGrowth: null,
            audienceLoading: true,
            postDistribution: null,
            distributionLoading: true,
            allPosts: [],
            allPostsLoading: false,
            stories: [],
            storiesLoading: false,
            error: null,
            loadedTabs: {
                overview: false,
                posts: false,
                stories: false,
                audience: false,
            },
            // Instagram-specific
            recentMedia: [],
            demographics: null,
        };
    }

    componentDidMount() {
        this.fetchPageInfo();
    }

    componentDidUpdate(prevProps, prevState) {
        const { params } = this.props;
        const accountId = params?.accountId;

        // If accountId changed, refetch page info
        if (prevProps.params?.accountId !== accountId) {
            this.fetchPageInfo();
        }

        // Tab-based lazy loading
        if (prevState.activeTab !== this.state.activeTab || prevState.selectedPeriod !== this.state.selectedPeriod) {
            this.handleTabChange();
        }

        // Fetch top posts when overview tab is active
        if (prevState.activeTab !== this.state.activeTab && this.state.activeTab === "overview") {
            this.fetchTopPosts();
        }

        // Fetch all posts when posts tab is active
        if (
            (prevState.activeTab !== this.state.activeTab && this.state.activeTab === "posts") ||
            (this.state.activeTab === "posts" && prevState.selectedPeriod !== this.state.selectedPeriod)
        ) {
            this.fetchAllPosts();
        }

        // Fetch stories when stories tab is active
        if (prevState.activeTab !== this.state.activeTab && this.state.activeTab === "stories") {
            this.fetchStories();
        }
    }

    getDateRange = (period) => {
        const now = new Date();
        let startDate = new Date();
        if (period === "day") startDate.setDate(now.getDate() - 1);
        else if (period === "week") startDate.setDate(now.getDate() - 7);
        else startDate.setDate(now.getDate() - 28);
        return { startDate: startDate.toISOString(), endDate: now.toISOString() };
    };

    fetchPageInfo = async () => {
        const accountId = this.props.params?.accountId;
        if (!accountId) return;

        try {
            this.setState({ pageLoading: true });
            const result = await insightsService.getPageOverview(accountId);
            const pageData = result.data;

            // Detect platform from account provider
            const providerType = pageData?.account?.provider || 'facebook_page';
            const platform = providerType.startsWith('instagram') ? 'instagram' : 'facebook';

            this.setState({
                pageInfo: pageData,
                platform,
                error: null,
                // Instagram-specific data
                recentMedia: pageData?.recentMedia || [],
                demographics: pageData?.demographics || null
            });

            // Load initial data based on platform
            this.loadInitialData();
        } catch (err) {
            console.error("Failed to fetch page info:", err);
            this.setState({ error: err.response?.data?.error || "Failed to load page information" });
        } finally {
            this.setState({ pageLoading: false });
        }
    };

    // Load data ban đầu cho tab overview - gọi song song để hiển thị progressive
    loadInitialData = () => {
        const { selectedPeriod, activeTab } = this.state;

        if (activeTab === "overview") {
            // Gọi song song các API để UI hiển thị từng phần khi API xong
            this.fetchMetrics(selectedPeriod);
            this.fetchVideoAnalytics(selectedPeriod);
            this.fetchAudienceGrowth(selectedPeriod);
            this.fetchPostDistribution();
            this.fetchTopPosts();
        }
    };

    fetchMetrics = async (period) => {
        const accountId = this.props.params?.accountId;
        if (!accountId) return;

        try {
            this.setState({ metricsLoading: true });
            const result = await insightsService.getPageInsights(accountId, period);
            this.setState({ metrics: result.data });
        } catch (err) {
            console.error("Failed to fetch metrics:", err);
        } finally {
            this.setState({ metricsLoading: false });
        }
    };

    fetchVideoAnalytics = async (period) => {
        const accountId = this.props.params?.accountId;
        if (!accountId) return;
        try {
            this.setState({ videoLoading: true });
            const result = await insightsService.getVideoAnalytics(accountId, period);
            this.setState({ videoAnalytics: result.data });
        } catch (err) {
            console.error("Failed to fetch video analytics:", err);
        } finally {
            this.setState({ videoLoading: false });
        }
    };

    fetchAudienceGrowth = async (period) => {
        const accountId = this.props.params?.accountId;
        if (!accountId) return;
        try {
            this.setState({ audienceLoading: true });
            const result = await insightsService.getAudienceGrowth(accountId, period);
            this.setState({ audienceGrowth: result.data });
        } catch (err) {
            console.error("Failed to fetch audience growth:", err);
        } finally {
            this.setState({ audienceLoading: false });
        }
    };

    fetchPostDistribution = async () => {
        const accountId = this.props.params?.accountId;
        if (!accountId) return;
        try {
            this.setState({ distributionLoading: true });
            const result = await insightsService.getPostDistribution(accountId);
            this.setState({ postDistribution: result.data?.distribution || [] });
        } catch (err) {
            console.error("Failed to fetch post distribution:", err);
        } finally {
            this.setState({ distributionLoading: false });
        }
    };

    handleTabChange = () => {
        const { activeTab, selectedPeriod, loadedTabs } = this.state;

        if (activeTab === "overview") {
            this.fetchMetrics(selectedPeriod);
            this.fetchVideoAnalytics(selectedPeriod);

            if (!loadedTabs.overview) {
                this.fetchPostDistribution();
                this.setState((prevState) => ({
                    loadedTabs: { ...prevState.loadedTabs, overview: true },
                }));
            }
        }

        if (activeTab === "audience" || activeTab === "overview") {
            this.fetchAudienceGrowth(selectedPeriod);
        }
    };

    fetchTopPosts = async () => {
        const accountId = this.props.params?.accountId;
        if (!accountId) return;

        try {
            this.setState({ postsLoading: true });
            const response = await apiClient.get(
                `/api/posts?accountId=${accountId}&limit=3&sortBy=engagement`
            );
            this.setState({ topPosts: response.data?.data?.posts || response.data?.data || [] });
        } catch (err) {
            console.error("Failed to fetch top posts:", err);
        } finally {
            this.setState({ postsLoading: false });
        }
    };

    fetchAllPosts = async () => {
        const accountId = this.props.params?.accountId;
        if (!accountId || this.state.activeTab !== "posts") return;

        try {
            this.setState({ allPostsLoading: true });
            const { startDate } = this.getDateRange(this.state.selectedPeriod);
            const response = await apiClient.get(
                `/api/posts?accountId=${accountId}&limit=50&status=published&startDate=${encodeURIComponent(
                    startDate
                )}`
            );

            const postsArray = Array.isArray(response.data?.data)
                ? response.data.data
                : (response.data?.data?.posts || []);

            const mappedPosts = postsArray.map((post) => ({
                ...post,
                full_picture:
                    post.full_picture ||
                    post.picture ||
                    post.thumbnailUrl ||
                    post.mediaUrls?.[0] ||
                    post.mediaUrl ||
                    post.attachments?.data?.[0]?.media?.image?.src,
                message: post.content,
                caption: post.content,
                pageName: post.account?.name || post.accountName,
                created_time: post.createdAt,
                permalink_url: post.link,
                permalink: post.link,
                like_count: post.like_count || post.engagement?.reactions || post.engagement?.totalReactions || 0,
                comments_count: post.comments_count || post.engagement?.comments || post.engagement?.totalComments || 0,
                shares_count: post.shares_count || post.engagement?.shares || post.engagement?.totalShares || 0,
                media_type:
                    post.mediaType?.toUpperCase() ||
                    post.platformSpecific?.media_type,
                media_product_type: post.isReel
                    ? "REELS"
                    : post.platformSpecific?.media_product_type,
                status_type: post.platformSpecific?.status_type,
            }));

            this.setState({ allPosts: mappedPosts });
        } catch (err) {
            console.error("Failed to fetch all posts:", err);
        } finally {
            this.setState({ allPostsLoading: false });
        }
    };

    fetchStories = async () => {
        const accountId = this.props.params?.accountId;
        if (!accountId || this.state.activeTab !== "stories") return;

        try {
            this.setState({ storiesLoading: true });

            const response = await apiClient.get(
                `/api/stories?accountId=${accountId}`
            );
            const storiesData = response.data?.data || [];

            const mappedStories = storiesData.map((story) => {
                let displayImage = story.thumbnail_url;

                if (!displayImage) {
                    if (story.media?.[0]?.thumbnailUrl) {
                        displayImage = story.media[0].thumbnailUrl;
                    } else if (story.media?.[0]?.type === 'image' && story.media[0].url) {
                        displayImage = story.media[0].url;
                    } else if (story.mediaType === 'image' && story.source) {
                        displayImage = story.source;
                    }
                }

                return {
                    id: story.id,
                    full_picture: displayImage,
                    source: story.source || story.media?.[0]?.url,
                    message: "",
                    mediaType: story.mediaType,
                    created_time: story.timestamp,
                    platform: story.platform,
                    accountName: story.accountName,
                    status: story.status,
                    insights: story.insights,
                    link: story.link,
                };
            });

            this.setState({
                stories: mappedStories,
                loadedTabs: { ...this.state.loadedTabs, stories: true },
            });
        } catch (err) {
            console.error("Failed to fetch stories:", err);
        } finally {
            this.setState({ storiesLoading: false });
        }
    };

    getPeriodLabel = () => {
        const period = PERIODS.find((p) => p.value === this.state.selectedPeriod);
        return period ? period.label : "28 ngày";
    };

    /**
     * Get tabs based on platform
     */
    getTabs = () => {
        const { platform } = this.state;

        if (platform === 'instagram') {
            return [
                { id: "overview", label: "Overview" },
                { id: "posts", label: "Media" },
                { id: "audience", label: "Audience" }
            ];
        }

        // Facebook tabs (default)
        return TABS;
    };

    /**
     * Get metric label based on platform
     */
    getMetricLabel = (label) => {
        const { platform } = this.state;

        if (platform === 'instagram') {
            if (label === 'Page Likes' || label === 'Followers') return 'Followers';
            if (label === 'Reach') return 'Accounts Reached';
            if (label === 'Impressions') return 'Impressions';
            if (label === 'Profile Views') return 'Profile Views';
        }

        return label;
    };

    /**
     * Render Instagram media grid (Posts/Media tab)
     */
    renderInstagramMediaGrid = () => {
        const { recentMedia } = this.state;

        if (!recentMedia || recentMedia.length === 0) {
            return (
                <div className="text-center py-12 text-slate-500">
                    <PhotoIcon size={48} className="mx-auto mb-3 opacity-50" />
                    <p>No media available</p>
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {recentMedia.map(media => (
                    <div
                        key={media.id}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                    >
                        {/* Media Thumbnail */}
                        <div className="aspect-square bg-slate-100 relative">
                            <img
                                src={media.thumbnailUrl || media.mediaUrl}
                                alt={media.caption?.substring(0, 50) || 'Instagram media'}
                                className="w-full h-full object-cover"
                                loading="lazy"
                            />
                            {media.mediaType === 'VIDEO' && (
                                <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                                    <Play className="w-3 h-3" />
                                    Video
                                </div>
                            )}
                            {media.mediaType === 'CAROUSEL_ALBUM' && (
                                <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                                    <Layers className="w-3 h-3" />
                                    Album
                                </div>
                            )}
                            {media.mediaType === 'REELS' && (
                                <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                                    <Play className="w-3 h-3" />
                                    Reel
                                </div>
                            )}
                        </div>

                        {/* Insights Summary */}
                        <div className="p-3">
                            <p className="text-xs text-slate-500 mb-2">
                                {new Date(media.timestamp).toLocaleDateString()}
                            </p>
                            {media.caption && (
                                <p className="text-sm text-slate-700 mb-3 line-clamp-2">
                                    {media.caption}
                                </p>
                            )}
                            <div className="grid grid-cols-3 gap-2 text-center">
                                <div>
                                    <div className="text-lg font-semibold text-slate-900">
                                        {formatNumber(media.insights?.likes || 0)}
                                    </div>
                                    <div className="text-xs text-slate-500">Likes</div>
                                </div>
                                <div>
                                    <div className="text-lg font-semibold text-slate-900">
                                        {formatNumber(media.insights?.comments || 0)}
                                    </div>
                                    <div className="text-xs text-slate-500">Comments</div>
                                </div>
                                <div>
                                    <div className="text-lg font-semibold text-slate-900">
                                        {formatNumber(media.insights?.reach || 0)}
                                    </div>
                                    <div className="text-xs text-slate-500">Reach</div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    /**
     * Parse Instagram gender/age data for chart
     */
    parseGenderAgeData = (genderAgeData) => {
        const result = {};

        Object.entries(genderAgeData || {}).forEach(([key, value]) => {
            const [gender, ageGroup] = key.split('.');
            if (!result[ageGroup]) {
                result[ageGroup] = { ageGroup, male: 0, female: 0 };
            }
            result[ageGroup][gender === 'M' ? 'male' : 'female'] = value;
        });

        return Object.values(result).sort((a, b) =>
            a.ageGroup.localeCompare(b.ageGroup)
        );
    };

    /**
     * Render Instagram audience demographics
     */
    renderInstagramAudience = () => {
        const { demographics, pageInfo } = this.state;

        // Check if account has enough followers
        const followersCount = pageInfo?.accountInfo?.followersCount || pageInfo?.followers || 0;

        if (followersCount < 100) {
            return (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-semibold text-yellow-900 mb-1">
                                Audience Insights Unavailable
                            </h3>
                            <p className="text-yellow-800">
                                Audience demographics require at least 100 followers. Your account currently has {followersCount} followers.
                            </p>
                        </div>
                    </div>
                </div>
            );
        }

        if (!demographics) {
            return (
                <div className="text-center py-12 text-slate-500">
                    <Users size={48} className="mx-auto mb-3 opacity-50" />
                    <p>No audience data available</p>
                </div>
            );
        }

        return (
            <>
                {/* Gender & Age Distribution */}
                {demographics.genderAge && (
                    <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
                        <h3 className="font-semibold text-slate-900 mb-4">Gender & Age Distribution</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={this.parseGenderAgeData(demographics.genderAge)}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="ageGroup" stroke="#64748b" />
                                <YAxis stroke="#64748b" />
                                <Tooltip />
                                <Bar dataKey="male" fill="#3b82f6" name="Male" />
                                <Bar dataKey="female" fill="#ec4899" name="Female" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* Top Countries */}
                {demographics.country && demographics.country.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
                        <h3 className="font-semibold text-slate-900 mb-4">Top Countries</h3>
                        <div className="space-y-3">
                            {demographics.country.slice(0, 10).map(({ country, value }) => {
                                const maxValue = demographics.country[0].value;
                                const percentage = (value / maxValue) * 100;
                                return (
                                    <div key={country} className="flex items-center justify-between">
                                        <span className="text-slate-700 font-medium">{country}</span>
                                        <div className="flex items-center gap-3 flex-1 max-w-xs ml-4">
                                            <div className="w-full bg-slate-200 rounded-full h-2">
                                                <div
                                                    className="bg-blue-600 h-2 rounded-full transition-all"
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </div>
                                            <span className="text-sm font-semibold text-slate-900 w-12 text-right">
                                                {value}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Top Cities */}
                {demographics.city && demographics.city.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
                        <h3 className="font-semibold text-slate-900 mb-4">Top Cities</h3>
                        <div className="space-y-3">
                            {demographics.city.slice(0, 10).map(({ city, value }) => {
                                const maxValue = demographics.city[0].value;
                                const percentage = (value / maxValue) * 100;
                                return (
                                    <div key={city} className="flex items-center justify-between">
                                        <span className="text-slate-700 font-medium">{city}</span>
                                        <div className="flex items-center gap-3 flex-1 max-w-xs ml-4">
                                            <div className="w-full bg-slate-200 rounded-full h-2">
                                                <div
                                                    className="bg-purple-600 h-2 rounded-full transition-all"
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </div>
                                            <span className="text-sm font-semibold text-slate-900 w-12 text-right">
                                                {value}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </>
        );
    };

    /**
     * Render Instagram-specific charts and detailed insights
     */
    renderInstagramCharts = () => {
        const { metrics, pageInfo } = this.state;
        const chartData = pageInfo?.chartData?.followerGrowth || metrics?.chartData?.followerGrowth || [];

        // DEBUG: Log để xem data
        console.log('[PageInsights] metrics:', metrics);
        console.log('[PageInsights] pageInfo:', pageInfo);
        console.log('[PageInsights] metrics?.engagement:', metrics?.engagement);
        console.log('[PageInsights] pageInfo?.engagement:', pageInfo?.engagement);

        // Get detailed data from metrics
        const engagement = metrics?.engagement || pageInfo?.engagement;
        const contentBreakdown = metrics?.contentBreakdown || pageInfo?.contentBreakdown;
        const audienceBreakdown = metrics?.audienceBreakdown || pageInfo?.audienceBreakdown;
        const bestPostingTimes = metrics?.bestPostingTimes || pageInfo?.bestPostingTimes || [];

        console.log('[PageInsights] Final engagement:', engagement);

        return (
            <>
                {/* Engagement Metrics Grid */}
                {engagement && (
                    <div className="mb-6">
                        <h3 className="text-base font-semibold text-slate-800 mb-4">
                            Engagement ({this.getPeriodLabel()})
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center hover:shadow-lg transition-all">
                                <div className="text-2xl font-bold text-slate-800">{formatNumber(engagement.total)}</div>
                                <div className="text-xs text-slate-500">Total</div>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center hover:shadow-lg transition-all">
                                <div className="text-2xl font-bold text-rose-500">{formatNumber(engagement.likes)}</div>
                                <div className="text-xs text-slate-500 flex items-center justify-center gap-1">
                                    <Heart size={12} /> Likes
                                </div>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center hover:shadow-lg transition-all">
                                <div className="text-2xl font-bold text-blue-500">{formatNumber(engagement.comments)}</div>
                                <div className="text-xs text-slate-500 flex items-center justify-center gap-1">
                                    <MessageCircle size={12} /> Comments
                                </div>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center hover:shadow-lg transition-all">
                                <div className="text-2xl font-bold text-green-500">{formatNumber(engagement.shares)}</div>
                                <div className="text-xs text-slate-500 flex items-center justify-center gap-1">
                                    <Share2 size={12} /> Shares
                                </div>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center hover:shadow-lg transition-all">
                                <div className="text-2xl font-bold text-purple-500">{formatNumber(engagement.saves)}</div>
                                <div className="text-xs text-slate-500">Saves</div>
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-4 text-center hover:shadow-lg transition-all">
                                <div className="text-2xl font-bold text-amber-500">{formatNumber(engagement.replies)}</div>
                                <div className="text-xs text-slate-500">Replies</div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Content Breakdown by Type */}
                {contentBreakdown && (
                    <div className="mb-6">
                        <h3 className="text-base font-semibold text-slate-800 mb-4">
                            Content Performance by Type
                        </h3>
                        <div className="bg-white border border-slate-200 rounded-xl p-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* FEED */}
                                <div className="border-l-4 border-blue-500 pl-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <PhotoIcon size={20} className="text-blue-500" />
                                        <span className="font-semibold text-slate-800">Feed Posts</span>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Reach</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.FEED?.reach || 0)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Views</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.FEED?.views || 0)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Interactions</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.FEED?.interactions || 0)}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* REELS */}
                                <div className="border-l-4 border-pink-500 pl-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Play size={20} className="text-pink-500" />
                                        <span className="font-semibold text-slate-800">Reels</span>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Reach</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.REELS?.reach || 0)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Views</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.REELS?.views || 0)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Interactions</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.REELS?.interactions || 0)}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* STORY */}
                                <div className="border-l-4 border-amber-500 pl-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Clock size={20} className="text-amber-500" />
                                        <span className="font-semibold text-slate-800">Stories</span>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Reach</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.STORY?.reach || 0)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Views</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.STORY?.views || 0)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">Interactions</span>
                                            <span className="font-semibold">{formatNumber(contentBreakdown.STORY?.interactions || 0)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Audience Reach - Followers vs Non-Followers */}
                {audienceBreakdown && (audienceBreakdown.followers?.reach > 0 || audienceBreakdown.nonFollowers?.reach > 0) && (
                    <div className="mb-6">
                        <h3 className="text-base font-semibold text-slate-800 mb-4">
                            Audience Reach Breakdown
                        </h3>
                        <div className="bg-white border border-slate-200 rounded-xl p-6">
                            <div className="flex items-center gap-6 flex-wrap">
                                <div className="flex-1 min-w-[200px]">
                                    <ResponsiveContainer width="100%" height={180}>
                                        <PieChart>
                                            <Pie
                                                data={[
                                                    { name: 'Followers', value: audienceBreakdown.followers?.reach || 0 },
                                                    { name: 'Non-Followers', value: audienceBreakdown.nonFollowers?.reach || 0 }
                                                ]}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={40}
                                                outerRadius={70}
                                                paddingAngle={3}
                                                dataKey="value"
                                            >
                                                <Cell fill="#8b5cf6" />
                                                <Cell fill="#06b6d4" />
                                            </Pie>
                                            <Tooltip formatter={(value) => formatNumber(value)} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-4 h-4 rounded-full bg-violet-500"></div>
                                        <div>
                                            <div className="font-semibold text-slate-800">
                                                {formatNumber(audienceBreakdown.followers?.reach || 0)}
                                            </div>
                                            <div className="text-xs text-slate-500">Followers reached</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="w-4 h-4 rounded-full bg-cyan-500"></div>
                                        <div>
                                            <div className="font-semibold text-slate-800">
                                                {formatNumber(audienceBreakdown.nonFollowers?.reach || 0)}
                                            </div>
                                            <div className="text-xs text-slate-500">Non-followers reached</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Best Posting Times */}
                {bestPostingTimes && bestPostingTimes.length > 0 && (
                    <div className="mb-6">
                        <h3 className="text-base font-semibold text-slate-800 mb-4">
                            Best Times to Post
                        </h3>
                        <div className="bg-white border border-slate-200 rounded-xl p-6">
                            <ResponsiveContainer width="100%" height={200}>
                                <BarChart data={bestPostingTimes.slice(0, 12).sort((a, b) => a.hour - b.hour)}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis
                                        dataKey="hour"
                                        stroke="#64748b"
                                        tickFormatter={(hour) => `${hour}:00`}
                                    />
                                    <YAxis stroke="#64748b" />
                                    <Tooltip
                                        formatter={(value) => [formatNumber(value), 'Online Followers']}
                                        labelFormatter={(hour) => `${hour}:00`}
                                    />
                                    <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                            <p className="text-xs text-slate-500 mt-3 text-center">
                                Shows when your followers are most active online
                            </p>
                        </div>
                    </div>
                )}

                {/* Follower Growth Chart */}
                {chartData.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-6">
                        <h3 className="font-semibold text-slate-900 mb-4">Follower Growth</h3>
                        <ResponsiveContainer width="100%" height={250}>
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorFollowers" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="date" stroke="#64748b" />
                                <YAxis stroke="#64748b" />
                                <Tooltip />
                                <Area
                                    type="monotone"
                                    dataKey="value"
                                    stroke="#8b5cf6"
                                    strokeWidth={2}
                                    fill="url(#colorFollowers)"
                                    name="Followers"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </>
        );
    };

    render() {
        const {
            pageInfo,
            metrics,
            topPosts,
            activeTab,
            selectedPeriod,
            selectedStory,
            pageLoading,
            metricsLoading,
            postsLoading,
            videoAnalytics,
            videoLoading,
            audienceGrowth,
            audienceLoading,
            postDistribution,
            distributionLoading,
            allPosts,
            allPostsLoading,
            stories,
            storiesLoading,
            error,
        } = this.state;

        const { navigate, params } = this.props;
        const accountId = params?.accountId;

        if (error && !pageInfo) {
            return (
                <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-red-500">
                    <AlertCircle size={48} />
                    <p>{error}</p>
                    <button
                        onClick={() => navigate("/accounts")}
                        className="mt-4 px-5 py-2.5 bg-blue-500 text-white border-none rounded-lg cursor-pointer font-medium hover:bg-blue-600 transition-colors"
                    >
                        Back to Accounts
                    </button>
                </div>
            );
        }

        return (
            <div className="max-w-[1200px] mx-auto p-6 relative">
                {/* Lightbox for Story */}
                {selectedStory && (
                    <StoryLightbox story={selectedStory} onClose={() => this.setState({ selectedStory: null })} />
                )}            {/* Header */}
                {pageLoading ? (
                    <HeaderSkeleton />
                ) : (
                    <div className="flex flex-col md:flex-row items-start md:items-center gap-6 mb-6 pb-6 border-b border-slate-200">
                        <button
                            onClick={() => navigate("/accounts")}
                            className="flex items-center gap-2 px-4 py-2 bg-slate-100 border-none rounded-lg text-slate-600 cursor-pointer font-medium transition-all hover:bg-slate-200"
                        >
                            <ArrowLeft size={20} />
                            <span>Back</span>
                        </button>

                        <div className="flex items-center gap-4 flex-1">
                            {pageInfo?.picture && (
                                <img
                                    src={pageInfo.picture}
                                    alt={pageInfo.name}
                                    className="w-14 h-14 rounded-full object-cover border-[3px] border-slate-200 flex-shrink-0"
                                />
                            )}
                            <div className="page-name-group">
                                <h1 className="text-2xl font-bold text-slate-800 mb-1 leading-tight">{pageInfo?.name || "Page Insights"}</h1>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500 text-white rounded-full text-[13px] font-medium">
                                    <Users size={14} />
                                    {formatNumber(pageInfo?.followers)} followers
                                </span>
                            </div>
                        </div>

                        <div className="flex gap-3 w-full md:w-auto">
                            <Link
                                to={`/accounts/${accountId}/posts`}
                                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl font-semibold no-underline border-none cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-500/30 w-full md:w-auto"
                            >
                                <FileText size={18} />
                                <span>View Post</span>
                            </Link>
                        </div>
                    </div>
                )}

                {/* Tabs */}
                <div className="flex gap-1 mb-6 border-b border-slate-200 overflow-x-auto">
                    {this.getTabs().map((tab) => (
                        <button
                            key={tab.id}
                            className={`px-5 py-3 bg-transparent border-0 border-b-2 text-sm font-medium cursor-pointer transition-all whitespace-nowrap ${activeTab === tab.id
                                ? "text-blue-500 border-blue-500"
                                : "text-slate-500 border-transparent hover:text-slate-700"
                                }`}
                            onClick={() => this.setState({ activeTab: tab.id })}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Global Period Selector (One source of truth now) */}
                <div className="flex gap-2 mb-6 w-full sm:w-auto">
                    {PERIODS.map((period) => (
                        <button
                            key={period.value}
                            className={`px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-500 cursor-pointer transition-all flex-1 sm:flex-none text-center hover:bg-slate-200
                ${selectedPeriod === period.value ? "!bg-slate-800 !text-white !border-slate-800" : ""}
                ${metricsLoading ? "opacity-50 cursor-not-allowed" : ""}
            `}
                            onClick={() => this.setState({ selectedPeriod: period.value })}
                            disabled={metricsLoading}
                        >
                            {period.label}
                        </button>
                    ))}
                </div>

                {/* Overview Tab Content */}
                {activeTab === "overview" && (
                    <>
                        {/* Metrics Grid */}
                        {metricsLoading ? (
                            <MetricsGridSkeleton />
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                                {this.state.platform === 'instagram' ? (
                                    <>
                                        <MetricCard
                                            value={formatNumber(pageInfo?.accountInfo?.followersCount || pageInfo?.followers || 0)}
                                            label={this.getMetricLabel('Followers')}
                                        />
                                        <MetricCard
                                            value={formatNumber(metrics?.impressions)}
                                            label={this.getMetricLabel('Impressions')}
                                            trend={metrics?.trends?.impressions}
                                        />
                                        <MetricCard
                                            value={formatNumber(metrics?.reach)}
                                            label={this.getMetricLabel('Reach')}
                                            trend={metrics?.trends?.reach}
                                        />
                                        <MetricCard
                                            value={formatNumber(metrics?.profileViews)}
                                            label={this.getMetricLabel('Profile Views')}
                                            trend={metrics?.trends?.profileViews}
                                        />
                                    </>
                                ) : (
                                    <>
                                        <MetricCard
                                            value={formatNumber(metrics?.reach)}
                                            label={`Tiếp cận (${this.getPeriodLabel()})`}
                                            trend={metrics?.trends?.reach}
                                        />
                                        <MetricCard
                                            value={formatNumber(metrics?.engagement)}
                                            label={`Tương tác (${this.getPeriodLabel()})`}
                                            trend={metrics?.trends?.engagement}
                                        />
                                        <MetricCard
                                            value={formatNumber(pageInfo?.followers || 0)}
                                            label="Followers"
                                        />
                                        <MetricCard
                                            value={
                                                audienceGrowth?.netGrowth >= 0
                                                    ? `+${audienceGrowth?.netGrowth || 0}`
                                                    : audienceGrowth?.netGrowth || 0
                                            }
                                            label={`Growth (${this.getPeriodLabel()})`}
                                            trend={
                                                audienceGrowth?.netGrowth >= 0
                                                    ? audienceGrowth?.netGrowth
                                                    : undefined
                                            }
                                        />
                                    </>
                                )}
                            </div>
                        )}

                        {/* Instagram-specific charts or Facebook charts */}
                        {this.state.platform === 'instagram' ? (
                            this.renderInstagramCharts()
                        ) : (
                            <>
                                {/* Trend Chart */}
                                <TrendChart data={metrics?.chartData} loading={metricsLoading} />

                                {/* Video Analytics Section */}
                                <VideoAnalyticsSection
                                    data={videoAnalytics}
                                    loading={videoLoading}
                                    formatNumber={formatNumber}
                                />

                                {/* Audience Growth Chart */}
                                <AudienceGrowthChart
                                    data={audienceGrowth}
                                    loading={audienceLoading}
                                />

                                {/* Post Distribution Pie Chart */}
                                <div className="mt-6">
                                    <h3 className="text-base font-semibold text-slate-800 mb-4">
                                        Phân loại bài viết
                                    </h3>
                                    <PostTypePieChart
                                        data={postDistribution}
                                        loading={distributionLoading}
                                    />
                                </div>
                            </>
                        )}

                        {/* Top Performing Posts */}
                        {postsLoading ? (
                            <TopPostsSkeleton />
                        ) : topPosts.length > 0 ? (
                            <div className="mb-6">
                                <h3 className="text-lg font-semibold text-slate-800 mb-4">Top Posts</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {topPosts.map((post) => (
                                        <TopPostCard key={post.id} post={post} />
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </>
                )}

                {/* Posts/Media Tab */}
                {activeTab === "posts" && (
                    <div className="posts-tab-content">
                        {this.state.platform === 'instagram' ? (
                            <>
                                {/* Instagram Media Grid */}
                                <div className="flex justify-between items-center mb-5">
                                    <h3 className="text-lg font-semibold text-slate-800 m-0">
                                        Recent Media
                                    </h3>
                                    <span className="bg-slate-50 text-slate-800 px-3 py-1.5 rounded-lg text-sm font-semibold">
                                        {this.state.recentMedia?.length || 0} media
                                    </span>
                                </div>
                                {this.renderInstagramMediaGrid()}
                            </>
                        ) : (
                            <>
                                {/* Facebook Posts - existing code */}
                                <div className="flex justify-between items-center mb-5 flex-wrap gap-3">
                                    <div className="flex items-center gap-4">
                                        <h3 className="text-lg font-semibold text-slate-800 m-0">
                                            Posts ({this.getPeriodLabel()})
                                        </h3>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="bg-slate-50 text-slate-800 px-3 py-1.5 rounded-lg text-sm font-semibold">
                                            {allPosts.length} posts
                                        </span>
                                        <Link
                                            to={`/posts?accountId=${accountId}&name=${encodeURIComponent(
                                                pageInfo?.name || "Page"
                                            )}`}
                                            className="px-4 py-2 bg-white text-black border-2 border-black rounded-lg no-underline text-sm font-semibold hover:bg-black hover:text-white hover:border-red-600 transition-all flex items-center gap-2"
                                            title="View all posts"
                                        >
                                            <span className="inline-block w-2 h-2 rounded-full bg-red-600 mr-1" aria-hidden></span>
                                            View all
                                        </Link>
                                    </div>
                                </div>

                                {allPostsLoading ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                        {[1, 2, 3, 4, 5, 6].map((i) => (
                                            <div
                                                key={i}
                                                className="h-[320px] bg-slate-100 rounded-xl animate-pulse"
                                            />
                                        ))}
                                    </div>
                                ) : allPosts.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                        {allPosts.map((post) => (
                                            <PostCard key={post.id} post={post} />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center p-10 text-slate-500 bg-slate-50 rounded-xl">
                                        <FileText size={48} className="mx-auto mb-4 opacity-50" />
                                        <p>
                                            No posts in the last {this.getPeriodLabel()}
                                        </p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* Stories Tab */}
                {activeTab === "stories" && (
                    <div className="stories-tab-content">
                        <h3 className="text-lg font-semibold text-slate-800 mb-4">
                            Stories ({stories.length})
                        </h3>
                        {storiesLoading ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                {[1, 2, 3, 4, 5, 6].map((i) => (
                                    <div
                                        key={i}
                                        className="h-[280px] bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl animate-pulse"
                                    />
                                ))}
                            </div>
                        ) : stories.length > 0 ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                {stories.map((story) => (
                                    <div
                                        key={story.id}
                                        onClick={() => this.setState({ selectedStory: story })}
                                        className="rounded-xl overflow-hidden bg-slate-800 relative aspect-[9/16] cursor-pointer transition-transform duration-200 hover:scale-[1.02] hover:shadow-lg group"
                                    >
                                        {story.full_picture ? (
                                            <img
                                                src={story.full_picture}
                                                alt="Story"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500 to-violet-500">
                                                <Play
                                                    size={40}
                                                    className="text-white opacity-80"
                                                />
                                            </div>
                                        )}

                                        {/* Status badge - Top left */}
                                        <div className="absolute top-2 left-2 flex gap-1.5 flex-wrap">
                                            {story.status && (
                                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold text-white backdrop-blur-sm
                        ${story.status === "ARCHIVED" ? "bg-slate-500/90" : "bg-green-500/90"}
                      `}>
                                                    {story.status === "ARCHIVED" ? "Archived" : "Visible"}
                                                </span>
                                            )}
                                        </div>

                                        {/* Hover Overlay */}
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <div className="bg-white/20 backdrop-blur-md p-3 rounded-full">
                                                <Eye size={24} className="text-white" />
                                            </div>
                                        </div>

                                        {/* Bottom overlay with minimal info */}
                                        <div className="absolute bottom-0 left-0 right-0 pt-10 pb-3 px-3 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Eye size={12} className="text-emerald-400" />
                                                <span className="text-white text-xs font-bold">
                                                    {formatNumber(story.insights?.views || story.insights?.impressions || 0)}
                                                </span>
                                            </div>
                                            <p className="text-white/70 text-[10px]">
                                                {story.created_time
                                                    ? new Date(story.created_time).toLocaleDateString(
                                                        "vi-VN"
                                                    )
                                                    : ""}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-16 px-6 text-slate-500 bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl border-2 border-dashed border-slate-200">
                                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500/20 to-violet-500/20 flex items-center justify-center mx-auto mb-4">
                                    <Play size={32} className="text-indigo-500" />
                                </div>
                                <p className="font-semibold text-slate-700 mb-2 text-base">
                                    No stories available
                                </p>
                                <p className="text-sm max-w-[300px] mx-auto">
                                    Stories will automatically disappear after 24 hours. Create a new story to attract
                                    followers!
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Audience Tab */}
                {activeTab === "audience" && (
                    <div className="audience-tab-content">
                        {this.state.platform === 'instagram' ? (
                            <>
                                {/* Instagram Audience Demographics */}
                                <h3 className="text-lg font-semibold text-slate-800 mb-4">
                                    Audience Demographics
                                </h3>
                                {this.renderInstagramAudience()}
                            </>
                        ) : (
                            <>
                                {/* Facebook Audience - existing code */}
                                <h3 className="text-lg font-semibold text-slate-800 mb-4">
                                    Audience & Growth
                                </h3>

                                {/* Followers summary cards */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                                    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200">
                                        <div className="flex items-center gap-2.5 mb-1">
                                            <span className="text-[32px] font-bold text-slate-800 leading-none">
                                                {formatNumber(pageInfo?.followers || 0)}
                                            </span>
                                        </div>
                                        <span className="text-sm text-slate-500">Total followers</span>
                                    </div>
                                    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200">
                                        <div className="flex items-center gap-2.5 mb-1">
                                            <span className="text-[32px] font-bold text-emerald-500 leading-none">
                                                +{audienceGrowth?.newFollowers || 0}
                                            </span>
                                        </div>
                                        <span className="text-sm text-slate-500">
                                            New followers ({this.getPeriodLabel()})
                                        </span>
                                    </div>
                                    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200">
                                        <div className="flex items-center gap-2.5 mb-1">
                                            <span className="text-[32px] font-bold text-red-500 leading-none">
                                                -{audienceGrowth?.unfollows || 0}
                                            </span>
                                        </div>
                                        <span className="text-sm text-slate-500">
                                            Unfollows ({this.getPeriodLabel()})
                                        </span>
                                    </div>
                                    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-lg transition-all duration-200">
                                        <div className="flex items-center gap-2.5 mb-1">
                                            <span
                                                className={`text-[32px] font-bold leading-none ${audienceGrowth?.netGrowth >= 0 ? "text-emerald-500" : "text-red-500"}`}
                                            >
                                                {audienceGrowth?.netGrowth >= 0 ? "+" : ""}
                                                {audienceGrowth?.netGrowth || 0}
                                            </span>
                                        </div>
                                        <span className="text-sm text-slate-500">Tăng trưởng ròng</span>
                                    </div>
                                </div>

                                <AudienceGrowthChart
                                    data={audienceGrowth}
                                    loading={audienceLoading}
                                />
                            </>
                        )}
                    </div>
                )}
            </div>
        );
    }
}

// HOC wrapper to inject React Router hooks
const PageInsights = (props) => {
    const params = useParams();
    const navigate = useNavigate();
    return <PageInsightsClass {...props} params={params} navigate={navigate} />;
};

export default PageInsights;

