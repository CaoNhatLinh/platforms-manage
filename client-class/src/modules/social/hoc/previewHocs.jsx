import React from "react";

import { PLATFORM_CONFIG } from "../constants/platformConfig";

const DEFAULT_PLATFORM = "facebook";
const EXTERNAL_LINK_FALLBACK = "External Link";
const URL_PROTOCOL_REGEX = /^https?:\/\//;

const withCarouselNavigation = (WrappedComponent) =>
  class WithCarouselNavigation extends WrappedComponent {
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
        <WrappedComponent
          {...this.props}
          selectedIndex={selectedIndex}
          onPrev={this.handlePrev}
          onNext={this.handleNext}
        />
      );
    }
  };

const withPlatformCapabilities = (WrappedComponent) =>
  class WithPlatformCapabilities extends WrappedComponent {
    getPlatformConfig = () => {
      const { platform } = this.props;
      return PLATFORM_CONFIG[platform] || PLATFORM_CONFIG[DEFAULT_PLATFORM];
    };

    getSafeHostname = (urlString) => {
      if (!urlString) return "";
      try {
        const url = URL_PROTOCOL_REGEX.test(urlString)
          ? urlString
          : `http://${urlString}`;
        return new URL(url).hostname;
      } catch {
        return EXTERNAL_LINK_FALLBACK;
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
        <WrappedComponent
          {...this.props}
          platformConfig={this.getPlatformConfig()}
          getSafeHostname={this.getSafeHostname}
          renderMetric={this.renderMetric}
        />
      );
    }
  };

export { withCarouselNavigation, withPlatformCapabilities };
