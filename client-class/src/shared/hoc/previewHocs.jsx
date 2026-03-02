import React, { Component } from "react";
import { PLATFORM_CONFIG } from "@/shared/constants/platformConfig";

export function withCarouselNavigation(Component) {
  return class WithCarouselNavigation extends Component {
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

    handlePrev = () => {
      this.setState((prev) => ({
        selectedIndex: Math.max(0, prev.selectedIndex - 1),
      }));
    };

    handleNext = () => {
      const maxIndex = this.getMaxIndex();
      this.setState((prev) => ({
        selectedIndex: Math.min(maxIndex, prev.selectedIndex + 1),
      }));
    };

    getMaxIndex = () => {
      const { media = [] } = this.props;
      return media.length - 1;
    };

    render() {
      const { selectedIndex } = this.state;

      return (
        <Component
          {...this.props}
          selectedIndex={selectedIndex}
          onPrev={this.handlePrev}
          onNext={this.handleNext}
        />
      );
    }
  };
}

export function withPlatformCapabilities(Component) {
  return class WithPlatformCapabilities extends Component {
    getPlatformConfig = () => {
      const { platform } = this.props;
      return PLATFORM_CONFIG[platform] || PLATFORM_CONFIG.facebook;
    };

    getSafeHostname = (urlString) => {
      try {
        if (!urlString) return "";
        const url = urlString.match(/^https?:\/\//)
          ? urlString
          : `http://${urlString}`;
        return new URL(url).hostname;
      } catch {
        return "External Link";
      }
    };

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

    render() {
      return (
        <Component
          {...this.props}
          platformConfig={this.getPlatformConfig()}
          getSafeHostname={this.getSafeHostname}
          renderMetric={this.renderMetric}
        />
      );
    }
  };
}
