/**
 * GroupEditModal - Edit Schedule Group
 *
 * Modal for editing a schedule group's content, schedule times, and accounts
 * Supports version conflict detection and resolution
 */
import React, { Component } from "react";
import {
  HiXMark,
  HiCalendarDays,
  HiPlus,
  HiTrash,
  HiPause,
  HiPlay,
  HiExclamationTriangle,
  HiUserPlus,
  HiUserMinus,
  HiCheck,
  HiArrowPath,
} from "react-icons/hi2";
import { format, addMinutes } from "date-fns";
import { toast } from "react-hot-toast";
import scheduleGroupsService from "@/shared/services/scheduleGroupsService";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";

// Status badge colors
const STATUS_COLORS = {
  active: "bg-green-100 text-green-700 border-green-200",
  paused: "bg-yellow-100 text-yellow-700 border-yellow-200",
  partial: "bg-orange-100 text-orange-700 border-orange-200",
  completed: "bg-slate-100 text-slate-500 border-slate-200",
  archived: "bg-red-100 text-red-700 border-red-200",
};

const STATUS_LABELS = {
  active: "Active",
  paused: "Paused",
  partial: "Partial (Some Failed)",
  completed: "Completed",
  archived: "Archived",
};

class GroupEditModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      // Loading state
      loading: true,
      saving: false,
      group: null,
      posts: [],
      error: null,

      // Edit state
      content: "",
      title: "",
      scheduleTimes: [],
      updateOptions: {
        updateAllPosts: false,
        updateDetachedSchedules: false,
      },

      // Conflict state
      conflict: null,

      // Account management
      showAddAccount: false,
      addingAccount: false,
      removingAccount: null,
    };
  }

  componentDidMount() {
    if (this.props.isOpen && this.props.groupId) {
      this.loadGroup();
    }
  }

  componentDidUpdate(prevProps) {
    if (
      this.props.isOpen &&
      this.props.groupId &&
      (prevProps.isOpen !== this.props.isOpen ||
        prevProps.groupId !== this.props.groupId)
    ) {
      this.loadGroup();
    }
  }

  // Load group data
  loadGroup = async () => {
    const { groupId } = this.props;
    if (!groupId) return;

    this.setState({ loading: true, error: null });

    try {
      const data = await scheduleGroupsService.getGroup(groupId);
      this.setState({
        group: data.group,
        posts: data.posts || [],
        content: data.group.content || "",
        title: data.group.title || "",
        scheduleTimes: (data.group.scheduleTimes || []).map((t, i) => ({
          id: `time_${i}`,
          value: new Date(t),
        })),
      });
    } catch (err) {
      this.setState({ error: err.message || "Failed to load group" });
      toast.error("Failed to load group");
    } finally {
      this.setState({ loading: false });
    }
  };

  // Save changes
  handleSave = async () => {
    const { group, content, title, scheduleTimes, updateOptions } = this.state;
    const { onUpdated, onClose } = this.props;
    if (!group) return;

    this.setState({ saving: true, conflict: null });

    try {
      const result = await scheduleGroupsService.updateGroup(group.id, {
        expectedVersion: group.version,
        content: content !== group.content ? content : undefined,
        title: title !== group.title ? title : undefined,
        scheduleTimes: scheduleTimes.map((t) => t.value),
        ...updateOptions,
      });

      if (result.isConflict) {
        this.setState({
          conflict: {
            currentVersion: result.currentVersion,
            currentGroup: result.currentGroup,
            message: result.message,
          },
        });
        toast.error("Conflict detected - please resolve");
      } else {
        toast.success(
          `Group updated (${result.postsUpdated || 0} posts affected)`,
        );
        onUpdated?.();
        onClose();
      }
    } catch (err) {
      toast.error(err.message || "Failed to save");
    } finally {
      this.setState({ saving: false });
    }
  };

  // Resolve conflict
  handleResolveConflict = async (strategy) => {
    const { group, conflict } = this.state;
    const { onUpdated } = this.props;
    if (!group || !conflict) return;

    this.setState({ saving: true });

    try {
      if (strategy === "discard") {
        // Reload with latest data
        await this.loadGroup();
        this.setState({ conflict: null });
        toast.success("Reloaded with latest changes");
      } else {
        // Re-apply changes on latest version
        const result = await scheduleGroupsService.resolveConflict(group.id, {
          strategy: "reapply",
          pendingChanges: {
            content: this.state.content,
            title: this.state.title,
            scheduleTimes: this.state.scheduleTimes.map((t) => t.value),
          },
        });

        this.setState({ group: result.group, conflict: null });
        toast.success("Changes applied successfully");
        onUpdated?.();
      }
    } catch (err) {
      toast.error(err.message || "Failed to resolve conflict");
    } finally {
      this.setState({ saving: false });
    }
  };

  // Pause/Resume
  handleTogglePause = async () => {
    const { group } = this.state;
    const { onUpdated } = this.props;
    if (!group) return;

    this.setState({ saving: true });

    try {
      if (group.status === "paused") {
        const result = await scheduleGroupsService.resumeGroup(group.id);
        this.setState({ group: result.group });
        toast.success(`Group resumed (${result.postsResumed || 0} posts)`);
      } else {
        const result = await scheduleGroupsService.pauseGroup(group.id);
        this.setState({ group: result.group });
        toast.success(`Group paused (${result.postsPaused || 0} posts)`);
      }
      onUpdated?.();
    } catch (err) {
      toast.error(err.message || "Failed to toggle pause");
    } finally {
      this.setState({ saving: false });
    }
  };

  // Delete Group
  handleDeleteGroup = async () => {
    const { group } = this.state;
    const { onUpdated, onClose } = this.props;
    if (!group) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this group? All pending posts will be cancelled/archived.",
      )
    ) {
      return;
    }

    this.setState({ saving: true });

    try {
      await scheduleGroupsService.deleteGroup(group.id);
      toast.success("Group deleted successfully");
      onUpdated?.();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to delete group");
    } finally {
      this.setState({ saving: false });
    }
  };

  // Add schedule time
  handleAddTime = () => {
    const newTime = addMinutes(new Date(), 30);
    this.setState((prevState) => ({
      scheduleTimes: [
        ...prevState.scheduleTimes,
        { id: `time_${Date.now()}`, value: newTime },
      ],
    }));
  };

  // Remove schedule time
  handleRemoveTime = (id) => {
    const { scheduleTimes } = this.state;
    if (scheduleTimes.length <= 1) {
      toast.error("Group must have at least one schedule time");
      return;
    }
    this.setState({
      scheduleTimes: scheduleTimes.filter((t) => t.id !== id),
    });
  };

  // Update schedule time
  handleUpdateTime = (id, value) => {
    this.setState((prevState) => ({
      scheduleTimes: prevState.scheduleTimes.map((t) =>
        t.id === id ? { ...t, value: new Date(value) } : t,
      ),
    }));
  };

  // Add account
  handleAddAccount = async (accountId) => {
    const { group } = this.state;
    const { onUpdated } = this.props;
    if (!group) return;

    this.setState({ addingAccount: true });

    try {
      const result = await scheduleGroupsService.addAccount(
        group.id,
        accountId,
      );
      toast.success(`Account added (${result.postsCreated} posts created)`);
      await this.loadGroup();
      this.setState({ showAddAccount: false });
      onUpdated?.();
    } catch (err) {
      toast.error(err.message || "Failed to add account");
    } finally {
      this.setState({ addingAccount: false });
    }
  };

  // Remove account
  handleRemoveAccount = async (accountId) => {
    const { group } = this.state;
    const { onUpdated } = this.props;
    if (!group) return;

    this.setState({ removingAccount: accountId });

    try {
      const result = await scheduleGroupsService.removeAccount(
        group.id,
        accountId,
      );
      toast.success(`Account removed (${result.postsDeleted} posts deleted)`);
      await this.loadGroup();
      onUpdated?.();
    } catch (err) {
      toast.error(err.message || "Failed to remove account");
    } finally {
      this.setState({ removingAccount: null });
    }
  };

  render() {
    const { isOpen, onClose, socialAccounts = [] } = this.props;
    const {
      loading,
      saving,
      group,
      posts,
      error,
      content,
      title,
      scheduleTimes,
      updateOptions,
      conflict,
      showAddAccount,
      addingAccount,
      removingAccount,
    } = this.state;

    if (!isOpen) return null;

    // Available accounts (not already in group)
    const availableAccounts = socialAccounts.filter(
      (acc) =>
        acc.provider === group?.platform &&
        !group?.accountIds?.includes(acc.id),
    );

    // Group accounts with details
    const groupAccounts = socialAccounts.filter((acc) =>
      group?.accountIds?.includes(acc.id),
    );

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold text-slate-800">
                Edit Schedule Group
              </h2>
              {group && (
                <span
                  className={`px-2 py-0.5 text-xs font-medium rounded-full border ${STATUS_COLORS[group.status] || STATUS_COLORS.active}`}
                >
                  {STATUS_LABELS[group.status] || group.status}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <HiXMark size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-red-500">{error}</p>
                <button
                  onClick={this.loadGroup}
                  className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                {/* Conflict Alert */}
                {conflict && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <HiExclamationTriangle
                        className="text-amber-500 flex-shrink-0 mt-0.5"
                        size={20}
                      />
                      <div className="flex-1">
                        <h4 className="font-medium text-amber-800">
                          Conflict Detected
                        </h4>
                        <p className="text-sm text-amber-600 mt-1">
                          {conflict.message ||
                            "This group was modified by another session."}
                        </p>
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() =>
                              this.handleResolveConflict("discard")
                            }
                            disabled={saving}
                            className="px-3 py-1.5 text-sm bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200"
                          >
                            <HiArrowPath className="inline mr-1" size={14} />
                            Reload Latest
                          </button>
                          <button
                            onClick={() =>
                              this.handleResolveConflict("reapply")
                            }
                            disabled={saving}
                            className="px-3 py-1.5 text-sm bg-amber-500 text-white rounded-md hover:bg-amber-600"
                          >
                            <HiCheck className="inline mr-1" size={14} />
                            Apply My Changes
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Content Section */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Content
                  </label>
                  <textarea
                    value={content}
                    onChange={(e) => this.setState({ content: e.target.value })}
                    rows={4}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    placeholder="Enter post content..."
                  />
                </div>

                {/* Title (Optional) */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => this.setState({ title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Optional title..."
                  />
                </div>

                {/* Schedule Times */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                      <HiCalendarDays className="text-blue-500" />
                      Schedule Times ({scheduleTimes.length})
                    </label>
                    <button
                      onClick={this.handleAddTime}
                      className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded-md"
                    >
                      <HiPlus size={14} />
                      Add Time
                    </button>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {scheduleTimes.map((time, index) => (
                      <div key={time.id} className="flex items-center gap-2">
                        <span className="w-6 text-xs text-slate-400 text-center">
                          {index + 1}.
                        </span>
                        <input
                          type="datetime-local"
                          value={format(time.value, "yyyy-MM-dd'T'HH:mm")}
                          onChange={(e) =>
                            this.handleUpdateTime(time.id, e.target.value)
                          }
                          min={format(
                            addMinutes(new Date(), 10),
                            "yyyy-MM-dd'T'HH:mm",
                          )}
                          className="flex-1 px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          onClick={() => this.handleRemoveTime(time.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md"
                        >
                          <HiTrash size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Accounts Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-slate-700">
                      Accounts ({groupAccounts.length})
                    </label>
                    {availableAccounts.length > 0 && (
                      <button
                        onClick={() =>
                          this.setState((prevState) => ({
                            showAddAccount: !prevState.showAddAccount,
                          }))
                        }
                        className="flex items-center gap-1 px-2 py-1 text-xs text-green-600 hover:bg-green-50 rounded-md"
                      >
                        <HiUserPlus size={14} />
                        Add Account
                      </button>
                    )}
                  </div>

                  {/* Add Account Dropdown */}
                  {showAddAccount && (
                    <div className="mb-3 p-3 bg-green-50 border border-green-100 rounded-lg">
                      <p className="text-xs text-green-700 mb-2">
                        Select account to add (only future schedule times will
                        be created):
                      </p>
                      <div className="space-y-1">
                        {availableAccounts.map((acc) => (
                          <button
                            key={acc.id}
                            onClick={() => this.handleAddAccount(acc.id)}
                            disabled={addingAccount}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left bg-white border border-green-200 rounded-md hover:bg-green-50"
                          >
                            <AccountAvatar
                              account={acc}
                              size="xs"
                              showBorder={false}
                            />
                            <span>{acc.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Account List */}
                  <div className="space-y-2">
                    {groupAccounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          <AccountAvatar
                            account={acc}
                            size="xs"
                            showBorder={false}
                          />
                          <span className="text-sm text-slate-700">
                            {acc.name}
                          </span>
                        </div>
                        <button
                          onClick={() => this.handleRemoveAccount(acc.id)}
                          disabled={
                            removingAccount === acc.id ||
                            groupAccounts.length <= 1
                          }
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

                {/* Update Options */}
                <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                  <h4 className="text-sm font-medium text-slate-700">
                    Update Options
                  </h4>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={updateOptions.updateAllPosts}
                      onChange={(e) =>
                        this.setState((prevState) => ({
                          updateOptions: {
                            ...prevState.updateOptions,
                            updateAllPosts: e.target.checked,
                          },
                        }))
                      }
                      className="mt-0.5 rounded border-slate-300"
                    />
                    <div>
                      <span className="text-sm text-slate-700">
                        Override customized posts
                      </span>
                      <p className="text-xs text-slate-500">
                        Apply changes to posts with custom content
                      </p>
                    </div>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={updateOptions.updateDetachedSchedules}
                      onChange={(e) =>
                        this.setState((prevState) => ({
                          updateOptions: {
                            ...prevState.updateOptions,
                            updateDetachedSchedules: e.target.checked,
                          },
                        }))
                      }
                      className="mt-0.5 rounded border-slate-300"
                    />
                    <div>
                      <span className="text-sm text-slate-700">
                        Update manually rescheduled
                      </span>
                      <p className="text-xs text-slate-500">
                        Include posts that were dragged on calendar
                      </p>
                    </div>
                  </label>
                </div>

                {/* Posts Summary */}
                {posts.length > 0 && (
                  <div className="text-xs text-slate-500">
                    <span className="font-medium">{posts.length} posts</span> in
                    this group
                    {" • "}
                    <span className="text-green-600">
                      {posts.filter((p) => p.status === "scheduled").length}{" "}
                      scheduled
                    </span>
                    {" • "}
                    <span className="text-blue-600">
                      {posts.filter((p) => p.status === "published").length}{" "}
                      published
                    </span>
                    {posts.some((p) => p.status === "failed") && (
                      <>
                        {" • "}
                        <span className="text-red-600">
                          {posts.filter((p) => p.status === "failed").length}{" "}
                          failed
                        </span>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
            <div>
              {group && group.status !== "completed" && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={this.handleTogglePause}
                    disabled={saving}
                    className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors ${
                      group.status === "paused"
                        ? "bg-green-100 text-green-700 hover:bg-green-200"
                        : "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                    }`}
                  >
                    {group.status === "paused" ? (
                      <>
                        <HiPlay size={16} />
                        Resume Group
                      </>
                    ) : (
                      <>
                        <HiPause size={16} />
                        Pause Group
                      </>
                    )}
                  </button>

                  <button
                    onClick={this.handleDeleteGroup}
                    disabled={saving}
                    className="flex items-center gap-2 px-3 py-2 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                    title="Delete/Archive Group"
                  >
                    <HiTrash size={16} />
                    Delete Group
                  </button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={this.handleSave}
                disabled={saving || loading || !!conflict}
                className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                )}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default GroupEditModal;
