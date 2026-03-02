/**
 * AccountGroupManager
 *
 * Modal container for managing account groups.
 * Orchestrates list/form views using sub-components.
 */

import React, { Component } from "react";
import { HiXMark, HiUserGroup } from "react-icons/hi2";
import { toast } from "react-hot-toast";
import { accountGroupsService } from "@/shared/services/accountGroupsService";
import ConfirmModal from "@/shared/components/modals/ConfirmModal";
import { Button } from "@/shared/components/ui";
import AccountGroupList from "./AccountGroupList";
import AccountGroupForm from "./AccountGroupForm";

class AccountGroupManager extends Component {
  _fetchId = 0;

  constructor(props) {
    super(props);
    this.state = {
      groups: [],
      loading: true,
      saving: false,
      deleting: false,
      showForm: false,
      editingGroup: null,
      confirmModal: { isOpen: false, groupId: null, groupName: "" },
    };
    this.formRef = React.createRef();
  }

  componentDidMount() {
    this.fetchGroups();
    document.addEventListener("keydown", this.handleKeyDown);
  }

  componentWillUnmount() {
    document.removeEventListener("keydown", this.handleKeyDown);
  }

  handleKeyDown = (e) => {
    const { showForm, saving } = this.state;

    // Escape to close form or modal
    if (e.key === "Escape") {
      if (showForm) {
        this.handleCloseForm();
      } else {
        this.props.onClose();
      }
    }

    // Ctrl+S to save when in form (Mac MetaKey support)
    if ((e.ctrlKey || e.metaKey) && e.key === "s" && showForm && !saving) {
      e.preventDefault();
      this.handleSave();
    }

    // N to create new when in list (avoid when typing in search)
    if (
      e.key === "n" &&
      !showForm &&
      document.activeElement.tagName !== "INPUT"
    ) {
      e.preventDefault();
      this.handleOpenCreateForm();
    }
  };

  fetchGroups = async () => {
    const fetchId = ++this._fetchId;
    try {
      this.setState({ loading: true });
      const result = await accountGroupsService.getGroups({ limit: 100 });
      // Discard stale response if a newer fetch was triggered
      if (fetchId !== this._fetchId) return;
      this.setState({ groups: result.data || [], loading: false });
    } catch {
      if (fetchId !== this._fetchId) return;
      toast.error("Failed to load account groups");
      this.setState({ loading: false });
    }
  };

  handleOpenCreateForm = () => {
    this.setState({ showForm: true, editingGroup: null });
  };

  handleOpenEditForm = (group) => {
    this.setState({ showForm: true, editingGroup: group });
  };

  handleCloseForm = () => {
    this.setState({ showForm: false, editingGroup: null });
  };

  handleSave = async () => {
    const { editingGroup } = this.state;
    const formData = this.formRef.current?.getFormData();
    if (!formData || !formData.name) {
      toast.error("Group name is required");
      return;
    }

    this.setState({ saving: true });

    try {
      if (editingGroup) {
        // Update group info
        await accountGroupsService.updateGroup(editingGroup.id, {
          name: formData.name,
          description: formData.description,
          color: formData.color,
        });

        // Batch sync account memberships (atomic, parallel-safe)
        const syncResult = await accountGroupsService.syncGroupAccounts(
          editingGroup.id,
          editingGroup.accountIds || [],
          formData.accountIds,
        );

        if (syncResult.failed > 0) {
          toast.error(`${syncResult.failed} account(s) failed to sync`);
        }

        toast.success(`Group "${formData.name}" updated`);
      } else {
        await accountGroupsService.createGroup({
          name: formData.name,
          description: formData.description || "",
          color: formData.color,
          accountIds: formData.accountIds,
        });
        toast.success(`Group "${formData.name}" created`);
      }

      this.handleCloseForm();
      await this.fetchGroups();
      this.props.onGroupsChanged?.();
    } catch {
      toast.error(
        editingGroup ? "Failed to update group" : "Failed to create group",
      );
    } finally {
      this.setState({ saving: false });
    }
  };

  handleDeleteGroup = (group) => {
    this.setState({
      confirmModal: { isOpen: true, groupId: group.id, groupName: group.name },
    });
  };

  confirmDelete = async () => {
    const { confirmModal, deleting } = this.state;
    if (deleting) return;
    this.setState({ deleting: true });
    try {
      await accountGroupsService.deleteGroup(confirmModal.groupId);
      toast.success(`Group "${confirmModal.groupName}" deleted`);
      await this.fetchGroups();
      this.props.onGroupsChanged?.();
    } catch {
      toast.error("Failed to delete group");
    } finally {
      this.setState({
        deleting: false,
        confirmModal: { isOpen: false, groupId: null, groupName: "" },
      });
    }
  };

  render() {
    const { accounts = [], onClose } = this.props;
    const { groups, loading, saving, showForm, editingGroup, confirmModal } =
      this.state;

    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-transparent backdrop-blur-md animate-in fade-in duration-200">
        <div
          className="absolute inset-0 bg-slate-900/40"
          onClick={showForm ? this.handleCloseForm : onClose}
        />
        <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden mx-4 border-2 border-slate-900 animate-in zoom-in-95 duration-300">
          {/* Header */}
          <div className="flex items-center justify-between px-8 py-6 border-b-2 border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-5">
              <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center border-2 border-indigo-100 text-indigo-600 shadow-[2px_2px_0px_0px_rgba(79,70,229,0.1)]">
                <HiUserGroup className="w-6 h-6" />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-bold text-indigo-500 mb-1">
                  Cluster Management
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  {showForm
                    ? editingGroup
                      ? "Modify Cluster Group"
                      : "New Cluster Group"
                    : "Account Clusters"}
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {showForm
                    ? "Update group details and connected accounts"
                    : "Organize your accounts into logical groups"}
                </p>
              </div>
            </div>
            <button
              onClick={showForm ? this.handleCloseForm : onClose}
              className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all border border-transparent hover:border-rose-100 rounded-lg"
            >
              <HiXMark className="w-6 h-6" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto bg-white">
            {showForm ? (
              <AccountGroupForm
                ref={this.formRef}
                editingGroup={editingGroup}
                accounts={accounts}
              />
            ) : (
              <AccountGroupList
                groups={groups}
                loading={loading}
                onEdit={this.handleOpenEditForm}
                onDelete={this.handleDeleteGroup}
                onCreate={this.handleOpenCreateForm}
              />
            )}
          </div>

          {/* Footer */}
          {showForm && (
            <div className="px-8 py-5 border-t-2 border-slate-100 flex items-center justify-end gap-4 bg-slate-50/30">
              <Button
                variant="ghost"
                onClick={this.handleCloseForm}
                disabled={saving}
                className="text-xs font-bold px-6 py-2.5 rounded-lg"
              >
                Cancel
              </Button>
              <Button
                onClick={this.handleSave}
                disabled={saving}
                className="bg-black text-white text-xs font-bold px-8 py-2.5 rounded-lg hover:bg-slate-800 transition-all active:scale-[0.98] shadow-sm"
              >
                {saving ? (
                  <span className="flex items-center gap-2">
                    <HiUserGroup className="w-3.5 h-3.5 animate-pulse" />
                    Saving...
                  </span>
                ) : editingGroup ? (
                  "Save Changes"
                ) : (
                  "Create Cluster"
                )}
              </Button>
            </div>
          )}
        </div>

        <ConfirmModal
          isOpen={confirmModal.isOpen}
          onClose={() =>
            this.setState({
              confirmModal: { isOpen: false, groupId: null, groupName: "" },
            })
          }
          onConfirm={this.confirmDelete}
          title="Delete Cluster?"
          message={`This will permanently remove the cluster "${confirmModal.groupName}". Connected accounts will remain available.`}
          confirmText="Delete"
          cancelText="Cancel"
          type="danger"
        />
      </div>
    );
  }
}

export default AccountGroupManager;
