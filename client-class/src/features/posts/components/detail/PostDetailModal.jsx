/**
 * PostDetailModal - Modal hiển thị chi tiết bài post với insights
 * Hỗ trợ: FB Post, IG Post, FB/IG Reels, FB/IG Story, Scheduled Posts
 */

import { useEffect, useRef } from 'react';
import {
    X,
    ExternalLink,
    Edit3,
    Trash2,
    Calendar,
    AlertCircle,
    Facebook,
    Instagram
} from 'lucide-react';
import { usePostDetail } from '../../hooks/usePostDetail';
import MediaPreview from './MediaPreview';
import PostInfo from './PostInfo';
import EngagementMetrics from './EngagementMetrics';
import InsightsSection from './InsightsSection';
import PostDetailSkeleton from './PostDetailSkeleton';
import './PostDetailModal.css';

const PostDetailModal = ({
    postId,
    isOpen,
    onClose,
    onEdit,
    onDelete
}) => {
    const modalRef = useRef(null);
    const {
        data: post,
        loading,
        error,
        refetch,
        isScheduled,
        isReel,
        isStory,
        platform,
        hasInsights
    } = usePostDetail(postId, { enabled: isOpen });

    // Đóng modal khi click outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (modalRef.current && !modalRef.current.contains(e.target)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    // Đóng modal khi nhấn ESC
    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEsc);
        }

        return () => document.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Platform icon component
    const PlatformIcon = platform === 'instagram' ? Instagram : Facebook;
    const platformColor = platform === 'instagram'
        ? 'from-yellow-400 via-red-500 to-purple-500'
        : 'bg-blue-600';

    return (
        <div className="post-detail-overlay">
            <div
                ref={modalRef}
                className="post-detail-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="post-detail-title"
            >
                {/* Header */}
                <div className="post-detail-header">
                    <div className="post-detail-header-left">
                        <div className={`platform-badge ${platform === 'instagram' ? 'bg-gradient-to-r ' + platformColor : platformColor}`}>
                            <PlatformIcon size={14} className="text-white" />
                        </div>
                        <h2 id="post-detail-title" className="post-detail-title">
                            {isScheduled ? 'Scheduled Post' :
                                isStory ? 'Story Details' :
                                    isReel ? 'Reel Details' : 'Post Details'}
                        </h2>
                    </div>

                    <button
                        onClick={onClose}
                        className="post-detail-close-btn"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="post-detail-content">
                    {loading ? (
                        <PostDetailSkeleton />
                    ) : error ? (
                        <div className="post-detail-error">
                            <AlertCircle size={48} className="text-red-400" />
                            <p className="error-message">{error}</p>
                            <button
                                onClick={refetch}
                                className="retry-btn"
                            >
                                Try Again
                            </button>
                        </div>
                    ) : post ? (
                        <div className="post-detail-grid">
                            {/* Left: Media Preview */}
                            <div className="post-detail-media">
                                <MediaPreview
                                    mediaUrl={post.mediaUrl}
                                    mediaUrls={post.mediaUrls}
                                    thumbnailUrl={post.thumbnailUrl}
                                    mediaType={post.mediaType}
                                    isReel={isReel}
                                    isStory={isStory}
                                />
                            </div>

                            {/* Right: Info & Metrics */}
                            <div className="post-detail-info-section">
                                {/* Account & Content Info */}
                                <PostInfo
                                    account={post.account}
                                    content={post.content || post.caption}
                                    createdAt={post.createdAt}
                                    platform={platform}
                                    type={post.type}
                                />

                                {/* Scheduled Post Info */}
                                {isScheduled && post.scheduled && (
                                    <div className="scheduled-info-card">
                                        <div className="scheduled-badge">
                                            <Calendar size={16} />
                                            <span>Scheduled</span>
                                        </div>
                                        <p className="scheduled-time">
                                            {new Date(post.scheduled.scheduledTime).toLocaleString('vi-VN', {
                                                dateStyle: 'full',
                                                timeStyle: 'short'
                                            })}
                                        </p>
                                        <div className="target-platforms">
                                            {post.scheduled.targetPlatforms?.map(p => (
                                                <span key={p} className="platform-tag">
                                                    {p === 'facebook' ? <Facebook size={12} /> : <Instagram size={12} />}
                                                    {p}
                                                </span>
                                            ))}
                                        </div>
                                        <p className="no-insights-note">
                                            <AlertCircle size={14} />
                                            Insights will be available after publishing
                                        </p>
                                    </div>
                                )}

                                {/* Engagement Metrics (chỉ cho published posts) */}
                                {!isScheduled && post.engagement && (
                                    <EngagementMetrics
                                        engagement={post.engagement}
                                        platform={platform}
                                    />
                                )}

                                {/* Platform-Specific Insights */}
                                {!isScheduled && hasInsights && (
                                    <InsightsSection
                                        insights={post.insights}
                                        platform={platform}
                                        type={post.type}
                                        isReel={isReel}
                                        isStory={isStory}
                                    />
                                )}

                                {/* Story Warning */}
                                {isStory && !isScheduled && (
                                    <div className="story-warning">
                                        <AlertCircle size={14} />
                                        <span>Story insights are only available for 24 hours</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : null}
                </div>

                {/* Footer Actions */}
                {post && (
                    <div className="post-detail-footer">
                        <div className="footer-actions-left">
                            {post.permalinkUrl && (
                                <a
                                    href={post.permalinkUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="action-btn view-btn"
                                >
                                    <ExternalLink size={16} />
                                    <span>View on {platform === 'instagram' ? 'Instagram' : 'Facebook'}</span>
                                </a>
                            )}
                        </div>

                        <div className="footer-actions-right">
                            {isScheduled && onEdit && (
                                <button
                                    onClick={() => onEdit(post)}
                                    className="action-btn edit-btn"
                                >
                                    <Edit3 size={16} />
                                    <span>Edit</span>
                                </button>
                            )}

                            {onDelete && (
                                <button
                                    onClick={() => onDelete(post.id)}
                                    className="action-btn delete-btn"
                                >
                                    <Trash2 size={16} />
                                    <span>Delete</span>
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PostDetailModal;
