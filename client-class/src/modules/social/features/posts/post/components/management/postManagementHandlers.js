import { toast } from "react-hot-toast";
import { postsQueueManager } from "../../../../../services/postsQueueManager";
import { postsService } from "../../../../../services/postsService";
import { truncateText } from "../../../../../utils/formatters";
import { logError } from "../../../../../utils/logger";

// ── Selection / Bulk ──

export function handleSelectPost(setState, postId) {
  setState((prev) => {
    const newSelected = new Set(prev.selectedPostIds);
    if (newSelected.has(postId)) newSelected.delete(postId);
    else newSelected.add(postId);
    return { selectedPostIds: newSelected, isSelectAll: false };
  });
}

export function handleSelectAll(setState, posts) {
  setState((prev) =>
    prev.isSelectAll
      ? { selectedPostIds: new Set(), isSelectAll: false }
      : { selectedPostIds: new Set(posts.map((p) => p.id)), isSelectAll: true },
  );
}

export async function handleBulkAction(setState, selectedPostIds, action, fetchPosts) {
  if (selectedPostIds.size === 0) {
    toast.error("Please select at least one post");
    return;
  }
  const postIds = Array.from(selectedPostIds);
  setState({ isBulkProcessing: true, bulkProgress: 10 });
  try {
    setState({ bulkProgress: 30 });
    switch (action) {
      case "delete": {
        for (const id of postIds) postsQueueManager.addDeleteToQueue(id, "Bulk Op");
        setState({ bulkProgress: 80 });
        await new Promise((r) => setTimeout(r, 300));
        toast.success(`${postIds.length} posts queued for deletion`);
        break;
      }
      case "retry": {
        setState({ bulkProgress: 50 });
        const retryResult = await postsService.bulkRetry(postIds);
        if (!retryResult.success) throw new Error(retryResult.message || "Failed to retry posts");
        setState({ bulkProgress: 90 });
        toast.success(`${postIds.length} posts queued for retry`);
        break;
      }
      default:
        break;
    }
    setState({ bulkProgress: 100 });
    await new Promise((r) => setTimeout(r, 500));
    setState({ selectedPostIds: new Set(), isSelectAll: false });
    fetchPosts();
  } catch (error) {
    toast.error(error.message || "Operation failed");
  } finally {
    setTimeout(() => setState({ isBulkProcessing: false, bulkProgress: 0 }), 1000);
  }
}

export async function handleBulkDelete(setState, selectedPostIds, fetchPosts) {
  if (selectedPostIds.size === 0) return;
  if (!window.confirm(`Are you sure you want to delete ${selectedPostIds.size} posts?`)) return;
  try {
    setState({ isLoading: true });
    const results = await Promise.allSettled(
      [...selectedPostIds].map((id) => postsService.deletePost(id)),
    );
    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed === 0) toast.success(`${succeeded} posts deleted successfully`);
    else toast.error(`${succeeded} deleted, ${failed} failed`);
    setState({ selectedPostIds: new Set() });
    fetchPosts();
  } catch (error) {
    logError("Bulk delete error", error);
    toast.error("Failed to delete posts");
  } finally {
    setState({ isLoading: false });
  }
}

// ── Post CRUD ──

export async function handleDelete(setState, post) {
  const postTitle = truncateText(post.content, 30) || "Post";
  postsQueueManager.addDeleteToQueue(post.id, postTitle);
  setState((prev) => ({
    posts: prev.posts.filter((p) => p.id !== post.id),
    selectedPost: null,
    isDetailModalOpen: false,
    confirmDeletePost: null,
  }));
  toast.success("Post deleted");
}

export async function handleDuplicateConfirmed(setState, confirmDuplicatePost, fetchPosts) {
  if (!confirmDuplicatePost) return;
  setState({ isDuplicating: true });
  try {
    await postsService.duplicatePost(confirmDuplicatePost.id);
    toast.success("Post duplicated — find it in Drafts");
    setState({ confirmDuplicatePost: null });
    fetchPosts();
  } catch (err) {
    logError("Duplicate post failed", err);
    toast.error(err?.message || "Failed to duplicate post");
  } finally {
    setState({ isDuplicating: false });
  }
}

export async function handleSingleRetry(post, fetchPosts) {
  try {
    const result = await postsService.bulkRetry([post.id]);
    if (result?.success) {
      toast.success("Post queued for retry");
      fetchPosts();
    } else {
      throw new Error(result?.message || "Retry failed");
    }
  } catch (error) {
    logError("Single retry error", error);
    toast.error(error.message || "Failed to retry post");
  }
}

export async function handlePublishNow(setState, post, fetchPosts) {
  if (!window.confirm("Publish this post now?")) return;
  setState({ publishNowLoading: post.id });
  try {
    const result = await postsService.publishNow(post.id);
    if (!result.success) throw new Error(result.message || "Failed to publish post");
    toast.success("Post is being published");
    fetchPosts();
  } catch (error) {
    toast.error(error.message || "Failed to publish");
  } finally {
    setState({ publishNowLoading: null });
  }
}

// ── Reschedule ──

export async function handleReschedulePost(setState, reschedulePost, rescheduleDate, rescheduleTime, fetchPosts, closeModal) {
  if (!rescheduleDate || !rescheduleTime) {
    toast.error("Please select date and time");
    return;
  }
  const newScheduledTime = new Date(`${rescheduleDate}T${rescheduleTime}`);
  if (newScheduledTime <= new Date()) {
    toast.error("Schedule time must be in the future");
    return;
  }
  setState({ isRescheduleLoading: true });
  try {
    const result = await postsService.updatePostSchedule(
      reschedulePost.id,
      newScheduledTime.toISOString(),
    );
    if (!result.success) throw new Error(result.message || "Failed to reschedule post");
    toast.success("Post rescheduled");
    closeModal();
    fetchPosts();
  } catch (error) {
    toast.error(error.message || "Failed to reschedule");
  } finally {
    setState({ isRescheduleLoading: false });
  }
}

// ── Data-attribute click handlers factory ──

export function createDataClickHandlers(getState, handlers) {
  const findPost = (e) => {
    const postId = e.currentTarget.dataset.postId;
    return getState().posts.find((p) => p.id === postId);
  };

  return {
    handlePostRowClick: (e) => {
      const postId = e.currentTarget.dataset.postId;
      if (!getState().selectedPostIds.has(postId)) {
        const post = findPost(e);
        if (post) handlers.onOpenDetail(post);
      }
    },
    handleSelectPostClick: (e) => { e.stopPropagation(); handlers.onSelectPost(e.currentTarget.dataset.postId); },
    handleEditPostClick: (e) => { e.stopPropagation(); const post = findPost(e); if (post) handlers.onEditPost(post); },
    handleDeletePostClick: (e) => { e.stopPropagation(); const post = findPost(e); if (post) handlers.onDeleteWithConfirm(post); },
    handleDuplicatePostClick: (e) => { e.stopPropagation(); const post = findPost(e); if (post) handlers.onDuplicateWithConfirm(post); },
    handleOpenDetailClick: (e) => { e.stopPropagation(); const post = findPost(e); if (post) handlers.onOpenDetail(post); },
    handleSingleRetryClick: (e) => { e.stopPropagation(); const post = findPost(e); if (post) handlers.onSingleRetry(post); },
    handleReschedulePostClick: (e) => { const post = findPost(e); if (post) handlers.onReschedule(post); },
    handlePublishNowClick: (e) => { const post = findPost(e); if (post) handlers.onPublishNow(post); },
  };
}

export function buildPostRowHandlers(dataClickHandlers) {
  return {
    onPostRowClick: dataClickHandlers.handlePostRowClick,
    onSelectPostClick: dataClickHandlers.handleSelectPostClick,
    onEditPostClick: dataClickHandlers.handleEditPostClick,
    onDeletePostClick: dataClickHandlers.handleDeletePostClick,
    onDuplicatePostClick: dataClickHandlers.handleDuplicatePostClick,
    onOpenDetailClick: dataClickHandlers.handleOpenDetailClick,
    onSingleRetryClick: dataClickHandlers.handleSingleRetryClick,
    onApprovePostClick: () => {},
    onRejectPostClick: () => {},
    onRequestRevisionClick: () => {},
    onReschedulePostClick: dataClickHandlers.handleReschedulePostClick,
    onPublishNowClick: dataClickHandlers.handlePublishNowClick,
  };
}
