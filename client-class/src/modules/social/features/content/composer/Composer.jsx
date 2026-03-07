import React, { Component } from "react";

import { toast } from "react-hot-toast";
import { HiExclamationTriangle } from "react-icons/hi2";

import { PostStateManager } from "../../../utils/postStateManager";
import { validatePost } from "../../../utils/postValidation";
import DiscardConfirmModal from "../../shared/modals/DiscardConfirmModal";
import UploadProgressBar from "../../shared/ui/UploadProgressBar";
import { accountGroupsService } from "../../../services/accountGroupsService";
import { postValidationService } from "../../../services/postValidationService";
import { logError } from "../../../utils/logger";

import { saveDraft, submitForApproval, executePost } from "./composerPostActions";
import ComposerFooter from "./layout/ComposerFooter";
import ComposerHeader from "./layout/ComposerHeader";
import ComposerPreviewPanel from "./panels/ComposerPreviewPanel";
import PostEditor from "../editor/PostEditor";
import PostAccountSelector from "../../posts/post/filters/PostAccountSelector";
import { PROVIDER_TO_PLATFORM } from "../../../constants/platformConfig";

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
    this.state.selectedMediaInfo = null;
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
    const platform = account
      ? PROVIDER_TO_PLATFORM[account.provider] || null
      : null;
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

    if (newState.isStory && !this.props.initialIsStory) {
      newState.isStory = true;
      newState.isReel = false;
    } else if (newState.isReel && !this.props.initialIsReel) {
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
    this.setState({
      selectedMediaInfo: selectedMediaInfo,
    });
  };

  handleBulkScheduleApply = ({ mediaType, selectedIds, scheduleTimes }) => {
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

  _getActions = () => ({
    setState: (s) => this.setState(s),
    onClose: this.props.onClose,
    onPostCreated: this.props.onPostCreated,
    reelEditorRef: this.reelEditorRef,
    getCurrentData: this.getCurrentData,
  });

  handleSaveDraft = () => saveDraft(this.state, this._getActions());

  handleSubmitForApproval = () => submitForApproval(this.state, this._getActions());

  handlePost = () => executePost(this.state, this._getActions());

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

  getValidationState = () => {
    const { socialAccounts } = this.props;
    const { selectedAccountIds, isReel, isStory } = this.state;
    const currentData = this.getCurrentData();

    const selectedAccounts = socialAccounts.filter((acc) =>
      selectedAccountIds.some((id) => acc.id === id || acc.providerId === id),
    );
    const validation = postValidationService.validate({
      selectedAccounts,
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

    return {
      accountIssue: allIssues.find(
        (e) =>
          e.message.toLowerCase().includes("account") ||
          e.message.toLowerCase().includes("platform"),
      )?.message,
      contentIssue: allIssues.find(
        (e) =>
          !e.message.toLowerCase().includes("account") &&
          !e.message.toLowerCase().includes("platform"),
      )?.message,
      canPublish: validation.canPublish,
    };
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
    const { accountIssue, contentIssue, canPublish } =
      this.getValidationState();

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
              <PostAccountSelector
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
          <ComposerPreviewPanel
            activePreviewTab={activePreviewTab}
            onTabChange={(tab) => this.setState({ activePreviewTab: tab })}
            socialAccounts={socialAccounts}
            selectedAccountIds={selectedAccountIds}
            getFinalData={this.getFinalData}
            isReel={isReel}
            isStory={isStory}
            activeMediaIndex={this.state.activeMediaIndex}
            onMediaIndexChange={this.handleMediaIndexChange}
          />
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
            const hasBasicContent =
              isStory || isReel
                ? Boolean(currentData.media && currentData.media.length > 0)
                : Boolean(
                    (typeof currentData.text === "string" &&
                      currentData.text.trim()) ||
                    (currentData.media && currentData.media.length > 0),
                  );
            return hasBasicContent && canPublish;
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
