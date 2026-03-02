import React, { Component } from "react";

/**
 * BasePreview - Base class cho tất cả Preview components
 * Class Component với shared logic để tránh duplicate code
 */
class BasePreview extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedIndex: 0,
      prevActiveIndex: props.activeIndex,
    };
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    const { activeIndex } = nextProps;
    if (
      typeof activeIndex === "number" &&
      activeIndex >= 0 &&
      activeIndex !== prevState.prevActiveIndex
    ) {
      return {
        prevActiveIndex: activeIndex,
        selectedIndex: activeIndex,
      };
    }
    return null;
  }

  /**
   * Handle previous navigation
   */
  handlePrev = () => {
    this.setState((prev) => ({
      selectedIndex: Math.max(0, prev.selectedIndex - 1),
    }));
  };

  /**
   * Handle next navigation
   */
  handleNext = () => {
    const maxIndex = this.getMaxIndex();
    this.setState((prev) => ({
      selectedIndex: Math.min(maxIndex, prev.selectedIndex + 1),
    }));
  };

  /**
   * Get maximum index for navigation
   * Override in subclass
   */
  getMaxIndex = () => {
    const { data } = this.props;
    return data?.media?.length - 1 || 0;
  };

  /**
   * Render loading skeleton
   */
  renderLoadingSkeleton = () => {
    return (
      <div className="w-full max-w-md mx-auto bg-white border border-gray-200 rounded-lg p-4">
        <div className="animate-pulse">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
            <div className="flex-1">
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-1"></div>
              <div className="h-3 bg-gray-200 rounded w-1/4"></div>
            </div>
          </div>
          <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
          <div className="h-48 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  };

  /**
   * Render metric with loading state
   */
  renderMetric = (icon, value, label, isLoading) => (
    <div className="flex flex-col items-center gap-1">
      {icon}
      <span className="text-[12px] font-medium">
        {isLoading ? (
          <div className="h-3 w-8 bg-white/30 rounded animate-pulse" />
        ) : (
          value || 0
        )}
      </span>
    </div>
  );

  /**
   * Get safe hostname from URL
   */
  getSafeHostname = (urlString) => {
    try {
      if (!urlString) return "";
      const url = urlString.match(/^https?:\/\//)
        ? urlString
        : `https://${urlString}`;
      return new URL(url).hostname;
    } catch {
      return "External Link";
    }
  };

  /**
   * Main render method - override in subclass
   */
  render() {
    const { loading } = this.props;

    if (loading) {
      return this.renderLoadingSkeleton();
    }

    return null; // Override in subclass
  }
}

export default BasePreview;
