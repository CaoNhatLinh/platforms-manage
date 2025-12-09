/**
 * EngagementMetrics - Hiển thị các metrics tương tác (Likes, Comments, Shares, Saves)
 */

import { Heart, MessageCircle, Share2, Bookmark, TrendingUp } from 'lucide-react';
import { formatNumber, calculateEngagementRate } from '../../services/postDetailService';

const EngagementMetrics = ({ engagement, platform, reach }) => {
    if (!engagement) return null;

    const engagementRate = calculateEngagementRate(engagement, reach);

    const metrics = [
        {
            key: 'likes',
            label: 'Likes',
            value: engagement.likes || 0,
            icon: Heart,
            iconColor: 'text-rose-500',
            bgColor: 'bg-rose-50'
        },
        {
            key: 'comments',
            label: 'Comments',
            value: engagement.comments || 0,
            icon: MessageCircle,
            iconColor: 'text-blue-500',
            bgColor: 'bg-blue-50'
        },
        {
            key: 'shares',
            label: 'Shares',
            value: engagement.shares || 0,
            icon: Share2,
            iconColor: 'text-emerald-500',
            bgColor: 'bg-emerald-50'
        },
        // Saves chỉ có trên Instagram
        ...(platform === 'instagram' ? [{
            key: 'saves',
            label: 'Saves',
            value: engagement.saves || 0,
            icon: Bookmark,
            iconColor: 'text-amber-500',
            bgColor: 'bg-amber-50'
        }] : [])
    ];

    return (
        <div className="engagement-metrics">
            <h3 className="section-title">
                <TrendingUp size={16} className="text-slate-500" />
                <span>Engagement</span>
                {engagementRate && (
                    <span className="engagement-rate">{engagementRate}% rate</span>
                )}
            </h3>

            <div className="metrics-grid">
                {metrics.map(metric => {
                    const IconComponent = metric.icon;
                    return (
                        <div key={metric.key} className="metric-card">
                            <div className={`metric-icon ${metric.bgColor}`}>
                                <IconComponent size={18} className={metric.iconColor} />
                            </div>
                            <div className="metric-content">
                                <span className="metric-value">
                                    {formatNumber(metric.value)}
                                </span>
                                <span className="metric-label">{metric.label}</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <style jsx>{`
                .engagement-metrics {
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

                .engagement-rate {
                    margin-left: auto;
                    font-size: 12px;
                    font-weight: 500;
                    color: #10b981;
                    background: #ecfdf5;
                    padding: 2px 8px;
                    border-radius: 20px;
                }

                .metrics-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 12px;
                }

                @media (min-width: 500px) {
                    .metrics-grid {
                        grid-template-columns: repeat(4, 1fr);
                    }
                }

                .metric-card {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 10px;
                    padding: 14px 12px;
                    background: #f8fafc;
                    border-radius: 12px;
                    transition: all 0.2s ease;
                }

                .metric-card:hover {
                    background: #f1f5f9;
                    transform: translateY(-2px);
                }

                .metric-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .metric-content {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 2px;
                }

                .metric-value {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .metric-label {
                    font-size: 11px;
                    font-weight: 500;
                    color: #64748b;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
            `}</style>
        </div>
    );
};

export default EngagementMetrics;
