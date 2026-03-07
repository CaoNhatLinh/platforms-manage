import React, { Component } from "react";

import {
  HiArrowPath,
  HiCheck,
  HiCheckCircle,
  HiChevronDown,
  HiClock,
  HiExclamationTriangle,
  HiUsers,
  HiXCircle,
  HiXMark,
} from "react-icons/hi2";

import { MS_PER_HOUR } from "../../../../constants/time";

const PROGRESS_STEP = 10;
const PROGRESS_CAP = 90;
const PROGRESS_COMPLETE = 100;
const PROGRESS_INTERVAL_MS = 100;
const CLEAR_RESULTS_DELAY_MS = 2000;
const DEADLINE_MATCH_TOLERANCE = 0.5;

const DEADLINE_OPTIONS = [
  { label: "1 hour", hours: 1 },
  { label: "4 hours", hours: 4 },
  { label: "24 hours", hours: 24 },
  { label: "48 hours", hours: 48 },
];

const ACTION_CONFIG = {
  approve: {
    label: "Approve",
    icon: HiCheckCircle,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    hoverBg: "hover:bg-emerald-100",
    btnClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
  reject: {
    label: "Reject",
    icon: HiXCircle,
    color: "text-rose-600",
    bg: "bg-rose-50",
    hoverBg: "hover:bg-rose-100",
    btnClass: "bg-rose-600 hover:bg-rose-700 text-white",
  },
  setDeadline: {
    label: "Set Deadline",
    icon: HiClock,
    color: "text-blue-600",
    bg: "bg-blue-50",
    hoverBg: "hover:bg-blue-100",
    btnClass: "bg-blue-600 hover:bg-blue-700 text-white",
  },
  assignReviewer: {
    label: "Assign Reviewer",
    icon: HiUsers,
    color: "text-purple-600",
    bg: "bg-purple-50",
    hoverBg: "hover:bg-purple-100",
    btnClass: "bg-purple-600 hover:bg-purple-700 text-white",
  },
  requestRevision: {
    label: "Request Revision",
    icon: HiArrowPath,
    color: "text-amber-600",
    bg: "bg-amber-50",
    hoverBg: "hover:bg-amber-100",
    btnClass: "bg-amber-600 hover:bg-amber-700 text-white",
  },
};

class BulkActionsPanel extends Component {
  constructor(props) {
    super(props);
    this.state = {
      activeAction: null,
      processing: false,
      progress: 0,
      results: null,
      comment: "",
      selectedDeadline: null,
      selectedReviewer: null,
    };
  }

  executeAction = async (action) => {
    const { selectedPosts, onBulkAction } = this.props;
    const { comment, selectedDeadline, selectedReviewer } = this.state;

    if (!selectedPosts || selectedPosts.length === 0) return;

    this.setState({ processing: true, progress: 0, results: null });

    const payload = {
      action,
      postIds: selectedPosts.map((p) => p.id),
      comment: comment || undefined,
      deadline: selectedDeadline || undefined,
      reviewerId: selectedReviewer?.id || undefined,
    };

    try {
      const progressInterval = setInterval(() => {
        this.setState((prev) => ({
          progress: Math.min(prev.progress + PROGRESS_STEP, PROGRESS_CAP),
        }));
      }, PROGRESS_INTERVAL_MS);

      const results = await onBulkAction?.(payload);

      clearInterval(progressInterval);
      this.setState({
        processing: false,
        progress: PROGRESS_COMPLETE,
        results: results || { success: selectedPosts.length, failed: 0 },
        activeAction: null,
        comment: "",
      });

      setTimeout(() => {
        this.props.onClearSelection?.();
        this.setState({ results: null, progress: 0 });
      }, CLEAR_RESULTS_DELAY_MS);
    } catch (error) {
      this.setState({
        processing: false,
        results: {
          success: 0,
          failed: selectedPosts.length,
          error: error.message,
        },
      });
    }
  };

  handleCommentChange = (e) => {
    this.setState({ comment: e.target.value });
  };

  handleReviewerChange = (e) => {
    const { reviewers = [] } = this.props;
    const reviewer = reviewers.find((r) => r.id === e.target.value);
    this.setState({ selectedReviewer: reviewer });
  };

  handleCancelAction = () => {
    this.setState({ activeAction: null });
  };

  handleExecuteAction = () => {
    this.executeAction(this.state.activeAction);
  };

  handleSetActiveActionFromData = (e) => {
    const key = e.currentTarget.dataset.actionKey;
    this.setState({ activeAction: key });
  };

  renderActionForm = () => {
    const {
      activeAction,
      comment,
      selectedDeadline,
      selectedReviewer,
      processing,
    } = this.state;
    const { reviewers = [] } = this.props;
    const config = ACTION_CONFIG[activeAction];

    if (!config) return null;

    return (
      <div className="p-4 border-t border-slate-100 bg-slate-50/50 animate-in slide-in-from-bottom-2 duration-200">
        <div className="flex items-center gap-2 mb-4">
          <config.icon className={`w-5 h-5 ${config.color}`} />
          <span className="font-medium text-slate-800">{config.label}</span>
        </div>

        {["approve", "reject", "requestRevision"].includes(activeAction) && (
          <div className="mb-4">
            <label className="text-xs text-slate-600 font-medium mb-1 block">
              Comment (optional)
            </label>
            <textarea
              value={comment}
              onChange={this.handleCommentChange}
              placeholder="Add a comment for all selected posts..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              rows={2}
            />
          </div>
        )}

        {activeAction === "setDeadline" && (
          <div className="mb-4 grid grid-cols-2 gap-2">
            {DEADLINE_OPTIONS.map(({ label, hours }) => (
              <button
                key={hours}
                onClick={() =>
                  this.setState({
                    selectedDeadline: new Date(
                      Date.now() + hours * MS_PER_HOUR,
                    ),
                  })
                }
                className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  selectedDeadline &&
                  Math.abs(
                    (selectedDeadline - new Date()) / MS_PER_HOUR - hours,
                  ) < DEADLINE_MATCH_TOLERANCE
                    ? "bg-blue-100 text-blue-700 ring-2 ring-blue-200"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {activeAction === "assignReviewer" && (
          <div className="mb-4">
            <label className="text-xs text-slate-600 font-medium mb-1 block">
              Select Reviewer
            </label>
            <div className="relative">
              <select
                value={selectedReviewer?.id || ""}
                onChange={this.handleReviewerChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent appearance-none bg-white"
              >
                <option value="">Select a reviewer...</option>
                {reviewers.map((reviewer) => (
                  <option key={reviewer.id} value={reviewer.id}>
                    {reviewer.name}
                  </option>
                ))}
              </select>
              <HiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={this.handleCancelAction}
            disabled={processing}
            className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={this.handleExecuteAction}
            disabled={
              processing ||
              (activeAction === "assignReviewer" && !selectedReviewer) ||
              (activeAction === "setDeadline" && !selectedDeadline)
            }
            className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg disabled:opacity-50 transition-colors ${config.btnClass}`}
          >
            {processing ? "Processing..." : `${config.label} All`}
          </button>
        </div>
      </div>
    );
  };

  renderProgress = () => {
    const { progress, results } = this.state;
    const { selectedPosts } = this.props;

    if (!this.state.processing && !results) return null;

    return (
      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <div className="mb-2">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Processing {selectedPosts?.length || 0} posts...</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-200 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {results && (
          <div
            className={`mt-3 p-3 rounded-lg ${
              results.failed > 0 ? "bg-rose-50" : "bg-emerald-50"
            }`}
          >
            <div className="flex items-center gap-2">
              {results.failed > 0 ? (
                <HiExclamationTriangle className="w-5 h-5 text-rose-500" />
              ) : (
                <HiCheck className="w-5 h-5 text-emerald-500" />
              )}
              <span
                className={`text-sm font-medium ${
                  results.failed > 0 ? "text-rose-700" : "text-emerald-700"
                }`}
              >
                {results.success} succeeded
                {results.failed > 0 && `, ${results.failed} failed`}
              </span>
            </div>
            {results.error && (
              <p className="text-xs text-rose-600 mt-1">{results.error}</p>
            )}
          </div>
        )}
      </div>
    );
  };

  render() {
    const { selectedPosts = [], onClearSelection } = this.props;
    const { activeAction, processing } = this.state;

    if (selectedPosts.length === 0) return null;

    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 animate-in slide-in-from-bottom-4 duration-300">
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden w-[500px] max-w-[calc(100vw-32px)]">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                <span className="text-sm font-bold text-indigo-600">
                  {selectedPosts.length}
                </span>
              </div>
              <span className="text-sm font-medium text-slate-700">
                post{selectedPosts.length > 1 ? "s" : ""} selected
              </span>
            </div>
            <button
              onClick={onClearSelection}
              disabled={processing}
              className="p-1.5 rounded-md hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-50"
              title="Clear selection"
            >
              <HiXMark className="w-4 h-4" />
            </button>
          </div>

          {!activeAction && !this.state.results && (
            <div className="p-3">
              <div className="flex flex-wrap gap-2">
                {Object.entries(ACTION_CONFIG).map(([key, config]) => {
                  const Icon = config.icon;
                  return (
                    <button
                      key={key}
                      data-action-key={key}
                      onClick={this.handleSetActiveActionFromData}
                      disabled={processing}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${config.bg} ${config.color} ${config.hoverBg}`}
                    >
                      <Icon className="w-4 h-4" />
                      {config.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeAction && this.renderActionForm()}

          {this.renderProgress()}
        </div>
      </div>
    );
  }
}

export default BulkActionsPanel;
