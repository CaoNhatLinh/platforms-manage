import React from "react";
import { HiOutlineExclamationTriangle, HiOutlineXMark } from "react-icons/hi2";
import { Button } from "@/shared/components/ui";
import { cn } from "@/shared/utils/uiUtils";

/**
 * ConfirmationModal Component
 *
 * Modal to confirm destructive actions.
 */
class ConfirmationModal extends React.Component {
  render() {
    const {
      isOpen,
      onClose,
      onConfirm,
      title,
      message,
      confirmText = "Confirm Action",
      cancelText = "Abort",
      variant = "danger",
    } = this.props;

    if (!isOpen) return null;

    const handleConfirm = () => {
      onConfirm();
      onClose();
    };

    return (
      <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/50 animate-in fade-in duration-200">
        <div className="bg-white rounded-xl shadow-lg w-full max-w-sm mx-4 animate-in zoom-in-95 duration-300 border border-slate-200">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex items-center justify-center shrink-0",
                  variant === "danger" ? "text-rose-600" : "text-amber-500",
                )}
              >
                <HiOutlineExclamationTriangle className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-black transition-colors"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            <p className="text-sm text-slate-500 leading-relaxed">{message}</p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-100">
            <Button
              variant="ghost"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-500"
            >
              {cancelText}
            </Button>
            <Button
              variant={variant === "danger" ? "danger" : "primary"}
              onClick={handleConfirm}
              className={cn(
                "px-6 py-2 rounded-lg font-medium text-sm transition-all hover:scale-105 active:scale-95",
                variant === "danger"
                  ? "bg-rose-600 text-white"
                  : "bg-black text-white",
              )}
            >
              {confirmText}
            </Button>
          </div>
        </div>
      </div>
    );
  }
}

export default ConfirmationModal;
