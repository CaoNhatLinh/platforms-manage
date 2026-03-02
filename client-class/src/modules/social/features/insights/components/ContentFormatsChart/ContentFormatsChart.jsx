import { Component } from "react";
import { FaFacebook, FaInstagram } from "react-icons/fa";
import { HiArrowDownTray } from "react-icons/hi2";
import FormatColumn from "./FormatColumn";

/**
 * ContentFormatsChart Class Component
 * Clean code architecture: Hiển thị content distribution theo platform
 * - Facebook: 3 columns (Published, Views, Interactions)
 * - Instagram: 1 column (Published với posts/stories)
 */
class ContentFormatsChart extends Component {
  static defaultProps = {
    platform: "facebook",
    title: "Top content formats",
    data: {},
    loading: false,
    onExport: null,
    className: "",
  };
  static TYPE_COLORS = {
    // Facebook types
    photo: "#3b82f6",

    video: "#ef4444",
    text: "#10b981",
    link: "#f59e0b",
    story: "#8b5cf6",
    reel: "#ec4899",
    // Extended types
    multi_photo: "#6366f1",
    multi_media: "#14b8a6",
    album: "#f59e0b",
    others: "#6b7280",
    // Instagram normalized types
    image: "#3b82f6",
    carousel_album: "#f59e0b",
    post: "#3b82f6",
  };

  getPlatformIcon() {
    const { platform } = this.props;
    return platform === "instagram" ? FaInstagram : FaFacebook;
  }

  getColor = (type) => {
    if (!type) return "#6b7280";
    const key = String(type).toLowerCase();

    // Map legacy/alt names
    if (key === "image") return ContentFormatsChart.TYPE_COLORS.photo;

    return ContentFormatsChart.TYPE_COLORS[key] || "#6b7280";
  };

  transformItems = (items = []) => {
    return items.map((item) => ({
      ...item,
      color: this.getColor(item.type || item.label),
    }));
  };

  isInstagram() {
    return this.props.platform === "instagram";
  }

  renderSkeleton() {
    const { className } = this.props;
    const columnCount = this.isInstagram() ? 1 : 3;

    return (
      <div
        className={`bg-white border border-slate-300 rounded-lg p-6 ${className}`}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="h-5 bg-slate-200 rounded w-40 animate-pulse" />
        </div>
        <div className="flex gap-8">
          {Array.from({ length: columnCount }).map((_, i) => (
            <div key={i} className="flex-1 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-24 mb-4" />
              <div className="space-y-3">
                <div className="h-3 bg-slate-100 rounded" />
                <div className="h-3 bg-slate-100 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  renderHeader() {
    const { title, onExport } = this.props;
    const PlatformIcon = this.getPlatformIcon();

    return (
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <PlatformIcon className="w-5 h-5 text-slate-700" />
          <h3 className="text-lg font-bold text-slate-900 tracking-tight">
            {title}
          </h3>
        </div>

        {onExport && (
          <button
            onClick={onExport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 font-medium border border-slate-200 rounded-full hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            Export
            <HiArrowDownTray className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  renderFacebookColumns() {
    const { data } = this.props;

    return (
      <div className="flex gap-8 overflow-x-auto pb-4 scrollbar-hide">
        <FormatColumn
          title="Published content"
          trend={data.published?.trend}
          periodLabel={data.published?.periodLabel}
          items={this.transformItems(data.published?.items || [])}
        />
        <div className="w-px bg-slate-100 dark:bg-slate-800" />
        <FormatColumn
          title="Views"
          trend={data.views?.trend}
          periodLabel={data.views?.periodLabel}
          items={this.transformItems(data.views?.items || [])}
        />
        <div className="w-px bg-slate-100 dark:bg-slate-800" />
        <FormatColumn
          title="Content interactions"
          trend={data.interactions?.trend}
          periodLabel={data.interactions?.periodLabel}
          items={this.transformItems(data.interactions?.items || [])}
        />
      </div>
    );
  }

  renderInstagramColumns() {
    const { data } = this.props;

    return (
      <div className="flex gap-8">
        <FormatColumn
          title="Published content"
          subtitle="Posts and Stories"
          trend={data.published?.trend}
          periodLabel={data.published?.periodLabel}
          items={this.transformItems(data.published?.items || [])}
        />
      </div>
    );
  }

  render() {
    const { loading, className } = this.props;
    if (loading) {
      return this.renderSkeleton();
    }
    return (
      <div className={`bg-white border-none py-6 ${className}`}>
        {this.renderHeader()}
        {this.isInstagram()
          ? this.renderInstagramColumns()
          : this.renderFacebookColumns()}
      </div>
    );
  }
}

export default ContentFormatsChart;
