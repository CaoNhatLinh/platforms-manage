import React, { Component } from "react";
import { createPortal } from "react-dom";
import { HiOutlineXMark, HiOutlineFolder } from "react-icons/hi2";
import { Button } from "@/shared/components/ui";

/**
 * CreateFolderModal Component
 *
 * Simple modal for creating a new folder.
 */
class CreateFolderModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      name: "",
      isSubmitting: false,
    };
  }

  handleSubmit = async (e) => {
    e.preventDefault();
    const { name } = this.state;
    const { onSubmit } = this.props;

    if (!name.trim()) return;

    this.setState({ isSubmitting: true });
    try {
      await onSubmit(name.trim());
    } finally {
      this.setState({ isSubmitting: false });
    }
  };

  render() {
    const { name, isSubmitting } = this.state;
    const { onClose } = this.props;

    return createPortal(
      <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 animate-in fade-in duration-200">
        <div className="bg-white rounded-xl shadow-lg w-full max-w-md m-4 animate-in zoom-in-95 duration-300">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <HiOutlineFolder className="w-5 h-5 text-indigo-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                New Folder
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-black transition-colors"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={this.handleSubmit} className="p-6">
            <div className="space-y-1 mb-6">
              <label className="text-xs font-medium text-slate-500">
                Folder Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => this.setState({ name: e.target.value })}
                placeholder="E.g. Campaign 2024"
                className="w-full px-3 py-2 border border-slate-200 text-sm font-medium focus:border-black outline-none transition-all"
                autoFocus
              />
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-medium text-slate-400"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={!name.trim() || isSubmitting}
                className="px-6 py-2 bg-black text-white text-xs font-medium disabled:opacity-50"
              >
                {isSubmitting ? "Creating..." : "Create Folder"}
              </Button>
            </div>
          </form>
        </div>
      </div>,
      document.body,
    );
  }
}

export default CreateFolderModal;
