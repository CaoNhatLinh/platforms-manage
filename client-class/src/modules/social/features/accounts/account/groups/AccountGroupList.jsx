import React, { Component } from "react";
import {
  HiChevronRight,
  HiMagnifyingGlass,
  HiPencil,
  HiPlus,
  HiTrash,
  HiUserGroup,
} from "react-icons/hi2";

import PlatformBadge from "../../../shared/badges/PlatformBadge";
import { Button, Skeleton } from "../../../shared/ui";
import AccountAvatar from "../AccountAvatar";
import { formatProviderLabel } from "../../../../utils/platformUtils";
import { cn } from "../../../../utils/uiUtils";

class AccountGroupList extends Component {
  constructor(props) {
    super(props);
    this.state = {
      searchTerm: "",
      expandedGroupId: null,
    };
  }

  handleToggleExpand = (groupId) => {
    this.setState((prev) => ({
      expandedGroupId: prev.expandedGroupId === groupId ? null : groupId,
    }));
  };

  handleSearchChange = (e) => {
    this.setState({ searchTerm: e.target.value });
  };

  handleGroupHeaderClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    this.handleToggleExpand(groupId);
  };

  handleActionsClick = (e) => {
    e.stopPropagation();
  };

  handleEditClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    const { groups = [] } = this.props;
    const group = groups.find((g) => g.id === groupId);
    if (group) this.props.onEdit(group);
  };

  handleDeleteClick = (e) => {
    const groupId = e.currentTarget.dataset.groupId;
    const { groups = [] } = this.props;
    const group = groups.find((g) => g.id === groupId);
    if (group) this.props.onDelete(group);
  };

  renderSkeletons = () => {
    return (
      <div className="p-5 space-y-4">
        <div className="flex gap-3 mb-5">
          <Skeleton height="44px" className="flex-1" />
          <Skeleton width="120px" height="44px" />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="border-2 border-slate-50 p-4 space-y-3">
            <div className="flex items-center gap-4">
              <Skeleton width="16px" height="16px" />
              <div className="flex-1 space-y-2">
                <Skeleton width="40%" height="12px" />
                <Skeleton width="60%" height="8px" />
              </div>
              <div className="flex gap-2">
                <Skeleton width="24px" height="24px" />
                <Skeleton width="24px" height="24px" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  render() {
    const { groups = [], loading, onEdit, onDelete, onCreate } = this.props;
    const { searchTerm, expandedGroupId } = this.state;

    if (loading) {
      return this.renderSkeletons();
    }

    const query = searchTerm.toLowerCase();
    const filteredGroups = groups.filter(
      (g) =>
        g.name.toLowerCase().includes(query) ||
        (g.description && g.description.toLowerCase().includes(query)),
    );

    return (
      <div className="p-5 space-y-4">
        <div className="flex items-center gap-3 mb-5">
          <div className="relative flex-1">
            <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={this.handleSearchChange}
              placeholder="Search clusters..."
              className="w-full pl-9 pr-3 py-2.5 text-xs font-bold border-2 border-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-300 transition-all"
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={onCreate}
            icon={<HiPlus className="w-4 h-4" />}
            className="rounded-lg text-xs font-bold"
          >
            New Cluster
          </Button>
        </div>

        {filteredGroups.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-slate-100 rounded-xl">
            <HiUserGroup className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <p className="text-sm font-bold text-slate-500">
              No Clusters Found
            </p>
            <p className="text-xs font-medium text-slate-400 mt-2">
              Create a new cluster to organize your accounts
            </p>
          </div>
        ) : (
          filteredGroups.map((group) => {
            const isExpanded = expandedGroupId === group.id;
            return (
              <div
                key={group.id}
                className="border-2 border-slate-100 rounded-xl overflow-hidden hover:border-indigo-200 hover:shadow-lg transition-all duration-300 group"
              >
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-slate-50/50 transition-colors"
                  data-group-id={group.id}
                  onClick={this.handleGroupHeaderClick}
                >
                  <div
                    className="w-4 h-4 rounded-full flex-shrink-0 border-2 border-white shadow-md"
                    style={{ backgroundColor: group.color || "#94A3B8" }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] font-bold text-slate-400">
                        ID: {(group.id || "").slice(0, 4)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight truncate">
                      {group.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      {group.accountCount || 0} node
                      {(group.accountCount || 0) !== 1 ? "s" : ""}
                      {group.description && (
                        <span className="normal-case font-medium">
                          {" "}
                          | {group.description}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex -space-x-1.5 mr-2">
                    {(group.accounts || []).slice(0, 4).map((acc) => (
                      <div key={acc.id} className="relative">
                        <AccountAvatar
                          account={acc}
                          size="xs"
                          className="border border-white rounded-full"
                          showBorder={false}
                        />
                      </div>
                    ))}
                    {(group.accountCount || 0) > 4 && (
                      <div className="w-6 h-6 rounded-full border border-white bg-slate-100 flex items-center justify-center text-[9px] font-bold text-slate-500">
                        +{group.accountCount - 4}
                      </div>
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1"
                    onClick={this.handleActionsClick}
                  >
                    <button
                      data-group-id={group.id}
                      onClick={this.handleEditClick}
                      className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Edit group"
                    >
                      <HiPencil className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                    <button
                      data-group-id={group.id}
                      onClick={this.handleDeleteClick}
                      className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete group"
                    >
                      <HiTrash className="w-3.5 h-3.5 text-slate-400 hover:text-red-500" />
                    </button>
                  </div>
                  <HiChevronRight
                    className={cn(
                      "w-4 h-4 text-slate-300 transition-transform",
                      isExpanded && "rotate-90",
                    )}
                  />
                </div>

                {isExpanded && (
                  <div className="border-t-2 border-slate-50 bg-slate-50/30 p-4 animate-in slide-in-from-top duration-300">
                    {(group.accounts || []).length > 0 ? (
                      <div className="grid grid-cols-2 gap-2">
                        {group.accounts.map((acc) => (
                          <div
                            key={acc.id}
                            className="flex items-center gap-3 bg-white rounded-lg p-2 border border-slate-100 hover:border-indigo-100 transition-all"
                          >
                            <div className="relative flex-shrink-0">
                              <AccountAvatar
                                account={acc}
                                size="sm"
                                showBorder={false}
                                className="rounded-full"
                              />
                              <PlatformBadge
                                platform={acc.provider}
                                className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full"
                                showBackground
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-700 truncate">
                                {acc.name}
                              </p>
                              <p className="text-[10px] font-medium text-slate-400">
                                {formatProviderLabel(acc.provider)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-slate-400 text-center py-4">
                        No accounts in this cluster
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    );
  }
}

export default AccountGroupList;
