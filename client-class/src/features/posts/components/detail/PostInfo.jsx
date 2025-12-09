/**
 * PostInfo - Hiển thị thông tin account và nội dung bài post
 */

import { useState } from 'react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
    Facebook,
    Instagram,
    ChevronDown,
    ChevronUp,
    Clock,
    Video,
    Image as ImageIcon,
    Layers,
    FileText
} from 'lucide-react';

const PostInfo = ({ account, content, createdAt, platform, type }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    // Xác định có cần truncate không (> 150 ký tự)
    const shouldTruncate = content && content.length > 150;
    const displayContent = shouldTruncate && !isExpanded
        ? content.substring(0, 150) + '...'
        : content;

    // Format ngày
    const formattedDate = createdAt
        ? format(new Date(createdAt), "EEEE, dd 'tháng' MM, yyyy 'lúc' HH:mm", { locale: vi })
        : null;

    // Type icon mapping
    const getTypeIcon = () => {
        switch (type) {
            case 'reel': return <Video size={12} />;
            case 'story': return <Layers size={12} />;
            case 'carousel': return <Layers size={12} />;
            default: return <ImageIcon size={12} />;
        }
    };

    const getTypeLabel = () => {
        switch (type) {
            case 'reel': return 'Reel';
            case 'story': return 'Story';
            case 'carousel': return 'Carousel';
            case 'scheduled': return 'Scheduled';
            default: return 'Post';
        }
    };

    return (
        <div className="post-info">
            {/* Account Header */}
            <div className="account-header">
                <div className="avatar-wrapper">
                    {account?.avatarUrl ? (
                        <img
                            src={account.avatarUrl}
                            alt={account.name}
                            className="account-avatar"
                            onError={(e) => {
                                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(account.name)}&background=random`;
                            }}
                        />
                    ) : (
                        <div className="avatar-placeholder">
                            {account?.name?.charAt(0).toUpperCase() || '?'}
                        </div>
                    )}

                    {/* Platform badge */}
                    <div className={`platform-icon ${platform}`}>
                        {platform === 'instagram' ? (
                            <Instagram size={10} />
                        ) : (
                            <Facebook size={10} />
                        )}
                    </div>
                </div>

                <div className="account-details">
                    <h4 className="account-name">{account?.name || 'Unknown Account'}</h4>
                    <div className="meta-row">
                        {formattedDate && (
                            <span className="post-date">
                                <Clock size={12} />
                                {formattedDate}
                            </span>
                        )}
                        <span className={`type-badge type-${type}`}>
                            {getTypeIcon()}
                            {getTypeLabel()}
                        </span>
                    </div>
                </div>
            </div>

            {/* Content */}
            {content ? (
                <div className="post-content">
                    <p className="content-text">{displayContent}</p>

                    {shouldTruncate && (
                        <button
                            className="expand-btn"
                            onClick={() => setIsExpanded(!isExpanded)}
                        >
                            {isExpanded ? (
                                <>Show less <ChevronUp size={14} /></>
                            ) : (
                                <>Show more <ChevronDown size={14} /></>
                            )}
                        </button>
                    )}
                </div>
            ) : (
                <p className="no-content">No caption</p>
            )}

            <style jsx>{`
                .post-info {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 14px;
                    padding: 18px;
                }

                .account-header {
                    display: flex;
                    align-items: flex-start;
                    gap: 14px;
                    margin-bottom: 16px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .avatar-wrapper {
                    position: relative;
                    flex-shrink: 0;
                }

                .account-avatar {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    object-fit: cover;
                    border: 2px solid #f1f5f9;
                }

                .avatar-placeholder {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    background: linear-gradient(135deg, #6366f1, #8b5cf6);
                    color: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 700;
                    font-size: 18px;
                }

                .platform-icon {
                    position: absolute;
                    bottom: -4px;
                    right: -4px;
                    width: 20px;
                    height: 20px;
                    border-radius: 6px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    border: 2px solid white;
                }

                .platform-icon.facebook {
                    background: #1877f2;
                }

                .platform-icon.instagram {
                    background: linear-gradient(135deg, #f58529, #dd2a7b, #8134af);
                }

                .account-details {
                    flex: 1;
                    min-width: 0;
                }

                .account-name {
                    font-size: 15px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 6px 0;
                }

                .meta-row {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex-wrap: wrap;
                }

                .post-date {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 12px;
                    color: #64748b;
                }

                .type-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 3px 8px;
                    border-radius: 6px;
                    font-size: 11px;
                    font-weight: 600;
                    text-transform: uppercase;
                }

                .type-badge.type-reel {
                    background: #fce7f3;
                    color: #be185d;
                }

                .type-badge.type-story {
                    background: #ffedd5;
                    color: #c2410c;
                }

                .type-badge.type-carousel {
                    background: #ede9fe;
                    color: #7c3aed;
                }

                .type-badge.type-scheduled {
                    background: #fef3c7;
                    color: #92400e;
                }

                .type-badge.type-post {
                    background: #e0f2fe;
                    color: #0369a1;
                }

                .post-content {
                    margin-top: 4px;
                }

                .content-text {
                    font-size: 14px;
                    line-height: 1.6;
                    color: #334155;
                    margin: 0;
                    white-space: pre-wrap;
                    word-break: break-word;
                }

                .expand-btn {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    margin-top: 8px;
                    padding: 0;
                    background: none;
                    border: none;
                    color: #3b82f6;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: color 0.2s ease;
                }

                .expand-btn:hover {
                    color: #2563eb;
                }

                .no-content {
                    font-size: 14px;
                    color: #94a3b8;
                    font-style: italic;
                    margin: 0;
                }
            `}</style>
        </div>
    );
};

export default PostInfo;
