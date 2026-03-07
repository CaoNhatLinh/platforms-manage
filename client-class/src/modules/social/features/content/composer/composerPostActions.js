import { toast } from "react-hot-toast";
import { buildDraftPayload } from "../../../utils/payloadBuilder";
import { validatePost } from "../../../utils/postValidation";
import { PostActionHandler } from "../../../utils/postActionHandler";
import { postsService } from "../../../services/postsService";
import { scheduleGroupsService } from "../../../services/scheduleGroupsService";
import { logError, logInfo } from "../../../utils/logger";

export async function saveDraft(state, { setState, onClose, onPostCreated }) {
  setState({ isPosting: true });
  try {
    const payload = buildDraftPayload(state);
    const isMultipart = payload instanceof FormData || payload._isMultipart;

    if (state.draftId) {
      await postsService.updateDraft(state.draftId, payload, isMultipart);
      toast.success("Draft updated successfully!");
    } else {
      const newDraft = await postsService.createDraft(payload, isMultipart);
      setState({ draftId: newDraft?.id });
      toast.success("Draft saved successfully!");
    }

    onPostCreated?.();
    onClose();
  } catch (error) {
    logError("Save draft error", error);
    toast.error("Failed to save draft");
  } finally {
    setState({ isPosting: false });
  }
}

export async function submitForApproval(state, { setState, onClose, onPostCreated }) {
  if (state.isPosting) return;

  const validation = validatePost(state);
  if (!validation.valid) {
    toast.error(validation.error);
    return;
  }

  setState({ isPosting: true });
  try {
    const payload = buildDraftPayload(state);
    const isMultipart = payload instanceof FormData || payload._isMultipart;

    if (isMultipart && payload instanceof FormData) {
      const dataStr = payload.get("data");
      if (dataStr) {
        const data = JSON.parse(dataStr);
        data.submitForApproval = true;
        payload.set("data", JSON.stringify(data));
      }
    } else {
      payload.submitForApproval = true;
    }

    await postsService.createDraft(payload, isMultipart);
    toast.success("Post submitted for approval!");
    onPostCreated?.();
    onClose();
  } catch (error) {
    logError("Submit for approval error", error);
    toast.error(error?.message || "Failed to submit for approval");
  } finally {
    setState({ isPosting: false });
  }
}

export async function executePost(state, { setState, onClose, onPostCreated, reelEditorRef, getCurrentData }) {
  if (state.isPosting) {
    logInfo("[Composer] Post already in progress, ignoring duplicate request");
    return;
  }

  if (state.isGroupEdit) {
    setState({ isPosting: true });
    try {
      const currentData = getCurrentData();
      const payload = {
        content: currentData.text,
        mediaUrls: (currentData.media || []).map((m) => m.url),
        scheduleTimes: Array.isArray(state.scheduleTimes)
          ? state.scheduleTimes
          : [],
        accountIds: state.selectedAccountIds,
        updateAllPosts: false,
        expectedVersion: state.groupVersion,
      };

      await scheduleGroupsService.updateGroup(state.groupId, payload);
      toast.success("Group schedule updated successfully!");

      onPostCreated?.();
      onClose();
    } catch (error) {
      logError("Group update failed", error);
      toast.error(error.message || "Failed to update group");
      setState({ isPosting: false });
    }
    return;
  }

  setState({ isPosting: true });

  const actions = {
    setPostingState: (isPosting) => setState({ isPosting }),
    onClose,
    onPostCreated,
    reelEditorRef,
  };

  try {
    await PostActionHandler.handlePost(state, actions);
  } catch (error) {
    logError("Critical error in handlePost", error);
    toast.error("An unexpected error occurred.");
    setState({ isPosting: false });
  }
}
