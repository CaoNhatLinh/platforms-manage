import React, { Component } from 'react';
import { X, ChevronLeft, ChevronRight, Play } from 'lucide-react';

/**
 * MediaLightbox - Component hiển thị media fullscreen với điều hướng
 * 
 * Props:
 * - isOpen: boolean - Trạng thái hiển thị
 * - media: Array<{url, type, thumbnailUrl}> - Danh sách media
 * - initialIndex: number - Index bắt đầu (default: 0)
 * - onClose: function - Callback khi đóng
 * - mode: 'carousel' | 'grid' - Chế độ hiển thị (default: carousel)
 */
class MediaLightbox extends Component {
    constructor(props) {
        super(props);
        this.state = {
            currentIndex: props.initialIndex || 0,
            isClosing: false
        };
    }

    componentDidMount() {
        document.addEventListener('keydown', this.handleKeyDown);
        // Prevent body scroll when lightbox is open
        document.body.style.overflow = 'hidden';
    }

    componentWillUnmount() {
        document.removeEventListener('keydown', this.handleKeyDown);
        document.body.style.overflow = '';
    }

    componentDidUpdate(prevProps) {
        // Reset index when opening with new initialIndex
        if (this.props.isOpen && !prevProps.isOpen) {
            this.setState({ currentIndex: this.props.initialIndex || 0 });
        }
    }

    handleKeyDown = (e) => {
        if (!this.props.isOpen) return;

        switch (e.key) {
            case 'Escape':
                this.handleClose();
                break;
            case 'ArrowLeft':
                this.handlePrev();
                break;
            case 'ArrowRight':
                this.handleNext();
                break;
            default:
                break;
        }
    };

    handleClose = () => {
        this.setState({ isClosing: true });
        setTimeout(() => {
            this.setState({ isClosing: false });
            this.props.onClose?.();
        }, 200);
    };

    handlePrev = (e) => {
        e?.stopPropagation();
        const { media = [] } = this.props;
        if (media.length <= 1) return;

        this.setState(prev => ({
            currentIndex: prev.currentIndex === 0 ? media.length - 1 : prev.currentIndex - 1
        }));
    };

    handleNext = (e) => {
        e?.stopPropagation();
        const { media = [] } = this.props;
        if (media.length <= 1) return;

        this.setState(prev => ({
            currentIndex: prev.currentIndex === media.length - 1 ? 0 : prev.currentIndex + 1
        }));
    };

    handleThumbnailClick = (index) => {
        this.setState({ currentIndex: index });
    };

    renderCarouselMode() {
        const { media = [] } = this.props;
        const { currentIndex } = this.state;
        const currentMedia = media[currentIndex];

        if (!currentMedia) return null;

        const isVideo = currentMedia.type === 'video';
        const mediaUrl = currentMedia.url || currentMedia.thumbnailUrl;

        return (
            <div className="flex-1 flex items-center justify-center relative">
                {/* Main Media */}
                <div
                    className="relative max-w-[90vw] max-h-[85vh] flex items-center justify-center"
                    onClick={e => e.stopPropagation()}
                >
                    {isVideo ? (
                        <video
                            key={currentIndex}
                            src={mediaUrl}
                            className="max-h-[85vh] max-w-[90vw] rounded-lg shadow-2xl object-contain"
                            controls
                            autoPlay
                        />
                    ) : (
                        <img
                            key={currentIndex}
                            src={mediaUrl}
                            alt={`Media ${currentIndex + 1}`}
                            className="max-h-[85vh] max-w-[90vw] rounded-lg shadow-2xl object-contain animate-in fade-in duration-200"
                        />
                    )}

                    {/* Video indicator */}
                    {isVideo && (
                        <div className="absolute top-4 left-4 bg-black/50 px-2 py-1 rounded text-white text-xs flex items-center gap-1">
                            <Play size={12} />
                            Video
                        </div>
                    )}
                </div>

                {/* Navigation Arrows */}
                {media.length > 1 && (
                    <>
                        <button
                            onClick={this.handlePrev}
                            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/30 rounded-full text-white backdrop-blur-sm transition-all duration-200 hover:scale-110"
                            aria-label="Previous"
                        >
                            <ChevronLeft size={28} />
                        </button>
                        <button
                            onClick={this.handleNext}
                            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/30 rounded-full text-white backdrop-blur-sm transition-all duration-200 hover:scale-110"
                            aria-label="Next"
                        >
                            <ChevronRight size={28} />
                        </button>
                    </>
                )}
            </div>
        );
    }

    renderThumbnailStrip() {
        const { media = [] } = this.props;
        const { currentIndex } = this.state;

        if (media.length <= 1) return null;

        return (
            <div className="flex justify-center gap-2 py-4 px-4 overflow-x-auto">
                {media.map((item, index) => {
                    const thumbnailUrl = item.thumbnailUrl || item.url;
                    const isActive = index === currentIndex;
                    const isVideo = item.type === 'video';

                    return (
                        <button
                            key={index}
                            onClick={() => this.handleThumbnailClick(index)}
                            className={`relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 transition-all duration-200 ${isActive
                                    ? 'ring-2 ring-white ring-offset-2 ring-offset-black/50 scale-105'
                                    : 'opacity-60 hover:opacity-100'
                                }`}
                        >
                            <img
                                src={thumbnailUrl}
                                alt={`Thumbnail ${index + 1}`}
                                className="w-full h-full object-cover"
                            />
                            {isVideo && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                    <Play size={16} className="text-white" />
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>
        );
    }

    render() {
        const { isOpen, media = [] } = this.props;
        const { currentIndex, isClosing } = this.state;

        if (!isOpen) return null;

        return (
            <div
                className={`fixed inset-0 z-[100] bg-black/95 flex flex-col transition-opacity duration-200 ${isClosing ? 'opacity-0' : 'opacity-100 animate-in fade-in'
                    }`}
                onClick={this.handleClose}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 text-white">
                    <div className="text-sm font-medium">
                        {media.length > 1 && `${currentIndex + 1} / ${media.length}`}
                    </div>
                    <button
                        onClick={this.handleClose}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors"
                        aria-label="Close"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                {this.renderCarouselMode()}

                {/* Thumbnail Strip */}
                {this.renderThumbnailStrip()}
            </div>
        );
    }
}

export default MediaLightbox;
