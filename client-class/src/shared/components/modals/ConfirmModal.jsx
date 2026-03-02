import React, { Component } from "react";
import {
  HiXMark,
  HiExclamationTriangle,
  HiInformationCircle,
  HiCheckCircle,
} from "react-icons/hi2";

/**
 * ConfirmModal - Reusable confirmation modal component
 *
 * Usage:
 * <ConfirmModal
 *   isOpen={showModal}
 *   onClose={() => setShowModal(false)}
 *   onConfirm={handleConfirm}
 *   title="Delete Post"
 *   message="Are you sure you want to delete this post?"
 *   confirmText="Delete"
 *   cancelText="Cancel"
 *   type="danger" // 'danger' | 'warning' | 'info' | 'success'
 * />
 */
class ConfirmModal extends Component {
  constructor(props) {
    super(props);
    this.modalRef = React.createRef();
  }

  componentDidMount() {
    document.addEventListener("keydown", this.handleKeyDown);
  }

  componentWillUnmount() {
    document.removeEventListener("keydown", this.handleKeyDown);
  }

  handleKeyDown = (e) => {
    if (!this.props.isOpen) return;

    if (e.key === "Escape") {
      this.props.onClose();
    } else if (e.key === "Enter" && this.props.onConfirm) {
      this.props.onConfirm();
    }
  };

  handleBackdropClick = (e) => {
    if (e.target === this.modalRef.current) {
      this.props.onClose();
    }
  };

  getTypeStyles = () => {
    const { type = "info" } = this.props;
    switch (type) {
      case "danger":
        return {
          icon: <HiExclamationTriangle className="w-5 h-5 text-rose-500" />,
          iconBg: "bg-rose-50 border-2 border-rose-100",
          confirmBtn:
            "bg-rose-600 hover:bg-rose-700 shadow-[4px_4px_0px_0px_rgba(225,29,72,0.2)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5",
          status: "CRITICAL.ALERT",
        };
      case "warning":
        return {
          icon: <HiExclamationTriangle className="w-5 h-5 text-amber-500" />,
          iconBg: "bg-amber-50 border-2 border-amber-100",
          confirmBtn:
            "bg-amber-600 hover:bg-amber-700 shadow-[4px_4px_0px_0px_rgba(217,119,6,0.2)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5",
          status: "SYSTEM.WARNING",
        };
      case "success":
        return {
          icon: <HiCheckCircle className="w-5 h-5 text-emerald-500" />,
          iconBg: "bg-emerald-50 border-2 border-emerald-100",
          confirmBtn:
            "bg-emerald-600 hover:bg-emerald-700 shadow-[4px_4px_0px_0px_rgba(16,185,129,0.2)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5",
          status: "PROTOCOL.SUCCESS",
        };
      default: // info
        return {
          icon: <HiInformationCircle className="w-5 h-5 text-indigo-500" />,
          iconBg: "bg-indigo-50 border-2 border-indigo-100",
          confirmBtn:
            "bg-indigo-600 hover:bg-indigo-700 shadow-[4px_4px_0px_0px_rgba(79,70,229,0.2)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5",
          status: "DATA.INFORMATION",
        };
    }
  };

  render() {
    const {
      isOpen,
      onClose,
      onConfirm,
      title = "Confirm Action",
      message = "Are you sure you want to proceed?",
      confirmText = "Confirm",
      cancelText = "Cancel",
      showCancel = true,
      loading = false,
    } = this.props;

    if (!isOpen) return null;

    const typeStyles = this.getTypeStyles();

    return (
      <div
        ref={this.modalRef}
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={this.handleBackdropClick}
      >
        <div
          className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-slate-100 animate-in zoom-in-95 duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start gap-4 p-6 border-b-2 border-slate-50 bg-slate-50/30">
            <div
              className={`flex-shrink-0 p-2.5 rounded-full ${typeStyles.iconBg}`}
            >
              {typeStyles.icon}
            </div>
            <div className="flex-1 min-w-0">
              <span className={`text-xs font-medium block mb-1 opacity-70`}>
                {typeStyles.status.split(".")[1]}
              </span>
              <h3 className="text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-500 whitespace-pre-wrap leading-relaxed">
                {message}
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex-shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all duration-200"
            >
              <HiXMark className="w-5 h-5" />
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50/30 border-t-2 border-slate-50">
            {showCancel && (
              <button
                onClick={onClose}
                disabled={loading}
                className="px-5 py-2.5 text-xs font-bold text-slate-500 bg-transparent border-2 border-slate-200 rounded-lg hover:bg-slate-100 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 disabled:opacity-30 transition-all duration-200"
              >
                {cancelText}
              </button>
            )}
            {onConfirm && (
              <button
                onClick={onConfirm}
                disabled={loading}
                className={`px-5 py-2.5 text-xs font-bold text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-30 transition-all duration-200 flex items-center gap-2 ${typeStyles.confirmBtn}`}
              >
                {loading && (
                  <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                )}
                {confirmText}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ConfirmModal;
