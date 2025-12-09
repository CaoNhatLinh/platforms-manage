/**
 * PostDetailSkeleton - Loading skeleton cho Post Detail Modal
 */

const PostDetailSkeleton = () => {
    return (
        <div className="skeleton-container">
            <div className="skeleton-grid">
                {/* Left: Media skeleton */}
                <div className="skeleton-media">
                    <div className="skeleton-box media-box shimmer"></div>
                </div>

                {/* Right: Info skeleton */}
                <div className="skeleton-info">
                    {/* Account header */}
                    <div className="skeleton-card">
                        <div className="skeleton-header">
                            <div className="skeleton-avatar shimmer"></div>
                            <div className="skeleton-text-group">
                                <div className="skeleton-box text-long shimmer"></div>
                                <div className="skeleton-box text-short shimmer"></div>
                            </div>
                        </div>
                        <div className="skeleton-content">
                            <div className="skeleton-box text-full shimmer"></div>
                            <div className="skeleton-box text-full shimmer"></div>
                            <div className="skeleton-box text-medium shimmer"></div>
                        </div>
                    </div>

                    {/* Engagement metrics */}
                    <div className="skeleton-card">
                        <div className="skeleton-box text-short shimmer" style={{ marginBottom: '16px' }}></div>
                        <div className="skeleton-metrics">
                            <div className="skeleton-metric shimmer"></div>
                            <div className="skeleton-metric shimmer"></div>
                            <div className="skeleton-metric shimmer"></div>
                            <div className="skeleton-metric shimmer"></div>
                        </div>
                    </div>

                    {/* Insights */}
                    <div className="skeleton-card">
                        <div className="skeleton-box text-short shimmer" style={{ marginBottom: '16px' }}></div>
                        <div className="skeleton-insights">
                            <div className="skeleton-insight shimmer"></div>
                            <div className="skeleton-insight shimmer"></div>
                            <div className="skeleton-insight shimmer"></div>
                            <div className="skeleton-insight shimmer"></div>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .skeleton-container {
                    width: 100%;
                }

                .skeleton-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 32px;
                }

                @media (max-width: 768px) {
                    .skeleton-grid {
                        grid-template-columns: 1fr;
                        gap: 20px;
                    }
                }

                .skeleton-media {
                    border-radius: 16px;
                    overflow: hidden;
                }

                .media-box {
                    aspect-ratio: 1 / 1;
                    background: #e2e8f0;
                    border-radius: 16px;
                }

                .skeleton-info {
                    display: flex;
                    flex-direction: column;
                    gap: 20px;
                }

                .skeleton-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 14px;
                    padding: 18px;
                }

                .skeleton-header {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-bottom: 16px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .skeleton-avatar {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    background: #e2e8f0;
                    flex-shrink: 0;
                }

                .skeleton-text-group {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .skeleton-box {
                    border-radius: 6px;
                    background: #e2e8f0;
                }

                .text-long {
                    height: 14px;
                    width: 60%;
                }

                .text-short {
                    height: 12px;
                    width: 40%;
                }

                .text-full {
                    height: 12px;
                    width: 100%;
                    margin-bottom: 8px;
                }

                .text-medium {
                    height: 12px;
                    width: 70%;
                }

                .skeleton-content {
                    margin-top: 8px;
                }

                .skeleton-metrics {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 12px;
                }

                @media (max-width: 500px) {
                    .skeleton-metrics {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                .skeleton-metric {
                    height: 80px;
                    background: #f1f5f9;
                    border-radius: 12px;
                }

                .skeleton-insights {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 10px;
                }

                .skeleton-insight {
                    height: 64px;
                    background: #f1f5f9;
                    border-radius: 10px;
                }

                /* Shimmer animation */
                .shimmer {
                    position: relative;
                    overflow: hidden;
                }

                .shimmer::after {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: -100%;
                    width: 100%;
                    height: 100%;
                    background: linear-gradient(
                        90deg,
                        transparent,
                        rgba(255, 255, 255, 0.4),
                        transparent
                    );
                    animation: shimmer 1.5s infinite;
                }

                @keyframes shimmer {
                    0% {
                        left: -100%;
                    }
                    100% {
                        left: 100%;
                    }
                }
            `}</style>
        </div>
    );
};

export default PostDetailSkeleton;
