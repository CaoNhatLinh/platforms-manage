import React, { Component } from "react";

import {
  HiArrowsPointingOut,
  HiPause,
  HiPlay,
  HiSpeakerWave,
  HiSpeakerXMark,
} from "react-icons/hi2";

import { SECONDS_PER_MINUTE } from "../../../../constants/time";

class CustomVideoPlayer extends Component {
  constructor(props) {
    super(props);
    this.videoRef = React.createRef();
    this.state = {
      isPlaying: props.autoPlay || false,
      isMuted: props.muted || false,
      progress: 0,
      duration: 0,
      showControls: false,
      currentTime: 0,
    };
  }

  componentDidMount() {
    const { autoPlay } = this.props;
    if (autoPlay && this.videoRef.current) {
      const playPromise = this.videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          this.setState({ isPlaying: false });
        });
      }
    }

    if (this.videoRef.current) {
      this.videoRef.current.addEventListener(
        "loadedmetadata",
        this.handleLoadedMetadata,
      );
    }
  }

  componentWillUnmount() {
    if (this.videoRef.current) {
      this.videoRef.current.removeEventListener(
        "loadedmetadata",
        this.handleLoadedMetadata,
      );
    }
  }

  handleLoadedMetadata = () => {
    if (this.videoRef.current) {
      this.setState({ duration: this.videoRef.current.duration });
    }
  };

  togglePlay = (e) => {
    e.stopPropagation();
    if (this.videoRef.current) {
      if (this.state.isPlaying) {
        this.videoRef.current.pause();
      } else {
        this.videoRef.current.play();
      }
      this.setState({ isPlaying: !this.state.isPlaying });
    }
  };

  toggleMute = (e) => {
    e.stopPropagation();
    if (this.videoRef.current) {
      this.videoRef.current.muted = !this.state.isMuted;
      this.setState({ isMuted: !this.state.isMuted });
    }
  };

  handleTimeUpdate = () => {
    if (this.videoRef.current) {
      const current = this.videoRef.current.currentTime;
      const total = this.videoRef.current.duration;
      this.setState({
        progress: (current / total) * 100,
        duration: total,
        currentTime: current,
      });
    }
  };

  handleSeek = (e) => {
    e.stopPropagation();
    const seekTime = (e.target.value / 100) * this.state.duration;
    if (this.videoRef.current) {
      this.videoRef.current.currentTime = seekTime;
      this.setState({
        progress: e.target.value,
        currentTime: seekTime,
      });
    }
  };

  formatTime = (time) => {
    const minutes = Math.floor(time / SECONDS_PER_MINUTE);
    const seconds = Math.floor(time % SECONDS_PER_MINUTE);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  handleFullscreen = (e) => {
    e.stopPropagation();
    if (this.videoRef.current) {
      if (this.videoRef.current.requestFullscreen) {
        this.videoRef.current.requestFullscreen();
      }
    }
  };

  handleMouseEnter = () => {
    this.setState({ showControls: true });
  };

  handleMouseLeave = () => {
    this.setState({ showControls: false });
  };

  handleVideoEnded = () => {
    this.setState({ isPlaying: false });
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  render() {
    const { className, src, poster, loop, aspectRatio } = this.props;
    const {
      isPlaying,
      isMuted,
      showControls,
      progress,
      currentTime,
      duration,
    } = this.state;

    return (
      <div
        className={`relative group overflow-hidden bg-black ${className} ${aspectRatio}`}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
        onClick={this.togglePlay}
      >
        <video
          ref={this.videoRef}
          src={src}
          poster={poster}
          className="w-full h-full object-cover"
          loop={loop}
          muted={isMuted}
          playsInline
          onTimeUpdate={this.handleTimeUpdate}
          onEnded={this.handleVideoEnded}
        />

        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-[1px] transition-all duration-300">
            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-xl transform group-hover:scale-110 transition-transform">
              <HiPlay className="w-8 h-8 text-white ml-1" />
            </div>
          </div>
        )}

        <div
          className={`absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"}`}
        >
          <div
            className="relative w-full h-1 bg-white/30 rounded-full mb-2 cursor-pointer group/slider"
            onClick={this.handleStopPropagation}
          >
            <div
              className="absolute top-0 left-0 h-full bg-blue-500 rounded-full"
              style={{ width: `${progress}%` }}
            />
            <input
              type="range"
              min="0"
              max="100"
              value={progress}
              onChange={this.handleSeek}
              className="absolute top-1/2 -translate-y-1/2 left-0 w-full h-4 opacity-0 cursor-pointer z-10"
            />
          </div>

          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <button
                onClick={this.togglePlay}
                className="hover:text-blue-400 transition-colors"
              >
                {isPlaying ? <HiPause size={20} /> : <HiPlay size={20} />}
              </button>
              <button
                onClick={this.toggleMute}
                className="hover:text-blue-400 transition-colors"
              >
                {isMuted ? (
                  <HiSpeakerXMark size={20} />
                ) : (
                  <HiSpeakerWave size={20} />
                )}
              </button>
              <span className="text-xs font-medium opacity-90">
                {this.formatTime(currentTime)} /{" "}
                {this.formatTime(duration || 0)}
              </span>
            </div>
            <button
              onClick={this.handleFullscreen}
              className="hover:text-blue-400 transition-colors"
            >
              <HiArrowsPointingOut size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default CustomVideoPlayer;
