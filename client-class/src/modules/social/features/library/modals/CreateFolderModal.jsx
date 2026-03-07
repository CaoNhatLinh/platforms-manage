import React, { Component } from "react";
import { createPortal } from "react-dom";

import { HiOutlineFolder } from "react-icons/hi2";

import { Button } from "../../shared/ui";
import ModalWrapper, { MODAL_Z } from "../../shared/ui/ModalWrapper";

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

  handleNameChange = (e) => {
    this.setState({ name: e.target.value });
  };

  renderTitle() {
    return (
      <div className="flex items-center gap-2">
        <HiOutlineFolder className="w-5 h-5 text-indigo-500" />
        <span>New Folder</span>
      </div>
    );
  }

  render() {
    const { name, isSubmitting } = this.state;
    const { onClose } = this.props;

    return createPortal(
      <ModalWrapper
        isOpen
        onClose={onClose}
        zIndex={MODAL_Z.HIGH}
        size="md"
        backdrop="dark"
        title={this.renderTitle()}
        closeOnBackdrop={false}
      >
        <form onSubmit={this.handleSubmit} className="p-6">
          <div className="space-y-1 mb-6">
            <label className="text-xs font-medium text-slate-500">
              Folder Name
            </label>
            <input
              type="text"
              value={name}
              onChange={this.handleNameChange}
              placeholder="E.g. Campaign 2024"
              className="w-full px-3 py-2 border border-slate-200 text-sm font-medium focus:border-black outline-none transition-all"
              autoFocus
            />
          </div>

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
      </ModalWrapper>,
      document.body,
    );
  }
}

export default CreateFolderModal;
