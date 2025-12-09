/**
 * InsightsSection - Hiển thị platform-specific insights
 * Render khác nhau tùy theo platform và loại post
 */

import {
    Eye,
    Users,
    MousePointer,
    TrendingUp,
    Play,
    Clock,
    Percent,
    ArrowRight,
    ArrowLeft,
    LogOut,
    MessageCircle,
    BarChart3,
    Activity
} from 'lucide-react';
import { formatNumber, formatWatchTime } from '../../services/postDetailService';

// Config metrics theo loại
const METRICS_CONFIG = {
    facebookPost: [
        { key: 'impressions', label: 'Impressions', icon: Eye, color: 'blue' },
        { key: 'reach', label: 'Reach', icon: Users, color: 'purple' },
        { key: 'clicks', label: 'Clicks', icon: MousePointer, color: 'cyan' },
        { key: 'engagedUsers', label: 'Engaged Users', icon: TrendingUp, color: 'green' }
    ],
    instagramPost: [
        { key: 'reach', label: 'Reach', icon: Users, color: 'purple' },
        { key: 'impressions', label: 'Impressions', icon: Eye, color: 'blue' },
        { key: 'engagement', label: 'Engagement', icon: Activity, color: 'green' },
        { key: 'saved', label: 'Saves', icon: Activity, color: 'amber' }
    ],
    reel: [
        { key: 'plays', label: 'Plays', icon: Play, color: 'rose' },
        { key: 'reach', label: 'Reach', icon: Users, color: 'purple' },
        { key: 'avgWatchTime', label: 'Avg Watch Time', icon: Clock, color: 'cyan', formatter: formatWatchTime },
        { key: 'totalInteractions', label: 'Interactions', icon: Activity, color: 'green' }
    ],
    story: [
        { key: 'impressions', label: 'Impressions', icon: Eye, color: 'blue' },
        { key: 'reach', label: 'Reach', icon: Users, color: 'purple' },
        { key: 'tapsForward', label: 'Taps Forward', icon: ArrowRight, color: 'green' },
        { key: 'tapsBack', label: 'Taps Back', icon: ArrowLeft, color: 'yellow' },
        { key: 'exits', label: 'Exits', icon: LogOut, color: 'red' },
        { key: 'replies', label: 'Replies', icon: MessageCircle, color: 'cyan' }
    ]
};

const COLOR_MAP = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-100' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-100' },
    cyan: { bg: 'bg-cyan-50', text: 'text-cyan-600', border: 'border-cyan-100' },
    green: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-100' },
    rose: { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-100' },
    yellow: { bg: 'bg-yellow-50', text: 'text-yellow-600', border: 'border-yellow-100' },
    red: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-100' }
};

const InsightsSection = ({ insights, platform, type, isReel, isStory }) => {
    if (!insights) return null;

    // Xác định config phù hợp
    let metricsConfig;
    if (isStory) {
        metricsConfig = METRICS_CONFIG.story;
    } else if (isReel) {
        metricsConfig = METRICS_CONFIG.reel;
    } else if (platform === 'instagram') {
        metricsConfig = METRICS_CONFIG.instagramPost;
    } else {
        metricsConfig = METRICS_CONFIG.facebookPost;
    }

    // Lọc metrics có giá trị
    const validMetrics = metricsConfig.filter(m =>
        insights[m.key] !== undefined && insights[m.key] !== null
    );

    if (validMetrics.length === 0) {
        return (
            <div className="no-insights-message">
                <BarChart3 size={24} className="text-slate-300" />
                <p>No insights available for this post</p>
            </div>
        );
    }

    return (
        <div className="insights-section">
            <h3 className="section-title">
                <BarChart3 size={16} className="text-slate-500" />
                <span>Insights</span>
            </h3>

            <div className={`insights-grid ${isStory ? 'story-grid' : ''}`}>
                {validMetrics.map(metric => {
                    const IconComponent = metric.icon;
                    const colors = COLOR_MAP[metric.color];
                    const value = metric.formatter
                        ? metric.formatter(insights[metric.key])
                        : formatNumber(insights[metric.key]);

                    return (
                        <div
                            key={metric.key}
                            className={`insight-card ${colors.bg} ${colors.border}`}
                        >
                            <div className={`insight-icon ${colors.bg}`}>
                                <IconComponent size={18} className={colors.text} />
                            </div>
                            <div className="insight-content">
                                <span className="insight-value">{value}</span>
                                <span className="insight-label">{metric.label}</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Facebook Reactions Breakdown */}
            {platform === 'facebook' && insights.reactions && (
                <ReactionsBreakdown reactions={insights.reactions} />
            )}

            <style jsx>{`
                .insights-section {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 14px;
                    padding: 18px;
                }

                .section-title {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 14px;
                    font-weight: 600;
                    color: #334155;
                    margin: 0 0 16px 0;
                }

                .insights-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 10px;
                }

                .insights-grid.story-grid {
                    grid-template-columns: repeat(3, 1fr);
                }

                @media (max-width: 500px) {
                    .insights-grid,
                    .insights-grid.story-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                .insight-card {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px;
                    border-radius: 10px;
                    border: 1px solid;
                    transition: transform 0.2s ease;
                }

                .insight-card:hover {
                    transform: scale(1.02);
                }

                .insight-icon {
                    width: 36px;
                    height: 36px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }

                .insight-content {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                    min-width: 0;
                }

                .insight-value {
                    font-size: 16px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .insight-label {
                    font-size: 11px;
                    font-weight: 500;
                    color: #64748b;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .no-insights-message {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 8px;
                    padding: 24px;
                    background: #f8fafc;
                    border-radius: 12px;
                    color: #94a3b8;
                    font-size: 13px;
                }
            `}</style>
        </div>
    );
};

// Sub-component cho Facebook Reactions
const ReactionsBreakdown = ({ reactions }) => {
    const reactionTypes = [
        { key: 'like', emoji: '👍', label: 'Like' },
        { key: 'love', emoji: '❤️', label: 'Love' },
        { key: 'wow', emoji: '😮', label: 'Wow' },
        { key: 'haha', emoji: '😂', label: 'Haha' },
        { key: 'sad', emoji: '😢', label: 'Sad' },
        { key: 'angry', emoji: '😠', label: 'Angry' }
    ];

    const total = Object.values(reactions).reduce((sum, val) => sum + (val || 0), 0);
    if (total === 0) return null;

    return (
        <div className="reactions-breakdown">
            <h4 className="reactions-title">Reactions Breakdown</h4>
            <div className="reactions-bar">
                {reactionTypes.map(type => {
                    const count = reactions[type.key] || 0;
                    const percent = total > 0 ? (count / total) * 100 : 0;
                    if (percent < 1) return null;

                    return (
                        <div
                            key={type.key}
                            className="reaction-segment"
                            style={{ width: `${percent}%` }}
                            title={`${type.label}: ${count} (${percent.toFixed(1)}%)`}
                        >
                            <span className="reaction-emoji">{type.emoji}</span>
                        </div>
                    );
                })}
            </div>
            <div className="reactions-legend">
                {reactionTypes.map(type => {
                    const count = reactions[type.key] || 0;
                    if (count === 0) return null;
                    return (
                        <div key={type.key} className="legend-item">
                            <span className="legend-emoji">{type.emoji}</span>
                            <span className="legend-count">{formatNumber(count)}</span>
                        </div>
                    );
                })}
            </div>

            <style jsx>{`
                .reactions-breakdown {
                    margin-top: 16px;
                    padding-top: 16px;
                    border-top: 1px solid #e2e8f0;
                }

                .reactions-title {
                    font-size: 12px;
                    font-weight: 600;
                    color: #64748b;
                    margin: 0 0 12px 0;
                }

                .reactions-bar {
                    display: flex;
                    height: 28px;
                    border-radius: 8px;
                    overflow: hidden;
                    background: #f1f5f9;
                }

                .reaction-segment {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-width: 28px;
                    background: linear-gradient(135deg, #e0e7ff, #ddd6fe);
                    cursor: help;
                    transition: transform 0.2s ease;
                }

                .reaction-segment:hover {
                    transform: scaleY(1.1);
                }

                .reaction-emoji {
                    font-size: 14px;
                }

                .reactions-legend {
                    display: flex;
                    gap: 12px;
                    margin-top: 10px;
                    flex-wrap: wrap;
                }

                .legend-item {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 12px;
                    color: #64748b;
                }

                .legend-emoji {
                    font-size: 12px;
                }

                .legend-count {
                    font-weight: 600;
                    color: #475569;
                }
            `}</style>
        </div>
    );
};

export default InsightsSection;
