import React, { Component, createRef } from "react";
import {
  HiXMark,
  HiCheckCircle,
  HiXCircle,
  HiArrowPath,
  HiRectangleStack,
  HiExclamationTriangle,
} from "react-icons/hi2";
import Button from "@/shared/components/ui/Button";
import { toast } from "react-hot-toast";

const MAX_MESSAGE_LENGTH = 1000;

const ACTION_CONFIG = {
  approve: {
    title: "Approve Post",
    description: "This post will be marked as ready for publication.",
    buttonLabel: "Confirm Approve",
    buttonClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
    icon: HiCheckCircle,
    iconBg: "bg-emerald-100 text-emerald-600",
    accentRing: "ring-emerald-500/20",
    requireMessage: false,
    placeholder: "Optional note for the creator...",
  },
  reject: {
    title: "Reject Post",
    description: "The creator will be notified with your reason.",
    buttonLabel: "Confirm Reject",
    buttonClass: "bg-rose-600 hover:bg-rose-700 text-white",
    icon: HiXCircle,
    iconBg: "bg-rose-100 text-rose-600",
    accentRing: "ring-rose-500/20",
    requireMessage: true,
    placeholder: "Explain why this post is being rejected...",
  },
  request_revision: {
    title: "Request Changes",
    description: "Tell the creator what needs to be fixed.",
    buttonLabel: "Send Revision Request",
    buttonClass: "bg-amber-600 hover:bg-amber-700 text-white",
    icon: HiArrowPath,
    iconBg: "bg-amber-100 text-amber-600",
    accentRing: "ring-amber-500/20",
    requireMessage: true,
    placeholder: "Describe the required changes...",
  },
};

class ReviewModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      message: "",
      applyToGroup: false,
      submitting: false,
      error: null,
      touched: false,
    };
    this.textareaRef = createRef();
    this.modalRef = createRef();
  }

  componentDidMount() {
    document.addEventListener("keydown", this.handleKeyDown);
    // Auto-focus textarea with slight delay for animation
    setTimeout(() => this.textareaRef.current?.focus(), 150);
  }

  componentWillUnmount() {
    document.removeEventListener("keydown", this.handleKeyDown);
  }

  handleKeyDown = (e) => {
    if (e.key === "Escape" && !this.state.submitting) {
      this.props.onClose();
    }
    // Ctrl/Cmd + Enter to submit
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      this.handleSubmit();
    }
  };

  handleSubmit = async () => {
    const { action, postIds = [], onSubmit, onClose } = this.props;
    const { message, applyToGroup, submitting } = this.state;
    const config = ACTION_CONFIG[action];

    if (submitting) return;

    this.setState({ touched: true });

    if (config.requireMessage && !message.trim()) {
      this.textareaRef.current?.focus();
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) return;

    this.setState({ submitting: true, error: null });
    try {
      await onSubmit({
        postIds,
        action,
        message: message.trim() || undefined,
        applyToGroup,
      });
      onClose();
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Action failed. Please try again.";
      this.setState({ error: msg });
      toast.error(msg);
    } finally {
      this.setState({ submitting: false });
    }
  };

  render() {
    const { action, postIds = [], onClose } = this.props;
    const { message, applyToGroup, submitting, error, touched } = this.state;

    const config = ACTION_CONFIG[action];
    if (!config) return null;

    const Icon = config.icon;
    const canSubmit = !config.requireMessage || message.trim().length > 0;
    const showError = config.requireMessage && touched && !message.trim();
    const charCount = message.length;
    const isOverLimit = charCount > MAX_MESSAGE_LENGTH;
    const postCountLabel =
      postIds.length > 1 ? `${postIds.length} posts` : "1 post";

    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          onClick={() => !submitting && onClose()}
        />

        {/* Modal */}
        <div
          ref={this.modalRef}
          className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden ring-1 ring-slate-900/5 animate-in fade-in zoom-in-95 duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
        >
          {/* Compact header — icon + title inline */}
          <div className="px-6 pt-6 pb-4">
            <div className="flex items-center gap-3 mb-1">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${config.iconBg}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3
                  id="review-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  {config.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {config.description}{" "}
                  <span className="text-slate-400">({postCountLabel})</span>
                </p>
              </div>
              <button
                onClick={onClose}
                disabled={submitting}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors self-start -mr-1 -mt-1"
              >
                <HiXMark className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          <div className="px-6 pb-4 space-y-4">
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-600">
                  Message{" "}
                  {config.requireMessage && (
                    <span className="text-rose-500">*</span>
                  )}
                </label>
                <span
                  className={`text-[10px] tabular-nums ${isOverLimit ? "text-rose-500 font-semibold" : "text-slate-400"}`}
                >
                  {charCount > 0 && `${charCount}/${MAX_MESSAGE_LENGTH}`}
                </span>
              </div>
              <textarea
                ref={this.textareaRef}
                value={message}
                onChange={(e) =>
                  this.setState({ message: e.target.value, error: null })
                }
                placeholder={config.placeholder}
                rows={3}
                maxLength={MAX_MESSAGE_LENGTH + 50}
                disabled={submitting}
                className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl resize-none transition-all placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-60
                                    ${
                                      showError
                                        ? "border-rose-300 focus:border-rose-400 focus:ring-rose-500/20"
                                        : `border-slate-200 focus:border-slate-300 focus:${config.accentRing}`
                                    }`}
              />
              {showError && (
                <p className="mt-1.5 text-xs text-rose-500 flex items-center gap-1">
                  <HiExclamationTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                  A reason is required for this action.
                </p>
              )}
            </div>

            <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer hover:border-slate-200 transition-colors select-none">
              <input
                type="checkbox"
                checked={applyToGroup}
                onChange={() =>
                  this.setState((prev) => ({
                    applyToGroup: !prev.applyToGroup,
                  }))
                }
                disabled={submitting}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500/30 cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
                  <HiRectangleStack className="w-3.5 h-3.5 text-slate-400" />
                  Apply to schedule group
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  All posts in this group will be affected.
                </p>
              </div>
            </label>
            {error && (
              <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700">
                <HiExclamationTriangle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-3.5 bg-slate-50 border-t border-slate-100">
            <span className="text-[10px] text-slate-400 hidden sm:block">
              {navigator.platform?.includes("Mac") ? "⌘" : "Ctrl"}+Enter to
              submit
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                variant="custom"
                size="sm"
                onClick={this.handleSubmit}
                disabled={!canSubmit || submitting || isOverLimit}
                loading={submitting}
                className={`font-semibold px-5 shadow-sm transition-all active:scale-[0.97] ${config.buttonClass} ${!canSubmit || submitting || isOverLimit ? "opacity-50 cursor-not-allowed shadow-none" : ""}`}
              >
                {config.buttonLabel}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default ReviewModal;
