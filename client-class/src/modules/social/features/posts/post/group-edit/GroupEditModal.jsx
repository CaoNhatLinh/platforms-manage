import React, { Component } from "react";

import { addMinutes } from "date-fns";
import { toast } from "react-hot-toast";
import { HiXMark } from "react-icons/hi2";

import scheduleGroupsService from "../../../../services/scheduleGroupsService";
import GroupConflictBanner from "./GroupConflictBanner";
import GroupScheduleSection from "./GroupScheduleSection";
import GroupAccountSection from "./GroupAccountSection";
import GroupFooterActions from "./GroupFooterActions";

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
      isLoading: true,
      isSaving: false,
      group: null,
      posts: [],
      error: null,
      content: "",
      title: "",
      scheduleTimes: [],
      updateOptions: {
        updateAllPosts: false,
        updateDetachedSchedules: false,
      },
      conflict: null,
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

  handleRetryLoadGroup = () => {
    this.loadGroup();
  };

  loadGroup = async () => {
    const { groupId } = this.props;
    if (!groupId) return;

    this.setState({ isLoading: true, error: null });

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
      this.setState({ isLoading: false });
    }
  };

  handleSave = async () => {
    const { group, content, title, scheduleTimes, updateOptions } = this.state;
    const { onUpdated, onClose } = this.props;
    if (!group) return;

    this.setState({ isSaving: true, conflict: null });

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
      this.setState({ isSaving: false });
    }
  };

  handleResolveConflict = async (strategy) => {
    const { group, conflict } = this.state;
    const { onUpdated } = this.props;
    if (!group || !conflict) return;

    this.setState({ isSaving: true });

    try {
      if (strategy === "discard") {
        await this.loadGroup();
        this.setState({ conflict: null });
        toast.success("Reloaded with latest changes");
      } else {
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
      this.setState({ isSaving: false });
    }
  };

  handleTogglePause = async () => {
    const { group } = this.state;
    const { onUpdated } = this.props;
    if (!group) return;

    this.setState({ isSaving: true });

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
      this.setState({ isSaving: false });
    }
  };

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

    this.setState({ isSaving: true });

    try {
      await scheduleGroupsService.deleteGroup(group.id);
      toast.success("Group deleted successfully");
      onUpdated?.();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to delete group");
    } finally {
      this.setState({ isSaving: false });
    }
  };

  handleAddTime = () => {
    const newTime = addMinutes(new Date(), 30);
    this.setState((prevState) => ({
      scheduleTimes: [
        ...prevState.scheduleTimes,
        { id: `time_${Date.now()}`, value: newTime },
      ],
    }));
  };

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

  handleUpdateTime = (id, value) => {
    this.setState((prevState) => ({
      scheduleTimes: prevState.scheduleTimes.map((t) =>
        t.id === id ? { ...t, value: new Date(value) } : t,
      ),
    }));
  };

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

  handleContentChange = (e) => {
    this.setState({ content: e.target.value });
  };

  handleTitleChange = (e) => {
    this.setState({ title: e.target.value });
  };

  handleScheduleTimeChange = (e) => {
    const timeId = e.currentTarget.dataset.timeId;
    this.handleUpdateTime(timeId, e.target.value);
  };

  handleToggleAddAccount = () => {
    this.setState((prevState) => ({
      showAddAccount: !prevState.showAddAccount,
    }));
  };

  handleRemoveTimeFromData = (e) => {
    const timeId = e.currentTarget.dataset.timeId;
    this.handleRemoveTime(timeId);
  };

  handleAddAccountFromData = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    this.handleAddAccount(accountId);
  };

  handleRemoveAccountFromData = (e) => {
    const accountId = e.currentTarget.dataset.accountId;
    this.handleRemoveAccount(accountId);
  };

  handleUpdateAllPostsChange = (e) => {
    this.setState((prevState) => ({
      updateOptions: {
        ...prevState.updateOptions,
        updateAllPosts: e.target.checked,
      },
    }));
  };

  handleUpdateDetachedSchedulesChange = (e) => {
    this.setState((prevState) => ({
      updateOptions: {
        ...prevState.updateOptions,
        updateDetachedSchedules: e.target.checked,
      },
    }));
  };

  render() {
    const { isOpen, onClose, socialAccounts = [] } = this.props;
    const {
      isLoading,
      isSaving,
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

    const availableAccounts = socialAccounts.filter(
      (acc) =>
        acc.provider === group?.platform &&
        !group?.accountIds?.includes(acc.id),
    );

    const groupAccounts = socialAccounts.filter((acc) =>
      group?.accountIds?.includes(acc.id),
    );

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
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

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-red-500">{error}</p>
                <button
                  onClick={this.handleRetryLoadGroup}
                  className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                <GroupConflictBanner
                  conflict={conflict}
                  isSaving={isSaving}
                  onResolve={this.handleResolveConflict}
                />

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Content
                  </label>
                  <textarea
                    value={content}
                    onChange={this.handleContentChange}
                    rows={4}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    placeholder="Enter post content..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={this.handleTitleChange}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Optional title..."
                  />
                </div>

                <GroupScheduleSection
                  scheduleTimes={scheduleTimes}
                  onAddTime={this.handleAddTime}
                  onRemoveTime={this.handleRemoveTimeFromData}
                  onUpdateTime={this.handleScheduleTimeChange}
                />

                <GroupAccountSection
                  groupAccounts={groupAccounts}
                  availableAccounts={availableAccounts}
                  showAddAccount={showAddAccount}
                  addingAccount={addingAccount}
                  removingAccount={removingAccount}
                  onToggleAddAccount={this.handleToggleAddAccount}
                  onAddAccount={this.handleAddAccountFromData}
                  onRemoveAccount={this.handleRemoveAccountFromData}
                />

                <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                  <h4 className="text-sm font-medium text-slate-700">
                    Update Options
                  </h4>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={updateOptions.updateAllPosts}
                      onChange={this.handleUpdateAllPostsChange}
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
                      onChange={this.handleUpdateDetachedSchedulesChange}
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

          <GroupFooterActions
            group={group}
            isSaving={isSaving}
            isLoading={isLoading}
            conflict={conflict}
            onTogglePause={this.handleTogglePause}
            onDelete={this.handleDeleteGroup}
            onSave={this.handleSave}
            onClose={onClose}
          />
        </div>
      </div>
    );
  }
}

export default GroupEditModal;
