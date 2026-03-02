import React, { Component } from "react";
import {
  HiSpeakerWave,
  HiSpeakerXMark,
  HiArrowsRightLeft,
} from "react-icons/hi2";
import { HiScissors } from "react-icons/hi";

/**
 * VideoEditor - Component chỉnh sửa video
 * - Trim với timeline waveform
 * - Playhead indicator (hiển thị vị trí frame đang phát)
 * - Drag entire range để di chuyển vùng chọn
 * - Seek bằng cách kéo playhead
 * - Volume control
 * - Aspect ratio selection
 * - Duration limits (min 3s, max 60s)
 */

// Duration limits (seconds) - thống nhất theo quy tắc của các platform
const MIN_DURATION = 3; // Facebook, Instagram, TikTok minimum
const MAX_DURATION = 60; // Reels/Stories maximum

class VideoEditor extends Component {
  constructor(props) {
    super(props);

    const editData = props.media?.editData || {};

    this.state = {
      aspectRatio: editData.aspectRatio || "9:16",
      activeRatioIndex: 0,
      isMuted: editData.isMuted || false,
      audioVolume:
        editData.audioVolume !== undefined ? editData.audioVolume : 100,
      trimStart: editData.trimStart !== undefined ? editData.trimStart : 0,
      trimEnd: editData.trimEnd !== undefined ? editData.trimEnd : 100,
      duration: editData.duration || 0,
      currentTime: 0,
      draggingHandle: null, // 'start', 'end', 'range', 'playhead'
      dragStartX: 0,
      dragStartTrimStart: 0,
      dragStartTrimEnd: 0,
    };

    this.ratios = ["9:16", "1:1", "16:9", "4:5"];
    this.timelineRef = React.createRef();
    this.videoRef = null;

    // Waveform tĩnh cho timeline
    this.waveformBars = Array.from({ length: 120 }).map(() =>
      Math.max(15, Math.random() * 100),
    );
  }

  componentDidMount() {
    document.addEventListener("mousemove", this.handleGlobalMouseMove);
    document.addEventListener("mouseup", this.handleGlobalMouseUp);
  }

  componentDidUpdate(prevProps, prevState) {
    // Update state when editData prop changes (e.g., when reopening modal)
    if (prevProps.media?.editData !== this.props.media?.editData) {
      const editData = this.props.media?.editData || {};
      this.setState({
        aspectRatio: editData.aspectRatio || "9:16",
        isMuted: editData.isMuted || false,
        audioVolume:
          editData.audioVolume !== undefined ? editData.audioVolume : 100,
        trimStart: editData.trimStart !== undefined ? editData.trimStart : 0,
        trimEnd: editData.trimEnd !== undefined ? editData.trimEnd : 100,
        duration: editData.duration || 0,
      });
    }

    // Sync volume với video element
    if (
      this.videoRef &&
      (prevState.audioVolume !== this.state.audioVolume ||
        prevState.isMuted !== this.state.isMuted)
    ) {
      this.videoRef.volume = this.state.isMuted
        ? 0
        : this.state.audioVolume / 100;
    }
  }

  // === DURATION HELPERS ===
  getMinTrimPercent = () => {
    const { duration } = this.state;
    if (!duration) return 5;
    return Math.max(5, (MIN_DURATION / duration) * 100);
  };

  getMaxTrimPercent = () => {
    const { duration } = this.state;
    if (!duration) return 100;
    return Math.min(100, (MAX_DURATION / duration) * 100);
  };

  getCurrentDuration = () => {
    const { trimStart, trimEnd, duration } = this.state;
    return ((trimEnd - trimStart) / 100) * duration;
  };

  // === ASPECT RATIO ===
  toggleAspectRatio = () => {
    this.setState((prev) => {
      const nextIndex = (prev.activeRatioIndex + 1) % this.ratios.length;
      return {
        activeRatioIndex: nextIndex,
        aspectRatio: this.ratios[nextIndex],
      };
    });
  };

  // === AUDIO ===
  toggleAudio = () => {
    this.setState((prev) => ({
      isMuted: !prev.isMuted,
      audioVolume: !prev.isMuted ? 0 : 100,
    }));
  };

  handleVolumeChange = (e) => {
    const value = Number(e.target.value);
    this.setState({ audioVolume: value, isMuted: value === 0 });
  };

  // === TRIM & SEEK ===
  handleTrimMouseDown = (e, handle) => {
    e.stopPropagation();
    const { trimStart, trimEnd } = this.state;
    this.setState({
      draggingHandle: handle,
      dragStartX: e.clientX,
      dragStartTrimStart: trimStart,
      dragStartTrimEnd: trimEnd,
    });
  };

  handleRangeMouseDown = (e) => {
    e.stopPropagation();
    const { trimStart, trimEnd } = this.state;
    this.setState({
      draggingHandle: "range",
      dragStartX: e.clientX,
      dragStartTrimStart: trimStart,
      dragStartTrimEnd: trimEnd,
    });
  };

  handlePlayheadMouseDown = (e) => {
    e.stopPropagation();
    this.setState({ draggingHandle: "playhead", dragStartX: e.clientX });
  };

  handleTimelineClick = (e) => {
    if (this.state.draggingHandle) return;
    if (!this.timelineRef.current || !this.videoRef) return;

    const rect = this.timelineRef.current.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const percentage = (offsetX / rect.width) * 100;
    const { trimStart, trimEnd, duration } = this.state;

    // Chỉ seek nếu click trong vùng chọn
    if (percentage >= trimStart && percentage <= trimEnd) {
      const newTime = (percentage / 100) * duration;
      this.videoRef.currentTime = newTime;
    }
  };

  handleGlobalMouseUp = () => {
    const { draggingHandle, trimStart, duration } = this.state;
    if (draggingHandle) {
      // Khi kéo xong range hoặc trim handles, seek video về đầu vùng trim
      if (
        (draggingHandle === "range" ||
          draggingHandle === "start" ||
          draggingHandle === "end") &&
        this.videoRef &&
        duration
      ) {
        const newStartTime = (trimStart / 100) * duration;
        this.videoRef.currentTime = newStartTime;
      }
      this.setState({ draggingHandle: null });
    }
  };

  handleGlobalMouseMove = (e) => {
    const {
      draggingHandle,
      trimStart,
      trimEnd,
      dragStartX,
      dragStartTrimStart,
      dragStartTrimEnd,
      duration,
    } = this.state;

    if (!draggingHandle || !this.timelineRef.current) return;

    const rect = this.timelineRef.current.getBoundingClientRect();
    const minTrim = this.getMinTrimPercent();
    const maxTrim = this.getMaxTrimPercent();

    if (draggingHandle === "start") {
      const offsetX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const percentage = (offsetX / rect.width) * 100;
      // Ensure min duration
      const maxStart = trimEnd - minTrim;
      // Ensure max duration
      const minStart = Math.max(0, trimEnd - maxTrim);
      const newStart = Math.max(minStart, Math.min(maxStart, percentage));
      this.setState({ trimStart: newStart });

      // Live preview: seek video to new start time
      if (this.videoRef && duration) {
        this.videoRef.currentTime = (newStart / 100) * duration;
      }
    } else if (draggingHandle === "end") {
      const offsetX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const percentage = (offsetX / rect.width) * 100;
      // Ensure min duration
      const minEnd = trimStart + minTrim;
      // Ensure max duration
      const maxEnd = Math.min(100, trimStart + maxTrim);
      const newEnd = Math.max(minEnd, Math.min(maxEnd, percentage));
      this.setState({ trimEnd: newEnd });

      // Live preview: seek video to new end time
      if (this.videoRef && duration) {
        this.videoRef.currentTime = (newEnd / 100) * duration;
      }
    } else if (draggingHandle === "range") {
      // Drag entire range
      const deltaX = e.clientX - dragStartX;
      const deltaPercent = (deltaX / rect.width) * 100;
      const rangeWidth = dragStartTrimEnd - dragStartTrimStart;

      let newStart = dragStartTrimStart + deltaPercent;
      let newEnd = dragStartTrimEnd + deltaPercent;

      // Clamp to bounds
      if (newStart < 0) {
        newStart = 0;
        newEnd = rangeWidth;
      }
      if (newEnd > 100) {
        newEnd = 100;
        newStart = 100 - rangeWidth;
      }

      this.setState({ trimStart: newStart, trimEnd: newEnd });
    } else if (draggingHandle === "playhead") {
      // Seek video by dragging playhead - update real-time
      const offsetX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const percentage = (offsetX / rect.width) * 100;

      // Clamp within trim range
      const clampedPercent = Math.max(trimStart, Math.min(trimEnd, percentage));
      const newTime = (clampedPercent / 100) * duration;

      // Update both video AND state for real-time UI update
      this.setState({ currentTime: newTime });
      if (this.videoRef) {
        this.videoRef.currentTime = newTime;
      }
    }
  };

  // === GET EDIT DATA ===
  getEditData = () => {
    return {
      aspectRatio: this.state.aspectRatio,
      trimStart: this.state.trimStart,
      trimEnd: this.state.trimEnd,
      audioVolume: this.state.audioVolume,
      isMuted: this.state.isMuted,
      duration: this.state.duration,
    };
  };

  // === FORMAT TIME ===
  formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  render() {
    const { media } = this.props;
    const {
      aspectRatio,
      isMuted,
      audioVolume,
      trimStart,
      trimEnd,
      duration,
      currentTime,
      draggingHandle,
    } = this.state;
    const src =
      media?.url ||
      (media instanceof File ? URL.createObjectURL(media) : media);

    // Playhead position (percentage)
    const playheadPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
    const isPlayheadVisible =
      playheadPercent >= trimStart && playheadPercent <= trimEnd;
    const currentDuration = this.getCurrentDuration();

    // Duration warning
    const isDurationValid =
      currentDuration >= MIN_DURATION && currentDuration <= MAX_DURATION;
    const durationWarning =
      currentDuration < MIN_DURATION
        ? `Min ${MIN_DURATION}s required`
        : currentDuration > MAX_DURATION
          ? `Max ${MAX_DURATION}s allowed`
          : null;

    return (
      <>
        {/* Preview Area */}
        <div className="flex-1 flex items-center justify-center p-6 bg-zinc-950 relative overflow-hidden">
          <div
            className="relative bg-black rounded-md overflow-hidden shadow-2xl"
            style={{
              aspectRatio: aspectRatio.replace(":", "/"),
              height: aspectRatio === "9:16" ? "100%" : "auto",
              width: aspectRatio === "16:9" ? "100%" : "auto",
              maxHeight: "100%",
              maxWidth: "100%",
            }}
          >
            <video
              ref={(el) => (this.videoRef = el)}
              src={src}
              className="h-full w-full object-cover"
              autoPlay
              muted={isMuted}
              loop={false}
              controls={false}
              onLoadedMetadata={(e) => {
                this.setState({ duration: e.target.duration });
                e.target.volume = isMuted ? 0 : audioVolume / 100;
              }}
              onTimeUpdate={(e) => {
                const vid = e.target;
                const start = (trimStart / 100) * vid.duration;
                const end = (trimEnd / 100) * vid.duration;

                this.setState({ currentTime: vid.currentTime });

                if (vid.currentTime < start) vid.currentTime = start;
                if (vid.currentTime > end) vid.currentTime = start;
              }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="bg-surface border-t border-border p-4 space-y-4">
          {/* Trim Timeline */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span className="flex items-center gap-1.5">
                <HiScissors size={14} />
                Trim Video
              </span>
              <span
                className={`font-mono ${!isDurationValid ? "text-red-500" : ""}`}
              >
                {duration ? `${currentDuration.toFixed(1)}s` : "--"}
                {durationWarning && (
                  <span className="ml-2 text-[10px]">({durationWarning})</span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-text-secondary w-12">
                {this.formatTime((trimStart / 100) * duration)}
              </span>

              <div
                ref={this.timelineRef}
                className="flex-1 relative h-10 select-none"
                onClick={this.handleTimelineClick}
              >
                {/* Waveform background */}
                <div className="absolute inset-0 bg-slate-100 rounded-md overflow-hidden flex items-end justify-between px-0.5 py-1">
                  {this.waveformBars.map((height, i) => (
                    <div
                      key={i}
                      className="flex-1 min-w-[2px] max-w-[4px] bg-slate-300 rounded-sm mx-px"
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>

                {/* Selected range - draggable */}
                <div
                  className={`absolute top-0 bottom-0 bg-primary/20 border-t-2 border-b-2 border-primary cursor-grab active:cursor-grabbing ${draggingHandle === "range" ? "cursor-grabbing" : ""}`}
                  style={{ left: `${trimStart}%`, right: `${100 - trimEnd}%` }}
                  onMouseDown={this.handleRangeMouseDown}
                />

                {/* Playhead indicator */}
                {isPlayheadVisible && (
                  <div
                    className={`absolute top-0 bottom-0 w-0.5 bg-slate-800 z-20 cursor-col-resize shadow-sm ${draggingHandle === "playhead" ? "w-1 bg-slate-900" : ""}`}
                    style={{
                      left: `${playheadPercent}%`,
                      transform: "translateX(-50%)",
                    }}
                    onMouseDown={this.handlePlayheadMouseDown}
                  >
                    {/* Playhead top indicator */}
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-slate-800" />
                    {/* Playhead bottom indicator */}
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[6px] border-l-transparent border-r-transparent border-b-slate-800" />
                  </div>
                )}

                {/* Start handle */}
                <div
                  className="absolute top-0 bottom-0 w-4 -ml-2 flex items-center justify-center cursor-ew-resize hover:scale-110 transition-transform z-10"
                  style={{ left: `${trimStart}%` }}
                  onMouseDown={(e) => this.handleTrimMouseDown(e, "start")}
                >
                  <div className="w-1.5 h-full bg-primary rounded-full shadow-lg" />
                </div>

                {/* End handle */}
                <div
                  className="absolute top-0 bottom-0 w-4 -ml-2 flex items-center justify-center cursor-ew-resize hover:scale-110 transition-transform z-10"
                  style={{ left: `${trimEnd}%` }}
                  onMouseDown={(e) => this.handleTrimMouseDown(e, "end")}
                >
                  <div className="w-1.5 h-full bg-primary rounded-full shadow-lg" />
                </div>
              </div>

              <span className="text-xs font-mono text-text-secondary w-12">
                {this.formatTime((trimEnd / 100) * duration)}
              </span>
            </div>
          </div>

          {/* Volume & Aspect Ratio */}
          <div className="flex gap-4">
            <div className="flex-1 bg-slate-50 p-3 rounded-md border border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-text-muted">Volume</span>
                <button
                  onClick={this.toggleAudio}
                  className="text-text-secondary hover:text-primary transition-colors"
                >
                  {isMuted ? (
                    <HiSpeakerXMark size={16} />
                  ) : (
                    <HiSpeakerWave size={16} />
                  )}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={isMuted ? 0 : audioVolume}
                  onChange={this.handleVolumeChange}
                  className="flex-1 h-1.5 bg-slate-200 rounded-md appearance-none cursor-pointer accent-primary"
                />
                <span className="text-xs text-text-secondary w-8 text-right">
                  {isMuted ? "0" : audioVolume}%
                </span>
              </div>
            </div>

            <div
              onClick={this.toggleAspectRatio}
              className="bg-slate-50 p-3 rounded-md border border-border cursor-pointer hover:bg-slate-100 transition-colors min-w-28"
            >
              <span className="text-xs text-text-muted block mb-1">
                Aspect Ratio
              </span>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-main font-medium">
                  {aspectRatio}
                </span>
                <HiArrowsRightLeft size={14} className="text-text-muted" />
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }
}

export default VideoEditor;
