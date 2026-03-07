import { PureComponent } from 'react';

import ModalWrapper, { MODAL_Z } from '../../shared/ui/ModalWrapper';

/**
 * RenameCategoryModal — small inline modal for renaming a caption category.
 *
 * Props:
 *   name         — current category name (controlled)
 *   isSaving     — bool
 *   onNameChange — (e) => void
 *   onSave       — () => void
 *   onClose      — () => void
 */
export default class RenameCategoryModal extends PureComponent {
  handleKeyDown = (e) => {
    if (e.key === 'Enter') this.props.onSave();
  };

  render() {
    var name = this.props.name;
    var isSaving = this.props.isSaving;

    return (
      <ModalWrapper
        isOpen
        onClose={this.props.onClose}
        zIndex={MODAL_Z.HIGH}
        size="sm"
        backdrop="blur"
        title="Rename Category"
        closeOnBackdrop={false}
      >
        <div className="p-6">
          <label className="block text-xs font-medium text-slate-600 mb-2">
            Category Name
          </label>
          <input
            type="text"
            value={name}
            onChange={this.props.onNameChange}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition-all"
            autoFocus
            onKeyDown={this.handleKeyDown}
          />
        </div>
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
          <button
            onClick={this.props.onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={this.props.onSave}
            disabled={isSaving}
            className="px-5 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all disabled:opacity-50 shadow-sm"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </ModalWrapper>
    );
  }
}
