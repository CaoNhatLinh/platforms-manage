/**
 * BulkPublishConfirmationModal Component
 *
 * Modal hiển thị khi có accounts không thể publish
 * Cho phép user xác nhận tiếp tục với healthy accounts
 */

import React, { Component } from "react";
import { CheckCircle, XCircle, AlertTriangle } from "lucide-react";

/**
 * @typedef {Object} ValidationAccount
 * @property {string} accountId
 * @property {string} accountName
 * @property {string} [provider]
 * @property {string} [reason]
 * @property {string} [message]
 */

/**
 * @typedef {Object} ValidationResult
 * @property {ValidationAccount[]} valid
 * @property {ValidationAccount[]} invalid
 * @property {boolean} needsConfirmation
 */

class BulkPublishConfirmationModal extends Component {
  /**
   * Handle confirm action
   */
  handleConfirm = () => {
    const { validation, onConfirm } = this.props;
    const validAccountIds = validation.valid.map((acc) => acc.accountId);
    onConfirm(validAccountIds);
  };

  render() {
    const { validation, onCancel, isOpen } = this.props;

    if (!isOpen || !validation) {
      return null;
    }

    const { valid, invalid } = validation;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-lg shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-3">
            <AlertTriangle className="text-amber-500" size={24} />
            <h3 className="text-lg font-semibold text-gray-900">
              someone accounts cannot publish posts
            </h3>
          </div>

          {/* Body */}
          <div className="px-6 py-4 overflow-y-auto flex-1">
            {/* Invalid Accounts */}
            {invalid.length > 0 && (
              <div className="mb-6">
                <h4 className="font-semibold text-red-600 mb-3 flex items-center gap-2">
                  <XCircle size={18} />
                  Cannot publish posts ({invalid.length}):
                </h4>
                <ul className="space-y-3">
                  {invalid.map((acc) => (
                    <li
                      key={acc.accountId}
                      className="flex items-start gap-3 p-3 bg-red-50 rounded-lg border border-red-200"
                    >
                      <XCircle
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

            {/* Valid Accounts */}
            {valid.length > 0 && (
              <div>
                <h4 className="font-semibold text-green-600 mb-3 flex items-center gap-2">
                  <CheckCircle size={18} />
                  Continue publishing for {valid.length} accounts:
                </h4>
                <ul className="space-y-2">
                  {valid.map((acc) => (
                    <li
                      key={acc.accountId}
                      className="flex items-center gap-2 text-gray-700"
                    >
                      <CheckCircle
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

          {/* Footer */}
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
        </div>
      </div>
    );
  }
}

export default BulkPublishConfirmationModal;
