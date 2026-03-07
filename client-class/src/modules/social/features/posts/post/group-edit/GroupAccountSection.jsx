import React from "react";
import {
  HiUserMinus,
  HiUserPlus,
} from "react-icons/hi2";
import AccountAvatar from "../../../accounts/account/AccountAvatar";

const GroupAccountSection = ({
  groupAccounts,
  availableAccounts,
  showAddAccount,
  addingAccount,
  removingAccount,
  onToggleAddAccount,
  onAddAccount,
  onRemoveAccount,
}) => (
  <div>
    <div className="flex items-center justify-between mb-2">
      <label className="text-sm font-medium text-slate-700">
        Accounts ({groupAccounts.length})
      </label>
      {availableAccounts.length > 0 && (
        <button
          onClick={onToggleAddAccount}
          className="flex items-center gap-1 px-2 py-1 text-xs text-green-600 hover:bg-green-50 rounded-md"
        >
          <HiUserPlus size={14} />
          Add Account
        </button>
      )}
    </div>

    {showAddAccount && (
      <div className="mb-3 p-3 bg-green-50 border border-green-100 rounded-lg">
        <p className="text-xs text-green-700 mb-2">
          Select account to add (only future schedule times will be created):
        </p>
        <div className="space-y-1">
          {availableAccounts.map((acc) => (
            <button
              key={acc.id}
              data-account-id={acc.id}
              onClick={onAddAccount}
              disabled={addingAccount}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left bg-white border border-green-200 rounded-md hover:bg-green-50"
            >
              <AccountAvatar account={acc} size="xs" showBorder={false} />
              <span>{acc.name}</span>
            </button>
          ))}
        </div>
      </div>
    )}

    <div className="space-y-2">
      {groupAccounts.map((acc) => (
        <div
          key={acc.id}
          className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-lg"
        >
          <div className="flex items-center gap-2">
            <AccountAvatar account={acc} size="xs" showBorder={false} />
            <span className="text-sm text-slate-700">{acc.name}</span>
          </div>
          <button
            data-account-id={acc.id}
            onClick={onRemoveAccount}
            disabled={removingAccount === acc.id || groupAccounts.length <= 1}
            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md disabled:opacity-50"
            title={
              groupAccounts.length <= 1
                ? "Cannot remove last account"
                : "Remove account"
            }
          >
            {removingAccount === acc.id ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500" />
            ) : (
              <HiUserMinus size={14} />
            )}
          </button>
        </div>
      ))}
    </div>
  </div>
);

export default GroupAccountSection;
