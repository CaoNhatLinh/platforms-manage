import { Component } from "react";

import {
  HiCheckCircle,
  HiExclamationTriangle,
  HiXCircle,
} from "react-icons/hi2";

import ModalWrapper from "../../../shared/ui/ModalWrapper";

class BulkPublishConfirmationModal extends Component {
  handleConfirm = () => {
    const { validation, onConfirm } = this.props;
    const validAccountIds = validation.valid.map((acc) => acc.accountId);
    onConfirm(validAccountIds);
  };

  renderTitle() {
    return (
      <div className="flex items-center gap-3">
        <HiExclamationTriangle className="text-amber-500" size={24} />
        <span>someone accounts cannot publish posts</span>
      </div>
    );
  }

  render() {
    const { validation, onCancel, isOpen } = this.props;

    if (!isOpen || !validation) {
      return null;
    }

    const { valid, invalid } = validation;

    return (
      <ModalWrapper
        isOpen={isOpen}
        onClose={onCancel}
        size="md"
        backdrop="dark"
        title={this.renderTitle()}
        showCloseButton={false}
        closeOnBackdrop={false}
      >

          <div className="px-6 py-4 overflow-y-auto flex-1">
            {invalid.length > 0 && (
              <div className="mb-6">
                <h4 className="font-semibold text-red-600 mb-3 flex items-center gap-2">
                  <HiXCircle size={18} />
                  Cannot publish posts ({invalid.length}):
                </h4>
                <ul className="space-y-3">
                  {invalid.map((acc) => (
                    <li
                      key={acc.accountId}
                      className="flex items-start gap-3 p-3 bg-red-50 rounded-lg border border-red-200"
                    >
                      <HiXCircle
                        className="text-red-500 mt-0.5 flex-shrink-0"
                        size={16}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {acc.accountName}
                        </p>
                        <p className="text-sm text-red-700 mt-0.5">
                          {acc.message}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {valid.length > 0 && (
              <div>
                <h4 className="font-semibold text-green-600 mb-3 flex items-center gap-2">
                  <HiCheckCircle size={18} />
                  Continue publishing for {valid.length} accounts:
                </h4>
                <ul className="space-y-2">
                  {valid.map((acc) => (
                    <li
                      key={acc.accountId}
                      className="flex items-center gap-2 text-gray-700"
                    >
                      <HiCheckCircle
                        className="text-green-500 flex-shrink-0"
                        size={16}
                      />
                      <span className="truncate">{acc.accountName}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={this.handleConfirm}
              disabled={valid.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium transition-colors"
            >
              Continue ({valid.length} accounts)
            </button>
          </div>
      </ModalWrapper>
    );
  }
}

export default BulkPublishConfirmationModal;
