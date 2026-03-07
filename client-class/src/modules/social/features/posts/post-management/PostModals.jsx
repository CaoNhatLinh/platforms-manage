import React, { Component } from "react";

import Composer from "../../content/composer/Composer";
import { PlannerPostDetailModal as PostDetailModal } from "../planner";
import ConfirmModal from "../../shared/modals/ConfirmModal";
import GroupEditModal from "../post/group-edit";
import RescheduleModal from "../post/modals/ManagementRescheduleModal";
import { truncateText } from "../../../utils/formatters";

/**
 * PostModals
 * Responsibility: Renders all shared modals used by PostManagement.
 * Pure rendering component – all state lives in the parent coordinator.
 *
 * Props:
 *   isCreatePostModalOpen, editingPost, accounts, createStoryMode
 *   onCloseCreateComposer, onPostCreated
 *   onCloseEditComposer, onEditPostCreated
 *   selectedPost, isDetailModalOpen, onCloseDetail, onDeleteWithConfirm, onRefresh
 *   confirmDeletePost, onCloseConfirmDelete, onConfirmDelete
 *   confirmDuplicatePost, isDuplicating, onCloseConfirmDuplicate, onConfirmDuplicate
 *   isGroupEditModalOpen, selectedGroupId, onCloseGroupEdit, onGroupUpdated
 *   isRescheduleModalOpen, rescheduleDate, rescheduleTime,
 *     onCloseReschedule, onRescheduleDateChange, onRescheduleTimeChange, onConfirmReschedule, isRescheduleLoading
 */
class PostModals extends Component {
  render() {
    const {
      isCreatePostModalOpen,
      editingPost,
      accounts,
      createStoryMode,
      onCloseCreateComposer,
      onPostCreated,
      onCloseEditComposer,
      onEditPostCreated,
      selectedPost,
      isDetailModalOpen,
      onCloseDetail,
      onDeleteWithConfirm,
      onRefresh,
      confirmDeletePost,
      onCloseConfirmDelete,
      onConfirmDelete,
      confirmDuplicatePost,
      isDuplicating,
      onCloseConfirmDuplicate,
      onConfirmDuplicate,
      isGroupEditModalOpen,
      selectedGroupId,
      onCloseGroupEdit,
      onGroupUpdated,
      isRescheduleModalOpen,
      rescheduleDate,
      rescheduleTime,
      onCloseReschedule,
      onRescheduleDateChange,
      onRescheduleTimeChange,
      onConfirmReschedule,
      isRescheduleLoading,
    } = this.props;

    return (
      <>
        {isCreatePostModalOpen && !editingPost && (
          <Composer
            isOpen={isCreatePostModalOpen}
            onClose={onCloseCreateComposer}
            socialAccounts={accounts}
            onPostCreated={onPostCreated}
            initialIsStory={createStoryMode || false}
          />
        )}

        {editingPost && (
          <Composer
            isOpen={!!editingPost}
            onClose={onCloseEditComposer}
            socialAccounts={accounts}
            initialPost={editingPost}
            onPostCreated={onEditPostCreated}
          />
        )}

        <PostDetailModal
          isOpen={isDetailModalOpen}
          post={selectedPost}
          onClose={onCloseDetail}
          onDelete={onDeleteWithConfirm}
          onRefresh={onRefresh}
        />

        <ConfirmModal
          isOpen={!!confirmDeletePost}
          onClose={onCloseConfirmDelete}
          onConfirm={onConfirmDelete}
          title="Delete Post"
          message={`Are you sure you want to delete this post${confirmDeletePost?.content ? ` "${truncateText(confirmDeletePost.content, 60)}"` : ""}? This action cannot be undone.`}
          confirmText="Delete"
          cancelText="Cancel"
          type="danger"
        />

        <ConfirmModal
          isOpen={!!confirmDuplicatePost}
          onClose={onCloseConfirmDuplicate}
          onConfirm={onConfirmDuplicate}
          title="Duplicate Post"
          message={`Duplicate this post${confirmDuplicatePost?.content ? ` "${truncateText(confirmDuplicatePost.content, 60)}"` : ""}? A copy will be saved to Drafts.`}
          confirmText={isDuplicating ? "Duplicating…" : "Duplicate"}
          cancelText="Cancel"
          type="info"
        />

        <GroupEditModal
          isOpen={isGroupEditModalOpen}
          groupId={selectedGroupId}
          onClose={onCloseGroupEdit}
          onUpdated={onGroupUpdated}
          socialAccounts={accounts}
        />

        <RescheduleModal
          isOpen={isRescheduleModalOpen}
          onClose={onCloseReschedule}
          rescheduleDate={rescheduleDate}
          rescheduleTime={rescheduleTime}
          onDateChange={onRescheduleDateChange}
          onTimeChange={onRescheduleTimeChange}
          onConfirm={onConfirmReschedule}
          isLoading={isRescheduleLoading}
        />
      </>
    );
  }
}

export default PostModals;
