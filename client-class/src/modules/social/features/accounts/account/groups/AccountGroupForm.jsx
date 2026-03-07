import React, { Component } from "react";
import { HiCheck, HiMagnifyingGlass, HiSwatch } from "react-icons/hi2";

import PlatformBadge from "../../../shared/badges/PlatformBadge";
import AccountAvatar from "../AccountAvatar";
import { formatProviderLabel } from "../../../../utils/platformUtils";
import { cn } from "../../../../utils/uiUtils";

import { ACCOUNT_GROUP_COLORS } from "../../../../constants/accountGroupConstants";

class AccountGroupForm extends Component {
  constructor(props) {
    super(props);
    const { editingGroup } = props;
    this.state = {
      formName: editingGroup?.name || "",
      formDescription: editingGroup?.description || "",
      formColor: editingGroup?.color || ACCOUNT_GROUP_COLORS[0],
      formAccountIds: [...(editingGroup?.accountIds || [])],
      accountSearch: "",
    };
  }

  handleToggleAccount = (accountId) => {
    this.setState((prev) => {
      const { formAccountIds } = prev;
      return {
        formAccountIds: formAccountIds.includes(accountId)
          ? formAccountIds.filter((id) => id !== accountId)
          : [...formAccountIds, accountId],
      };
    });
  };

  handleNameChange = (e) => {
    this.setState({ formName: e.target.value });
  };

  handleDescriptionChange = (e) => {
    this.setState({ formDescription: e.target.value });
  };

  handleColorClick = (e) => {
    const color = e.currentTarget.dataset.color;
    this.setState({ formColor: color });
  };

  handleAccountSearchChange = (e) => {
    this.setState({ accountSearch: e.target.value });
  };

  handleAccountItemClick = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    this.handleToggleAccount(accountId);
  };

  getFormData = () => {
    const { formName, formDescription, formColor, formAccountIds } = this.state;
    return {
      name: formName.trim(),
      description: formDescription.trim() || null,
      color: formColor,
      accountIds: formAccountIds,
    };
  };

  render() {
    const { accounts = [] } = this.props;
    const {
      formName,
      formDescription,
      formColor,
      formAccountIds,
      accountSearch,
    } = this.state;

    const filteredAccounts = accounts.filter((a) =>
      a.name.toLowerCase().includes(accountSearch.toLowerCase()),
    );

    return (
      <div className="p-6 space-y-6">
        <div>
          <label className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-md">
              Required
            </span>
            <span className="text-sm font-bold text-slate-900">
              Cluster Name
            </span>
          </label>
          <input
            type="text"
            value={formName}
            onChange={this.handleNameChange}
            placeholder="e.g. Restaurant XYZ, Quận 1 Locations"
            maxLength={100}
            className="w-full px-4 py-3 border-2 border-slate-100 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-300 transition-all"
          />
        </div>

        <div>
          <label className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md">
              Optional
            </span>
            <span className="text-sm font-bold text-slate-900">
              Description
            </span>
          </label>
          <input
            type="text"
            value={formDescription}
            onChange={this.handleDescriptionChange}
            placeholder="Optional description..."
            maxLength={500}
            className="w-full px-4 py-3 border-2 border-slate-100 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-300 transition-all"
          />
        </div>

        <div>
          <label className="flex items-center gap-2 mb-3">
            <HiSwatch className="w-4 h-4 text-indigo-500" />
            <span className="text-sm font-bold text-slate-900">Color Tag</span>
          </label>
          <div className="flex flex-wrap gap-2.5">
            {ACCOUNT_GROUP_COLORS.map((color) => (
              <button
                key={color}
                data-color={color}
                onClick={this.handleColorClick}
                className={cn(
                  "w-8 h-8 rounded-full border-2 transition-all duration-200",
                  formColor === color
                    ? "border-slate-900 scale-110 shadow-lg ring-2 ring-offset-2 ring-slate-900/30"
                    : "border-transparent hover:scale-105 hover:shadow-md",
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 mb-3">
            <span className="text-sm font-bold text-slate-900">
              Linked Accounts
            </span>
            <span className="text-[10px] font-bold text-indigo-500 px-2 py-0.5 bg-indigo-50 rounded-full">
              {formAccountIds.length} selected
            </span>
          </label>
          <div className="border-2 border-slate-100 rounded-xl overflow-hidden">
            <div className="p-3 border-b-2 border-slate-50 bg-slate-50/30">
              <div className="relative">
                <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={accountSearch}
                  onChange={this.handleAccountSearchChange}
                  placeholder="Search accounts..."
                  className="w-full pl-9 pr-3 py-2 text-xs font-bold border-2 border-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-300"
                />
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto divide-y-2 divide-slate-50">
              {filteredAccounts.map((account) => {
                const isSelected = formAccountIds.includes(account.id);
                return (
                  <div
                    key={account.id}
                    data-account-id={account.id}
                    onClick={this.handleAccountItemClick}
                    className={cn(
                      "flex items-center gap-4 px-4 py-3 cursor-pointer transition-all duration-200 border-l-4",
                      isSelected
                        ? "bg-indigo-50/30 border-indigo-500"
                        : "bg-white border-transparent hover:bg-slate-50 hover:border-slate-300",
                    )}
                  >
                    <div
                      className={cn(
                        "w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all",
                        isSelected
                          ? "bg-indigo-600 border-indigo-600"
                          : "border-slate-300",
                      )}
                    >
                      {isSelected && <HiCheck className="w-3 h-3 text-white" />}
                    </div>
                    <div className="relative flex-shrink-0">
                      <AccountAvatar
                        account={account}
                        size="sm"
                        showBorder={false}
                        className="rounded-full"
                      />
                      <PlatformBadge
                        platform={account.provider}
                        className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full"
                        showBackground={true}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-700 truncate">
                        {account.name}
                      </p>
                      <p className="text-[10px] font-medium text-slate-400">
                        {formatProviderLabel(account.provider)}
                      </p>
                    </div>
                  </div>
                );
              })}
              {filteredAccounts.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-xs font-medium text-slate-400">
                    No accounts found
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default AccountGroupForm;
