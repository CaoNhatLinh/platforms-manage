import React, { Component } from "react";
import { HiChevronDown, HiChevronUp } from "react-icons/hi2";

/**
 * PlatformOptionsWrapper - Reusable wrapper cho platform options
 * @param {string} title - Tiêu đề (e.g., "TikTok Options", "Google Business Options")
 * @param {string} badge - Badge text (optional)
 * @param {string} badgeColor - Badge color class (default: 'pink')
 * @param {boolean} defaultExpanded - Mặc định expanded hay collapsed (default: true)
 * @param {ReactNode} children - Content bên trong
 */
class PlatformOptionsWrapper extends Component {
  state = {
    isExpanded: this.props.defaultExpanded === true, // Default collapsed
  };

  toggleExpand = () => {
    this.setState({ isExpanded: !this.state.isExpanded });
  };

  render() {
    const {
      title,
      badge,
      badgeColor = "pink",
      children,
      icon: IconComponent,
    } = this.props;
    const { isExpanded } = this.state;

    const badgeColorClasses = {
      pink: "bg-pink-100 text-pink-700",
      blue: "bg-blue-100 text-blue-700",
      green: "bg-green-100 text-green-700",
      purple: "bg-purple-100 text-purple-700",
    };

    return (
      <div className="bg-white border-t border-slate-200">
        {/* Header */}
        <button
          type="button"
          className="w-full flex items-center justify-between px-4 py-2.5 cursor-pointer hover:bg-slate-50/70 transition-colors group"
          onClick={this.toggleExpand}
        >
          <div className="flex items-center gap-2">
            {IconComponent && (
              <IconComponent className="w-4 h-4 text-slate-500 group-hover:text-slate-700 transition-colors" />
            )}
            <span className="text-sm font-semibold text-slate-800">
              {title}
            </span>
            {badge && (
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${badgeColorClasses[badgeColor]}`}
              >
                {badge}
              </span>
            )}
          </div>
          {isExpanded ? (
            <HiChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
          ) : (
            <HiChevronUp className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
          )}
        </button>

        {/* Content */}
        {isExpanded && (
          <div className="px-4 pb-4 pt-3 border-t border-slate-100">
            {children}
          </div>
        )}
      </div>
    );
  }
}

export default PlatformOptionsWrapper;
