/**
 * MediaPreview - Hiển thị preview media (Image/Video/Carousel)
 */

import { useState } from 'react';
import { Play, ChevronLeft, ChevronRight, Image as ImageIcon, Film } from 'lucide-react';

const MediaPreview = ({
    mediaUrl,
    mediaUrls = [],
    thumbnailUrl,
    mediaType,
    isReel,
    isStory
}) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isVideoPlaying, setIsVideoPlaying] = useState(false);
    const [imageError, setImageError] = useState(false);

    // Xác định danh sách media
    const allMedia = mediaUrls?.length > 0
        ? mediaUrls
        : (mediaUrl ? [mediaUrl] : []);

    const isCarousel = allMedia.length > 1;
    const isVideo = mediaType === 'VIDEO' || mediaType === 'REELS' || isReel;
    const currentMedia = allMedia[currentIndex] || thumbnailUrl;

    // Navigation cho carousel
    const goToPrev = () => {
        setCurrentIndex(prev => (prev > 0 ? prev - 1 : allMedia.length - 1));
    };

    const goToNext = () => {
        setCurrentIndex(prev => (prev < allMedia.length - 1 ? prev + 1 : 0));
    };

    // Render empty state
    if (!currentMedia && !thumbnailUrl) {
        return (
            <div className="media-empty">
                {isVideo ? <Film size={48} /> : <ImageIcon size={48} />}
                <span>No media available</span>

                <style jsx>{`
                    .media-empty {
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        gap: 12px;
                        color: #94a3b8;
                        padding: 48px;
                        width: 100%;
                        height: 100%;
                        min-height: 300px;
                    }
                `}</style>
            </div>
        );
    }

    return (
        <div className={`media-preview ${isStory ? 'story-aspect' : isReel ? 'reel-aspect' : 'square-aspect'}`}>
            {/* Video/Reel */}
            {isVideo ? (
                <div className="video-container">
                    {isVideoPlaying ? (
                        <video
                            src={currentMedia}
                            controls
                            autoPlay
                            className="video-player"
                            onError={() => setImageError(true)}
                        />
                    ) : (
                        <>
                            <img
                                src={thumbnailUrl || currentMedia}
                                alt="Video thumbnail"
                                className="video-thumbnail"
                                onError={() => setImageError(true)}
                            />
                            <button
                                className="play-button"
                                onClick={() => setIsVideoPlaying(true)}
                                aria-label="Play video"
                            >
                                <Play size={32} fill="white" />
                            </button>
                            <div className="video-badge">
                                {isReel ? 'Reel' : 'Video'}
                            </div>
                        </>
                    )}
                </div>
            ) : (
                /* Image/Carousel */
                <div className="image-container">
                    {!imageError ? (
                        <img
                            src={currentMedia}
                            alt={`Media ${currentIndex + 1}`}
                            className="media-image"
                            onError={() => setImageError(true)}
                        />
                    ) : (
                        <div className="image-error">
                            <ImageIcon size={48} />
                            <span>Failed to load image</span>
                        </div>
                    )}

                    {/* Carousel Navigation */}
                    {isCarousel && (
                        <>
                            <button
                                className="nav-btn nav-prev"
                                onClick={goToPrev}
                                aria-label="Previous"
                            >
                                <ChevronLeft size={24} />
                            </button>
                            <button
                                className="nav-btn nav-next"
                                onClick={goToNext}
                                aria-label="Next"
                            >
                                <ChevronRight size={24} />
                            </button>

                            {/* Dots indicator */}
                            <div className="carousel-dots">
                                {allMedia.map((_, idx) => (
                                    <button
                                        key={idx}
                                        className={`dot ${idx === currentIndex ? 'active' : ''}`}
                                        onClick={() => setCurrentIndex(idx)}
                                        aria-label={`Go to slide ${idx + 1}`}
                                    />
                                ))}
                            </div>

                            {/* Counter */}
                            <div className="carousel-counter">
                                {currentIndex + 1} / {allMedia.length}
                            </div>
                        </>
                    )}
                </div>
            )}

            <style jsx>{`
                .media-preview {
                    position: relative;
                    width: 100%;
                    overflow: hidden;
                    border-radius: 12px;
                    background: #0f172a;
                }

                .square-aspect {
                    aspect-ratio: 1 / 1;
                }

                .reel-aspect {
                    aspect-ratio: 9 / 16;
                    max-height: 500px;
                }

                .story-aspect {
                    aspect-ratio: 9 / 16;
                    max-height: 450px;
                }

                .video-container,
                .image-container {
                    position: relative;
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .video-player {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                    background: #000;
                }

                .video-thumbnail,
                .media-image {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    transition: transform 0.3s ease;
                }

                .media-preview:hover .media-image {
                    transform: scale(1.02);
                }

                .play-button {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    width: 72px;
                    height: 72px;
                    border-radius: 50%;
                    background: rgba(0, 0, 0, 0.6);
                    backdrop-filter: blur(8px);
                    border: 2px solid rgba(255, 255, 255, 0.3);
                    color: white;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.3s ease;
                }

                .play-button:hover {
                    background: rgba(0, 0, 0, 0.8);
                    transform: translate(-50%, -50%) scale(1.1);
                }

                .video-badge {
                    position: absolute;
                    top: 12px;
                    right: 12px;
                    padding: 4px 10px;
                    background: rgba(0, 0, 0, 0.7);
                    backdrop-filter: blur(4px);
                    color: white;
                    font-size: 11px;
                    font-weight: 600;
                    border-radius: 6px;
                    text-transform: uppercase;
                }

                .nav-btn {
                    position: absolute;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.9);
                    border: none;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #1e293b;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
                    transition: all 0.2s ease;
                    opacity: 0;
                }

                .media-preview:hover .nav-btn {
                    opacity: 1;
                }

                .nav-btn:hover {
                    background: white;
                    transform: translateY(-50%) scale(1.1);
                }

                .nav-prev {
                    left: 12px;
                }

                .nav-next {
                    right: 12px;
                }

                .carousel-dots {
                    position: absolute;
                    bottom: 16px;
                    left: 50%;
                    transform: translateX(-50%);
                    display: flex;
                    gap: 6px;
                }

                .dot {
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.5);
                    border: none;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }

                .dot.active {
                    background: white;
                    transform: scale(1.2);
                }

                .carousel-counter {
                    position: absolute;
                    top: 12px;
                    right: 12px;
                    padding: 4px 10px;
                    background: rgba(0, 0, 0, 0.6);
                    backdrop-filter: blur(4px);
                    color: white;
                    font-size: 12px;
                    font-weight: 500;
                    border-radius: 6px;
                }

                .image-error {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    color: #64748b;
                    padding: 48px;
                }
            `}</style>
        </div>
    );
};

export default MediaPreview;
