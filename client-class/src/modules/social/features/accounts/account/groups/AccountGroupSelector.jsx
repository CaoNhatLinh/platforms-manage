import React, { Component } from "react";
import { HiChevronDown, HiUserGroup } from "react-icons/hi2";

import AccountAvatar from "../AccountAvatar";
import { cn } from "../../../../utils/uiUtils";

import { DEFAULT_GROUP_COLOR } from "../../../../constants/accountGroupConstants";

class AccountGroupSelector extends Component {
  constructor(props) {
    super(props);
    this.state = { isOpen: false };
    this.dropdownRef = React.createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (event) => {
    if (
      this.dropdownRef.current &&
      !this.dropdownRef.current.contains(event.target)
    ) {
      this.setState({ isOpen: false });
    }
  };

  handleSelectGroup = (group) => {
    this.props.onSelectGroup?.(group);
    this.setState({ isOpen: false });
  };

  toggleDropdown = () => {
    this.setState((prev) => ({ isOpen: !prev.isOpen }));
  };

  handleGroupItemClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    const { groups = [] } = this.props;
    const group = groups.find((g) => g.id === groupId);
    if (group) this.handleSelectGroup(group);
  };

  render() {
    const { groups = [], loading = false, className = "" } = this.props;
    const { isOpen } = this.state;

    if (!groups.length && !loading) return null;

    return (
      <div ref={this.dropdownRef} className={cn("relative", className)}>
        <button
          onClick={this.toggleDropdown}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all",
            isOpen
              ? "border-black bg-black text-white"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
          )}
        >
          <HiUserGroup className="w-3.5 h-3.5" />
          <span>Groups</span>
          <HiChevronDown
            className={cn(
              "w-3 h-3 transition-transform",
              isOpen && "rotate-180",
            )}
          />
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 mt-1 w-56 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden z-50">
            <div className="p-1.5 max-h-64 overflow-y-auto">
              {loading ? (
                <div className="text-center py-4 text-xs text-slate-400">
                  Loading groups...
                </div>
              ) : groups.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-400">
                  No groups available
                </div>
              ) : (
                groups.map((group) => (
                  <button
                    key={group.id}
                    data-group-id={group.id}
                    onClick={this.handleGroupItemClick}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors text-left"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: group.color || DEFAULT_GROUP_COLOR,
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700 truncate">
                        {group.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {group.accountCount || group.accountIds?.length || 0}{" "}
                        accounts
                      </p>
                    </div>
                    <div className="flex -space-x-1">
                      {(group.accounts || []).slice(0, 3).map((acc) => (
                        <AccountAvatar
                          key={acc.id}
                          account={acc}
                          size="2xs"
                          className="border border-white"
                          showBorder={false}
                        />
                      ))}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default AccountGroupSelector;
