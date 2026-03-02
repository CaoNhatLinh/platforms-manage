/**
 * RevisionHistoryPanel
 *
 * Beautiful timeline view of post revision history.
 * Features:
 * - Timeline visualization
 * - Field-level diff highlighting
 * - Version comparison
 * - Restore previous version
 */

import React, { Component, createRef } from "react";
import {
  HiClock,
  HiDocumentText,
  HiChevronDown,
  HiChevronUp,
  HiArrowPath,
  HiEye,
  HiArrowLeft,
  HiXMark,
  HiPhoto,
  HiHashtag,
  HiCalendar,
  HiUser,
} from "react-icons/hi2";

const FIELD_CONFIG = {
  caption: {
    label: "Caption",
    icon: HiDocumentText,
  },
  mediaUrls: {
    label: "Media",
    icon: HiPhoto,
  },
  hashtags: {
    label: "Hashtags",
    icon: HiHashtag,
  },
  scheduledTime: {
    label: "Scheduled Time",
    icon: HiCalendar,
  },
  platforms: {
    label: "Platforms",
    icon: HiUser,
  },
};

class RevisionHistoryPanel extends Component {
  constructor(props) {
    super(props);
    this.state = {
      expandedVersions: new Set(),
      selectedVersions: [], // For comparison
      showCompareView: false,
      loading: false,
    };
  }

  toggleExpand = (versionId) => {
    const { expandedVersions } = this.state;
    const newExpanded = new Set(expandedVersions);
    if (newExpanded.has(versionId)) {
      newExpanded.delete(versionId);
    } else {
      newExpanded.add(versionId);
    }
    this.setState({ expandedVersions: newExpanded });
  };

  toggleVersionSelect = (version) => {
    const { selectedVersions } = this.state;
    const index = selectedVersions.findIndex((v) => v.id === version.id);
    if (index >= 0) {
      this.setState({
        selectedVersions: selectedVersions.filter((v) => v.id !== version.id),
      });
    } else if (selectedVersions.length < 2) {
      this.setState({
        selectedVersions: [...selectedVersions, version],
      });
    }
  };

  handleCompare = () => {
    const { selectedVersions } = this.state;
    if (selectedVersions.length === 2) {
      this.setState({ showCompareView: true });
    }
  };

  handleRestore = (version) => {
    const { onRestore } = this.props;
    if (
      onRestore &&
      window.confirm("Are you sure you want to restore this version?")
    ) {
      onRestore(version);
    }
  };

  formatDate = (date) => {
    const d = new Date(date);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  renderFieldValue = (field, value) => {
    if (!value) return <span className="text-slate-400 italic">Empty</span>;

    if (field === "mediaUrls" && Array.isArray(value)) {
      return (
        <div className="flex gap-1 flex-wrap">
          {value.map((url, i) => (
            <div
              key={i}
              className="w-10 h-10 bg-slate-200 rounded overflow-hidden"
            >
              <img src={url} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      );
    }

    if (field === "hashtags" && Array.isArray(value)) {
      return (
        <div className="flex gap-1 flex-wrap">
          {value.map((tag, i) => (
            <span
              key={i}
              className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs"
            >
              #{tag}
            </span>
          ))}
        </div>
      );
    }

    if (field === "scheduledTime") {
      return <span>{this.formatDate(value)}</span>;
    }

    if (typeof value === "string") {
      return <span className="line-clamp-3">{value}</span>;
    }

    return <span>{JSON.stringify(value)}</span>;
  };

  renderDiff = (change) => {
    const config = FIELD_CONFIG[change.field] || {
      label: change.field,
      icon: HiDocumentText,
    };
    const Icon = config.icon;

    return (
      <div
        key={change.field}
        className="py-3 border-b border-slate-100 last:border-0"
      >
        <div className="flex items-center gap-2 mb-2">
          <Icon className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-medium text-slate-700">
            {config.label}
          </span>
        </div>
        <div className="space-y-2 pl-6">
          <div className="flex items-start gap-2">
            <span className="text-xs text-rose-500 font-medium w-12">
              Before:
            </span>
            <div className="flex-1 text-sm text-slate-600 bg-rose-50 rounded p-2 border border-rose-100">
              {this.renderFieldValue(change.field, change.oldValue)}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-xs text-emerald-500 font-medium w-12">
              After:
            </span>
            <div className="flex-1 text-sm text-slate-600 bg-emerald-50 rounded p-2 border border-emerald-100">
              {this.renderFieldValue(change.field, change.newValue)}
            </div>
          </div>
        </div>
      </div>
    );
  };

  renderCompareView = () => {
    const { selectedVersions } = this.state;
    const [v1, v2] = selectedVersions.sort(
      (a, b) => a.versionNumber - b.versionNumber,
    );

    // In real implementation, calculate diff between v1 and v2
    const mockDiff = [
      {
        field: "caption",
        oldValue: v1.snapshot?.caption || "Original caption...",
        newValue: v2.snapshot?.caption || "Updated caption...",
      },
    ];

    return (
      <div className="h-full flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
          <button
            onClick={() =>
              this.setState({ showCompareView: false, selectedVersions: [] })
            }
            className="flex items-center gap-1 text-sm text-slate-600 hover:text-slate-800"
          >
            <HiArrowLeft className="w-4 h-4" />
            Back
          </button>
          <span className="text-sm font-medium text-slate-700">
            Comparing v{v1.versionNumber} → v{v2.versionNumber}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {mockDiff.map(this.renderDiff)}
        </div>
      </div>
    );
  };

  renderTimeline = () => {
    const { versions = [], loading } = this.props;
    const { expandedVersions, selectedVersions } = this.state;

    if (loading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      );
    }

    if (versions.length === 0) {
      return (
        <div className="text-center py-12">
          <HiClock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No revision history yet</p>
          <p className="text-xs text-slate-400 mt-1">
            Changes will appear here when the post is updated
          </p>
        </div>
      );
    }

    return (
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-slate-200" />

        {/* Version items */}
        {versions.map((version, index) => {
          const isExpanded = expandedVersions.has(version.id);
          const isSelected = selectedVersions.some((v) => v.id === version.id);
          const isLatest = index === 0;

          return (
            <div key={version.id} className="relative">
              {/* Timeline dot */}
              <button
                onClick={() => this.toggleVersionSelect(version)}
                className={`absolute left-4 w-4 h-4 rounded-full border-2 transition-colors ${
                  isSelected
                    ? "bg-indigo-600 border-indigo-600"
                    : isLatest
                      ? "bg-emerald-500 border-emerald-500"
                      : "bg-white border-slate-300 hover:border-indigo-400"
                }`}
                title={
                  isSelected ? "Selected for compare" : "Select for compare"
                }
              />

              {/* Version card */}
              <div className="ml-12 mb-4">
                <div
                  className={`bg-white rounded-lg border transition-all ${
                    isSelected
                      ? "border-indigo-300 ring-2 ring-indigo-100"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {/* Header */}
                  <button
                    onClick={() => this.toggleExpand(version.id)}
                    className="w-full px-4 py-3 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-800">
                            Version {version.versionNumber}
                          </span>
                          {isLatest && (
                            <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded-full font-medium">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-slate-500">
                            {this.formatDate(version.createdAt)}
                          </span>
                          <span className="text-xs text-slate-400">•</span>
                          <span className="text-xs text-slate-500">
                            by {version.createdBy || "Unknown"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {version.changes && version.changes.length > 0 && (
                        <span className="text-xs text-slate-400">
                          {version.changes.length} change
                          {version.changes.length > 1 ? "s" : ""}
                        </span>
                      )}
                      {isExpanded ? (
                        <HiChevronUp className="w-5 h-5 text-slate-400" />
                      ) : (
                        <HiChevronDown className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {/* Expanded content */}
                  {isExpanded && (
                    <div className="border-t border-slate-100">
                      {/* Change reason */}
                      {version.changeReason && (
                        <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
                          <p className="text-xs text-slate-500">
                            <span className="font-medium">Reason:</span>{" "}
                            {version.changeReason}
                          </p>
                        </div>
                      )}

                      {/* Changes */}
                      <div className="px-4">
                        {version.changes && version.changes.length > 0 ? (
                          version.changes.map(this.renderDiff)
                        ) : (
                          <p className="text-sm text-slate-500 py-4">
                            Initial version
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      {!isLatest && (
                        <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex gap-2">
                          <button
                            onClick={() => this.handleRestore(version)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                          >
                            <HiArrowPath className="w-3.5 h-3.5" />
                            Restore this version
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  render() {
    const { isOpen, onClose, title = "Revision History" } = this.props;
    const { showCompareView, selectedVersions } = this.state;

    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-end">
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={onClose}
        />

        {/* Panel */}
        <div className="relative w-full max-w-md h-full bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <HiClock className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-800">
                  {title}
                </h2>
                <p className="text-xs text-slate-500">
                  Track all changes to this post
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <HiXMark className="w-5 h-5" />
            </button>
          </div>

          {/* Compare button */}
          {selectedVersions.length > 0 && !showCompareView && (
            <div className="px-4 py-2 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between">
              <span className="text-sm text-indigo-700">
                {selectedVersions.length} version
                {selectedVersions.length > 1 ? "s" : ""} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => this.setState({ selectedVersions: [] })}
                  className="text-xs text-indigo-600 hover:text-indigo-700"
                >
                  Clear
                </button>
                {selectedVersions.length === 2 && (
                  <button
                    onClick={this.handleCompare}
                    className="px-3 py-1 bg-indigo-600 text-white text-xs font-medium rounded-md hover:bg-indigo-700"
                  >
                    Compare
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {showCompareView ? this.renderCompareView() : this.renderTimeline()}
          </div>
        </div>
      </div>
    );
  }
}

export default RevisionHistoryPanel;
