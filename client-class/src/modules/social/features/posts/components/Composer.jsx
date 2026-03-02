import React, { Component } from "react";
import { toast } from "react-hot-toast";
import ComposerHeader from "./composer/ComposerHeader";
import PostEditor from "./editor/PostEditor";
import AccountSelector from "./platform/AccountSelector";
import ComposerFooter from "./composer/ComposerFooter";
import Preview from "./Preview";
import { postsService } from "@/shared/services/postsService";
import { scheduleGroupsService } from "@/shared/services/scheduleGroupsService";
import { accountGroupsService } from "@/shared/services/accountGroupsService";
import { PostStateManager } from "@/modules/social/features/posts/utils/postStateManager";
import { validatePost } from "@/modules/social/features/posts/utils/postValidation";
import { buildDraftPayload } from "@/modules/social/features/posts/utils/payloadBuilder";
import { postValidationService } from "@/shared/services/postValidationService";
import DiscardConfirmModal from "@/shared/components/modals/DiscardConfirmModal";
import UploadProgressBar from "@/shared/components/ui/UploadProgressBar";
import { PostActionHandler } from "../handlers/PostActionHandler";
import { HiExclamationTriangle } from "react-icons/hi2";
import { logError, logInfo } from "@/shared/utils/logger";
import { approvalService } from "@/shared/services/approvalService";

class Composer extends Component {
  constructor(props) {
    super(props);
    const initialState = PostStateManager.createInitialState();
    if (props.initialIsReel) {
      initialState.isReel = true;
    }
    if (props.initialIsStory) {
      initialState.isStory = true;
    }
    initialState.currentStep = 1;
    initialState.activePreviewTab = "facebook";
    initialState.activeMediaIndex = 0;
    this.state = initialState;
    this.state.showDiscardModal = false;
    this.state.uploadProgress = {
      isUploading: false,
      current: 0,
      total: 0,
      percent: 0,
    };
    this.state.selectedMediaInfo = null; // Track selected media for bulk scheduling
    this.state.accountGroups = [];
    this.reelEditorRef = React.createRef();
  }

  componentDidMount() {
    if (this.props.initialPost) {
      this.handleLoadDraft(this.props.initialPost);
    }
    if (this.props.initialScheduleDate) {
      this.setState({ scheduleTime: this.props.initialScheduleDate });
    }
    this.fetchAccountGroups();
  }

  fetchAccountGroups = async () => {
    try {
      const res = await accountGroupsService.getGroups();
      this.setState({ accountGroups: res.data || [] });
    } catch {
      // silently ignore — groups are optional
    }
  };

  getCurrentData = () => PostStateManager.getCurrentData(this.state);
  getFinalData = (platform) =>
    PostStateManager.getFinalData(this.state, platform);

  handleTabChange = (tab) => {
    this.setState({ activeTab: tab });
  };

  updateData = (field, value) => {
    this.setState((prevState) =>
      PostStateManager.updateDataField(prevState, field, value),
    );
  };

  handleSyncData = () => {
    const { activeTab } = this.state;
    if (activeTab === "original") return;

    this.setState((prevState) =>
      PostStateManager.resetPlatformData(prevState, activeTab),
    );
    toast.success("Synced with Original content");
  };

  handleFacebookToggle = (accountId) => {
    this.setState((prevState) =>
      PostStateManager.toggleAccount(prevState, accountId, "facebook"),
    );
  };

  handleInstagramToggle = (accountId) => {
    this.setState((prevState) =>
      PostStateManager.toggleAccount(prevState, accountId, "instagram"),
    );
  };

  handleAccountToggle = (accountId) => {
    const { socialAccounts } = this.props;
    const account = socialAccounts.find(
      (a) => (a.providerId || a.id) === accountId,
    );
    let platform = null;
    if (account) {
      if (account.provider === "facebook_page") platform = "facebook";
      else if (account.provider === "instagram_business")
        platform = "instagram";
      else if (account.provider === "google_business") platform = "google";
      else if (account.provider === "tiktok_business") platform = "tiktok";
    }
    this.setState((prevState) =>
      PostStateManager.toggleAccount(prevState, accountId, platform),
    );
  };

  setPostText = (text) => this.updateData("text", text);
  setLink = (link) => this.updateData("link", link);

  setMedia = (newMediaList) => {
    this.updateData("media", newMediaList);
  };

  setFirstComment = (comment) => {
    this.updateData("firstComment", comment);
  };

  setFirstCommentMedia = (media) => {
    this.updateData("firstCommentMedia", media);
  };

  handleMediaIndexChange = (newIndex) => {
    this.setState({ activeMediaIndex: newIndex });
  };

  handleUploadStatusChange = (isUploading) => {
    this.setState({ isUploading });
  };

  setScheduleTime = (time) => this.setState({ scheduleTime: time });

  handleLoadDraft = (draft) => {
    if (
      draft._addToReelList &&
      this.state.isReel &&
      this.reelEditorRef.current?.addReelFromDraft
    ) {
      this.reelEditorRef.current.addReelFromDraft(draft);
      return;
    }

    const newState = PostStateManager.loadDraftToState(draft);

    // ✅ FIX: Switch mode based on draft type (story/reel/post)
    // This ensures the correct editor is shown when loading a draft
    if (newState.isStory && !this.props.initialIsStory) {
      // Draft is a story - need to close Composer and open StoryComposer
      // For now, set state flag - parent component should handle mode switch
      newState.isStory = true;
      newState.isReel = false;
    } else if (newState.isReel && !this.props.initialIsReel) {
      // Draft is a reel - switch to reel mode
      newState.isReel = true;
      newState.isStory = false;
    }

    if (newState.selectedAccountIds && newState.selectedAccountIds.length > 0) {
      const { socialAccounts } = this.props;
      const {
        selectedFacebook,
        selectedInstagram,
        selectedGoogle,
        selectedTiktok,
      } = PostStateManager.categorizeAccounts(
        newState.selectedAccountIds,
        socialAccounts,
      );
      newState.selectedFacebook = selectedFacebook;
      newState.selectedInstagram = selectedInstagram;
      newState.selectedGoogle = selectedGoogle;
      newState.selectedTiktok = selectedTiktok;

      if (selectedInstagram.length > 0) {
        newState.lockedPlatform = "instagram";
        newState.activeTab = "instagram";
      } else if (selectedGoogle.length > 0) {
        newState.lockedPlatform = "google";
        newState.activeTab = "google";
      } else if (selectedTiktok.length > 0) {
        newState.lockedPlatform = "tiktok";
        newState.activeTab = "tiktok";
      } else if (selectedFacebook.length > 0) {
        newState.lockedPlatform = "facebook";
        newState.activeTab = "facebook";
      }
    }

    if (draft.isReEdit) {
      // Re-edit nghia l� t?o b�i M?I t? d? li?u cu (Clone), kh�ng ph?i Edit b�i cu
      newState.isEditMode = false;
      newState.editingPostId = null;
      newState.isPublished = false;
    } else {
      const isDraft = draft.status === "draft" || draft.status === "DRAFT";

      if (isDraft) {
        newState.isEditMode = false;
        newState.isPublished = false;
        newState.editingPostId = null;
      } else {
        newState.isEditMode = true;
      }
      // Detect isPublished d?a tr�n status field - scheduled posts c� status 'scheduled' ho?c 'SCHEDULED'
      // Logic gi?ng PostDetailModal: isPublished = status !== 'scheduled' && status !== 'SCHEDULED'
      if (!isDraft) {
        const isScheduledPost =
          draft.status === "scheduled" || draft.status === "SCHEDULED";
        newState.isPublished = draft.isPublished || !isScheduledPost;
        newState.editingPostId = draft.id;
      }
    }

    if (draft.isGroupEdit) {
      newState.isGroupEdit = true;
      newState.groupId = draft.groupId;
      newState.groupVersion = draft.groupVersion;
      if (draft.scheduleTimes && Array.isArray(draft.scheduleTimes)) {
        newState.scheduleTimes = draft.scheduleTimes;
        if (draft.scheduleTimes.length > 0) {
          newState.scheduleTime = draft.scheduleTimes[0];
        }
      }
    }

    this.setState(newState);
  };

  handleSelectedMediaChange = (selectedMediaInfo) => {
    // Store selected media info for bulk scheduling
    this.setState({
      selectedMediaInfo: selectedMediaInfo,
    });
  };

  handleBulkScheduleApply = ({ mediaType, selectedIds, scheduleTimes }) => {
    // Apply schedule times to selected media in the appropriate editor
    if (
      mediaType === "reel" &&
      this.reelEditorRef.current?.handleBulkScheduleApply
    ) {
      this.reelEditorRef.current.handleBulkScheduleApply(
        selectedIds,
        scheduleTimes,
      );
    } else if (
      mediaType === "story" &&
      this.storyComposerRef?.current?.handleBulkScheduleApply
    ) {
      this.storyComposerRef.current.handleBulkScheduleApply(
        selectedIds,
        scheduleTimes,
      );
    }
  };

  handleSaveDraft = async () => {
    this.setState({ isPosting: true });
    try {
      const payload = buildDraftPayload(this.state);

      // ✅ Check if payload is FormData (has local files) or plain JSON
      const isMultipart = payload instanceof FormData || payload._isMultipart;

      if (this.state.draftId) {
        await postsService.updateDraft(
          this.state.draftId,
          payload,
          isMultipart,
        );
        toast.success("Draft updated successfully!");
      } else {
        const newDraft = await postsService.createDraft(payload, isMultipart);
        this.setState({ draftId: newDraft?.id });
        toast.success("Draft saved successfully!");
      }

      if (this.props.onPostCreated) {
        this.props.onPostCreated();
      }
      this.props.onClose();
    } catch (error) {
      logError("Save draft error", error);
      toast.error("Failed to save draft");
    } finally {
      this.setState({ isPosting: false });
    }
  };

  handleSubmitForApproval = async () => {
    if (this.state.isPosting) return;

    // Validate before submitting (same rules as schedule/publish)
    const validation = validatePost(this.state);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    this.setState({ isPosting: true });
    try {
      // Build payload - NOT a draft, submitted for approval
      const payload = buildDraftPayload(this.state);
      const isMultipart = payload instanceof FormData || payload._isMultipart;

      // Mark as "submit for approval"
      // Key difference: submitForApproval=true will create a SCHEDULED post (not draft)
      // with approvalStatus=PENDING, following SaaS best practices
      if (isMultipart && payload instanceof FormData) {
        const dataStr = payload.get("data");
        if (dataStr) {
          const data = JSON.parse(dataStr);
          data.submitForApproval = true; // Backend will set status=SCHEDULED, approvalStatus=PENDING
          payload.set("data", JSON.stringify(data));
        }
      } else {
        payload.submitForApproval = true;
      }

      await postsService.createDraft(payload, isMultipart);
      toast.success("Post submitted for approval!");
      this.props.onPostCreated?.();
      this.props.onClose();
    } catch (error) {
      logError("Submit for approval error", error);
      toast.error(error?.message || "Failed to submit for approval");
    } finally {
      this.setState({ isPosting: false });
    }
  };

  handlePost = async () => {
    if (this.state.isPosting) {
      logInfo(
        "[Composer] Post already in progress, ignoring duplicate request",
      );
      return;
    }

    // Group Edit Handling
    if (this.state.isGroupEdit) {
      this.setState({ isPosting: true });
      try {
        const currentData = this.getCurrentData();
        const payload = {
          content: currentData.text,
          mediaUrls: (currentData.media || []).map((m) => m.url),
          scheduleTimes: Array.isArray(this.state.scheduleTimes)
            ? this.state.scheduleTimes
            : [],
          accountIds: this.state.selectedAccountIds,
          updateAllPosts: false, // Default to preserving custom edits
          expectedVersion: this.state.groupVersion,
        };

        await scheduleGroupsService.updateGroup(this.state.groupId, payload);
        toast.success("Group schedule updated successfully!");

        if (this.props.onPostCreated) {
          this.props.onPostCreated();
        }
        this.props.onClose();
      } catch (error) {
        logError("Group update failed", error);
        toast.error(error.message || "Failed to update group");
        this.setState({ isPosting: false });
      }
      return;
    }

    this.setState({ isPosting: true });

    const actions = {
      setPostingState: (isPosting) => this.setState({ isPosting }),
      onClose: this.props.onClose,
      onPostCreated: this.props.onPostCreated,
      reelEditorRef: this.reelEditorRef,
    };

    try {
      // Composer calling handlePost
      await PostActionHandler.handlePost(this.state, actions);
    } catch (error) {
      logError("Critical error in handlePost", error);
      toast.error("An unexpected error occurred.");
      this.setState({ isPosting: false });
    }
  };

  handleNext = () => {
    if (this.state.currentStep === 1) {
      const validation = validatePost(this.state);
      if (!validation.valid) {
        toast.error(validation.error);
        return;
      }
    }
    this.setState((prev) => ({ currentStep: prev.currentStep + 1 }));
  };

  handleBack = () => {
    this.setState((prev) => ({ currentStep: prev.currentStep - 1 }));
  };
  hasContent = () => {
    const data = this.getCurrentData();
    return (
      (data.text && data.text.trim().length > 0) ||
      (data.media && data.media.length > 0)
    );
  };

  handleCloseAttempt = () => {
    if (this.hasContent()) {
      this.setState({ showDiscardModal: true });
    } else {
      this.props.onClose?.();
    }
  };

  handleDiscardConfirm = () => {
    this.setState({ showDiscardModal: false });
    this.props.onClose?.();
  };

  render() {
    const { socialAccounts, onClose } = this.props;
    const {
      selectedAccountIds,
      scheduleTime,
      isPosting,
      isUploading,
      activeTab,
      isReel,
      isStory,
      activePreviewTab,
    } = this.state;
    const currentData = this.getCurrentData();

    // Calculate validation issues split by category
    const { accountIssue, contentIssue } = (() => {
      const selectedAccounts = this.props.socialAccounts.filter((acc) =>
        selectedAccountIds.some((id) => acc.id === id || acc.providerId === id),
      );
      const validation = postValidationService.validate({
        selectedAccounts,
        // Performance: Combine map + filter into single reduce iteration
        mediaUrls: (currentData.media || []).reduce((acc, m) => {
          if (m.url) acc.push(m.url);
          return acc;
        }, []),
        mediaItems: currentData.media || [],
        content: currentData.text || "",
        isReel,
        isStory,
      });

      const allIssues = [...validation.errors, ...validation.warnings];

      const accountIssue = allIssues.find(
        (e) =>
          e.message.toLowerCase().includes("account") ||
          e.message.toLowerCase().includes("platform"),
      )?.message;

      const contentIssue = allIssues.find(
        (e) =>
          !e.message.toLowerCase().includes("account") &&
          !e.message.toLowerCase().includes("platform"),
      )?.message;

      return { accountIssue, contentIssue };
    })();

    return (
      <div className="fixed inset-0 bg-background z-50 flex flex-col overflow-hidden">
        <DiscardConfirmModal
          isOpen={this.state.showDiscardModal}
          onContinue={() => this.setState({ showDiscardModal: false })}
          onDiscard={this.handleDiscardConfirm}
        />

        <ComposerHeader
          onClose={this.handleCloseAttempt}
          onLoadDraft={this.handleLoadDraft}
          isReel={isReel}
          isStory={isStory}
          isEditMode={this.state.isEditMode}
        />
        <div className="flex-1 flex flex-col gap-2 p-2 bg-slate-50 overflow-y-auto lg:grid lg:grid-cols-[240px_1fr_320px] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          {/* Account Selector Column */}
          <div className="bg-white rounded-lg border border-gray-200 flex flex-col min-w-0 shrink-0 lg:shrink">
            <div className="px-3 py-2 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
              <h3 className="text-xs font-medium text-slate-500 leading-none">
                Target Accounts
              </h3>
              <div className="w-1.5 h-1.5 bg-slate-200"></div>
            </div>
            {accountIssue && (
              <div className="bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 border-b border-slate-200 flex items-start gap-2 animate-in slide-in-from-top-2 fade-in duration-300">
                <HiExclamationTriangle size={14} className="shrink-0 mt-0.5" />
                <span>{accountIssue}</span>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
              <AccountSelector
                socialAccounts={socialAccounts}
                selectedAccountIds={selectedAccountIds}
                onToggleAccount={this.handleAccountToggle}
                disabled={this.state.isEditMode}
                disabledMessage={
                  this.state.isPublished
                    ? "You can't change where this post was published."
                    : "You can't change the target account for a scheduled post."
                }
                darkMode={false}
                accountGroups={this.state.accountGroups}
              />
            </div>
          </div>
          {/* Main Editor Column */}
          <div className="bg-white rounded-lg border border-gray-200 flex flex-col min-w-0">
            <div className="px-3 py-2 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
              <h3 className="text-xs font-medium text-slate-500 leading-none">
                Options
              </h3>
              <div className="w-1.5 h-1.5 bg-slate-900"></div>
            </div>
            {contentIssue && (
              <div className="bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 border-b border-slate-200 flex items-start gap-2 animate-in slide-in-from-top-2 fade-in duration-300">
                <HiExclamationTriangle size={14} className="shrink-0 mt-0.5" />
                <span>{contentIssue}</span>
              </div>
            )}
            <div className="flex-1 overflow-hidden">
              <PostEditor
                ref={this.reelEditorRef}
                activeTab={activeTab}
                onTabChange={this.handleTabChange}
                onSyncData={this.handleSyncData}
                postText={currentData.text}
                setPostText={this.setPostText}
                link={currentData.link}
                setLink={this.setLink}
                media={currentData.media}
                setMedia={this.setMedia}
                onUploadStatusChange={this.handleUploadStatusChange}
                isUploading={isUploading}
                isReel={isReel}
                isStory={isStory}
                setIsReel={(val) => this.setState({ isReel: val })}
                reelTitle={this.state.reelTitle}
                setReelTitle={(val) => this.setState({ reelTitle: val })}
                soundSync={this.state.soundSync}
                setSoundSync={(val) => this.setState({ soundSync: val })}
                isEditMode={this.state.isEditMode}
                lockedPlatform={this.state.lockedPlatform}
                topicType={currentData.topicType || "STANDARD"}
                setTopicType={(val) => this.updateData("topicType", val)}
                cta={
                  currentData.cta || {
                    enabled: false,
                    actionType: "LEARN_MORE",
                    url: "",
                  }
                }
                setCta={(val) => this.updateData("cta", val)}
                event={
                  currentData.event || {
                    title: "",
                    startDate: "",
                    endDate: "",
                    startTime: "",
                    endTime: "",
                  }
                }
                setEvent={(val) => this.updateData("event", val)}
                offer={
                  currentData.offer || {
                    title: "",
                    couponCode: "",
                    redeemUrl: "",
                    termsConditions: "",
                  }
                }
                setOffer={(val) => this.updateData("offer", val)}
                tiktokOptions={{
                  title: currentData.title || "",
                  privacyLevel: currentData.privacyLevel || "SELF_ONLY",
                  disableComment: currentData.disableComment || false,
                  disableDuet: currentData.disableDuet || false,
                  disableStitch: currentData.disableStitch || false,
                  autoAddMusic: currentData.autoAddMusic ?? true,
                  uploadAsDraft: currentData.uploadAsDraft ?? false,
                }}
                setTiktokOptions={(newOptions) => {
                  Object.entries(newOptions).forEach(([key, value]) =>
                    this.updateData(key, value),
                  );
                }}
                onSelectMedia={(idx) =>
                  this.setState({ activeMediaIndex: idx })
                }
                selectedAccountIds={selectedAccountIds}
                accounts={socialAccounts}
                onAccountToggle={this.handleAccountToggle}
                onClose={onClose}
                onPostCreated={this.props.onPostCreated}
                darkMode={false}
                isPublished={this.state.isPublished || false}
                firstComment={currentData.firstComment}
                setFirstComment={this.setFirstComment}
                firstCommentMedia={currentData.firstCommentMedia}
                setFirstCommentMedia={this.setFirstCommentMedia}
                selectedAccounts={socialAccounts.filter((acc) =>
                  selectedAccountIds.some(
                    (id) => acc.id === id || acc.providerId === id,
                  ),
                )}
                onSelectedMediaChange={this.handleSelectedMediaChange}
              />
            </div>
          </div>
          {/* Preview Column */}
          <div className="bg-white rounded-lg border border-gray-200 flex flex-col min-w-0">
            <div className="px-3 py-2 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
              <h3 className="text-xs font-medium text-slate-500 leading-none">
                Preview
              </h3>
              <div className="w-1.5 h-1.5 bg-slate-900"></div>
            </div>
            <div className="p-1 pb-0">
              <div className="p-2 pb-0">
                <div className="flex bg-slate-50 p-1 rounded-lg border border-gray-200">
                  <button
                    onClick={() =>
                      this.setState({ activePreviewTab: "facebook" })
                    }
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                      activePreviewTab === "facebook"
                        ? "bg-black text-white"
                        : "text-slate-400 hover:text-slate-900 hover:bg-white"
                    }`}
                  >
                    Facebook
                  </button>
                  <button
                    onClick={() =>
                      this.setState({ activePreviewTab: "instagram" })
                    }
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                      activePreviewTab === "instagram"
                        ? "bg-black text-white"
                        : "text-slate-400 hover:text-slate-900 hover:bg-white"
                    }`}
                  >
                    Instagram
                  </button>
                  <button
                    onClick={() =>
                      this.setState({ activePreviewTab: "tiktok" })
                    }
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                      activePreviewTab === "tiktok"
                        ? "bg-black text-white"
                        : "text-slate-400 hover:text-slate-900 hover:bg-white"
                    }`}
                  >
                    TikTok
                  </button>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 pt-2">
              {activePreviewTab === "facebook" && (
                <div className="animate-in fade-in duration-300">
                  <Preview
                    data={this.getFinalData("facebook")}
                    platform="facebook"
                    user={
                      (Array.isArray(socialAccounts)
                        ? socialAccounts
                        : []
                      ).find(
                        (acc) =>
                          selectedAccountIds.some(
                            (id) => acc.id === id || acc.providerId === id,
                          ) && acc.provider === "facebook_page",
                      ) || { name: "Facebook User" }
                    }
                    isReel={isReel}
                    isStory={isStory}
                    activeIndex={this.state.activeMediaIndex}
                    onSelectedIndexChange={this.handleMediaIndexChange}
                    darkMode={false}
                    firstComment={this.getFinalData("facebook").firstComment}
                    firstCommentMedia={
                      this.getFinalData("facebook").firstCommentMedia
                    }
                  />
                </div>
              )}
              {activePreviewTab === "instagram" && (
                <div className="animate-in fade-in duration-300">
                  <Preview
                    data={this.getFinalData("instagram")}
                    platform="instagram"
                    user={
                      socialAccounts.find(
                        (acc) =>
                          selectedAccountIds.some(
                            (id) => acc.id === id || acc.providerId === id,
                          ) && acc.provider === "instagram_business",
                      ) || { name: "Instagram User" }
                    }
                    isReel={isReel}
                    isStory={isStory}
                    activeIndex={this.state.activeMediaIndex}
                    onSelectedIndexChange={this.handleMediaIndexChange}
                    darkMode={false}
                    firstComment={this.getFinalData("instagram").firstComment}
                    firstCommentMedia={
                      this.getFinalData("instagram").firstCommentMedia
                    }
                  />
                </div>
              )}
              {activePreviewTab === "google" && (
                <div className="animate-in fade-in duration-300">
                  <Preview
                    data={this.getFinalData("google")}
                    platform="google"
                    user={
                      socialAccounts.find(
                        (acc) =>
                          selectedAccountIds.some(
                            (id) => acc.id === id || acc.providerId === id,
                          ) && acc.provider === "google_business",
                      ) || { name: "Google Business" }
                    }
                    isReel={false}
                    activeIndex={this.state.activeMediaIndex}
                    onSelectedIndexChange={this.handleMediaIndexChange}
                    darkMode={false}
                    firstComment={this.getFinalData("google").firstComment}
                    firstCommentMedia={
                      this.getFinalData("google").firstCommentMedia
                    }
                  />
                </div>
              )}
              {activePreviewTab === "tiktok" && (
                <div className="animate-in fade-in duration-300">
                  <Preview
                    data={this.getFinalData("tiktok")}
                    platform="tiktok"
                    user={
                      socialAccounts.find(
                        (acc) =>
                          selectedAccountIds.some(
                            (id) => acc.id === id || acc.providerId === id,
                          ) && acc.provider === "tiktok_business",
                      ) || { name: "TikTok User" }
                    }
                    isReel={true}
                    isStory={isStory}
                    activeIndex={this.state.activeMediaIndex}
                    onSelectedIndexChange={this.handleMediaIndexChange}
                    darkMode={true}
                    firstComment={this.getFinalData("tiktok").firstComment}
                    firstCommentMedia={
                      this.getFinalData("tiktok").firstCommentMedia
                    }
                  />
                </div>
              )}
            </div>
          </div>
        </div>
        <ComposerFooter
          onClose={onClose}
          onPost={this.handlePost}
          onSaveDraft={this.handleSaveDraft}
          onSubmitForApproval={this.handleSubmitForApproval}
          activeTab={activeTab}
          isSubmitting={isPosting || isUploading}
          scheduleDate={scheduleTime}
          onScheduleDateChange={this.setScheduleTime}
          onScheduleTimesChange={(times) =>
            this.setState({ scheduleTimes: times })
          }
          isEditMode={this.state.isEditMode}
          isGroupEdit={this.state.isGroupEdit}
          isReel={isReel}
          isStory={isStory}
          initialScheduleDate={this.props.initialScheduleDate}
          canSaveDraft={Boolean(
            (typeof currentData.text === "string" && currentData.text.trim()) ||
            (currentData.media && currentData.media.length > 0),
          )}
          hasContent={(() => {
            const selectedAccounts = this.props.socialAccounts.filter((acc) =>
              selectedAccountIds.some(
                (id) => acc.id === id || acc.providerId === id,
              ),
            );
            const validation = postValidationService.validate({
              selectedAccounts,
              // Performance: Combine map + filter into single reduce iteration
              mediaUrls: (currentData.media || []).reduce((acc, m) => {
                if (m.url) acc.push(m.url);
                return acc;
              }, []),
              mediaItems: currentData.media || [],
              content: currentData.text || "",
              isReel,
              isStory,
            });
            const hasBasicContent =
              isStory || isReel
                ? Boolean(currentData.media && currentData.media.length > 0)
                : Boolean(
                    (typeof currentData.text === "string" &&
                      currentData.text.trim()) ||
                    (currentData.media && currentData.media.length > 0),
                  );
            return hasBasicContent && validation.canPublish;
          })()}
          validationWarning={null}
          selectedMediaInfo={this.state.selectedMediaInfo}
          onBulkScheduleApply={this.handleBulkScheduleApply}
        />
        <UploadProgressBar
          isVisible={this.state.uploadProgress?.isUploading}
          current={this.state.uploadProgress?.current || 0}
          total={this.state.uploadProgress?.total || 0}
          percent={this.state.uploadProgress?.percent || 0}
        />
      </div>
    );
  }
}

export default Composer;
