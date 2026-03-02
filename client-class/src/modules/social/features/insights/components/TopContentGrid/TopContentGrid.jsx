import React, { Component, createRef } from "react";
import {
  HiChevronLeft,
  HiChevronRight,
  HiSparkles,
  HiArrowTopRightOnSquare,
} from "react-icons/hi2";
import ContentCard from "./ContentCard";

class TopContentGrid extends Component {
  static defaultProps = {
    platform: "facebook",
    title: "Top content by views",
    items: [],
    loading: false,
    onBoostClick: null,
    onSeeAllClick: null,
    maxItems: 10,
    className: "",
  };
  constructor(props) {
    super(props);
    this.state = {
      canScrollLeft: false,
      canScrollRight: true,
    };
    this.scrollRef = createRef();
  }

  checkScroll = () => {
    if (!this.scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = this.scrollRef.current;
    this.setState({
      canScrollLeft: scrollLeft > 0,
      canScrollRight: scrollLeft < scrollWidth - clientWidth - 10,
    });
  };

  scrollLeft = () => {
    if (!this.scrollRef.current) return;
    this.scrollRef.current.scrollBy({ left: -200, behavior: "smooth" });
    setTimeout(this.checkScroll, 300);
  };

  scrollRight = () => {
    if (!this.scrollRef.current) return;
    this.scrollRef.current.scrollBy({ left: 200, behavior: "smooth" });
    setTimeout(this.checkScroll, 300);
  };

  render() {
    const {
      platform,
      title,
      items,
      loading,
      onBoostClick,
      onSeeAllClick,
      maxItems,
      className,
    } = this.props;
    const { canScrollLeft, canScrollRight } = this.state;

    const displayItems = items.slice(0, maxItems);

    // Skeleton Loading - Minimalist
    if (loading) {
      return (
        <div className={`bg-white border-none py-6 ${className}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="h-6 bg-slate-100 rounded w-48 animate-pulse" />
          </div>
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="flex-shrink-0 w-44 h-64 bg-slate-50 rounded-lg animate-pulse"
              />
            ))}
          </div>
        </div>
      );
    }

    // Empty State - Clean
    if (!displayItems.length) {
      return (
        <div className={`bg-white border-none py-12 ${className}`}>
          <h3 className="text-lg font-bold text-slate-900 mb-4">{title}</h3>
          <div className="py-8 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <p className="text-sm font-medium">
              No content available for selected period
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className={`bg-white border-none py-6 ${className}`}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-slate-900 tracking-tight">
            {title}
          </h3>

          <div className="flex items-center gap-3">
            {onBoostClick && (
              <button
                onClick={onBoostClick}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-700 font-medium border border-slate-200 rounded-full hover:bg-slate-50 hover:border-slate-300 transition-all"
              >
                <HiSparkles className="w-3.5 h-3.5" />
                Boost content
              </button>
            )}

            {onSeeAllClick && (
              <button
                onClick={onSeeAllClick}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-700 font-medium border border-slate-200 rounded-full hover:bg-slate-50 hover:border-slate-300 transition-all"
              >
                See all
                <HiArrowTopRightOnSquare className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="relative group/slider">
          {/* Navigation Buttons - Visible on Hover or Scroll capable */}
          {canScrollLeft && (
            <button
              onClick={this.scrollLeft}
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-20 w-10 h-10 bg-white/90 backdrop-blur rounded-full shadow-lg border border-slate-100 flex items-center justify-center hover:scale-110 transition-all duration-200 text-slate-900"
            >
              <HiChevronLeft className="w-6 h-6" />
            </button>
          )}

          <div
            ref={this.scrollRef}
            onScroll={this.checkScroll}
            className="flex gap-5 overflow-x-auto scrollbar-hide pb-4 pt-1 px-1"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {displayItems.map((item, index) => (
              <ContentCard
                key={item.id || index}
                item={item}
                platform={platform}
                onClick={() =>
                  this.props.onItemClick && this.props.onItemClick(item)
                }
              />
            ))}
          </div>

          {canScrollRight && displayItems.length > 4 && (
            <button
              onClick={this.scrollRight}
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-20 w-10 h-10 bg-white/90 backdrop-blur rounded-full shadow-lg border border-slate-100 flex items-center justify-center hover:scale-110 transition-all duration-200 text-slate-900"
            >
              <HiChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      </div>
    );
  }
}

export default TopContentGrid;
