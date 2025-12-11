import React, { Component } from "react";
import { toast } from "react-hot-toast";
import ComposerHeader from "./post/ComposerHeader";
import PostEditor from "./post/PostEditor";
import AccountSelector from "./post/AccountSelector";
import ComposerFooter from "./post/ComposerFooter";
import Preview from "./Preview";
import { postsService } from "@/common/services/postsService";
import { PostStateManager } from "@/features/posts/utils/postStateManager";
import { validatePost } from "@/features/posts/utils/postValidation";
import { buildPostPayload, buildDraftPayload } from "@/features/posts/utils/payloadBuilder";
import { postsQueueManager } from "@/common/services/postsQueueManager";
import { postValidationService } from "@/common/services/postValidationService";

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
    initialState.activePreviewTab = 'facebook';
    initialState.activeMediaIndex = 0;
    this.state = initialState;
    // Ref cho ReelEditor để gọi handleBulkPublish
    this.reelEditorRef = React.createRef();
  }

  componentDidMount() {
    if (this.props.initialPost) {
      this.handleLoadDraft(this.props.initialPost);
    }
    if (this.props.initialScheduleDate) {
      this.setState({ scheduleTime: this.props.initialScheduleDate });
    }
  }

  getCurrentData = () => PostStateManager.getCurrentData(this.state);
  getFinalData = (platform) => PostStateManager.getFinalData(this.state, platform);

  handleTabChange = (tab) => {
    this.setState({ activeTab: tab });
  };

  updateData = (field, value) => {
    this.setState((prevState) => PostStateManager.updateDataField(prevState, field, value));
  };

  handleFacebookToggle = (accountId) => {
    this.setState((prevState) => PostStateManager.toggleAccount(prevState, accountId, 'facebook'));
  };

  handleInstagramToggle = (accountId) => {
    this.setState((prevState) => PostStateManager.toggleAccount(prevState, accountId, 'instagram'));
  };

  handleAccountToggle = (accountId) => {
    const { socialAccounts } = this.props;
    const account = socialAccounts.find(a => a.id === accountId);
    let platform = null;
    if (account) {
      if (account.provider === 'facebook_page') platform = 'facebook';
      else if (account.provider === 'instagram_business') platform = 'instagram';
      else if (account.provider === 'google_business') platform = 'google';
    }
    this.setState((prevState) => PostStateManager.toggleAccount(prevState, accountId, platform));
  };

  setPostText = (text) => this.updateData("text", text);
  setLink = (link) => this.updateData("link", link);

  setMedia = (newMediaList) => {
    this.updateData("media", newMediaList);
  };

  handleUploadStatusChange = (isUploading) => {
    this.setState({ isUploading });
  };

  setScheduleTime = (time) => this.setState({ scheduleTime: time });

  handleLoadDraft = (draft) => {
    const newState = PostStateManager.loadDraftToState(draft);
    if (newState.selectedAccountIds && newState.selectedAccountIds.length > 0) {
      const { socialAccounts } = this.props;
      const { selectedFacebook, selectedInstagram, selectedGoogle } = PostStateManager.categorizeAccounts(newState.selectedAccountIds, socialAccounts);
      newState.selectedFacebook = selectedFacebook;
      newState.selectedInstagram = selectedInstagram;
      newState.selectedGoogle = selectedGoogle;

      if (selectedInstagram.length > 0) {
        newState.lockedPlatform = 'instagram';
        newState.activeTab = 'instagram';
      } else if (selectedGoogle.length > 0) {
        newState.lockedPlatform = 'google';
        newState.activeTab = 'google';
      } else if (selectedFacebook.length > 0) {
        newState.lockedPlatform = 'facebook';
        newState.activeTab = 'facebook';
      }
    }

    newState.isEditMode = true;
    newState.isPublished = draft.isPublished || false;
    newState.editingPostId = draft.id;
    this.setState(newState);
    toast.success("Post loaded for editing!");
  };

  handleSaveDraft = async () => {
    this.setState({ isPosting: true });
    try {
      const payload = buildDraftPayload(this.state);
      if (this.state.draftId) {
        await postsService.updateDraft(this.state.draftId, payload);
        toast.success("Draft updated successfully!");
      } else {
        const newDraft = await postsService.createDraft(payload);
        this.setState({ draftId: newDraft.id });
        toast.success("Draft saved successfully!");
      }

      if (this.props.onPostCreated) {
        this.props.onPostCreated();
      }
      this.props.onClose();
    } catch (error) {
      console.error("Save draft error:", error);
      toast.error("Failed to save draft");
    } finally {
      this.setState({ isPosting: false });
    }
  };

  handlePost = async () => {
    const { isReel, isStory, selectedAccountIds, scheduleTime, originalData } = this.state;

    // Xử lý Reel - gọi handleBulkPublish từ PostEditor (which delegates to ReelEditor)
    if (isReel && this.reelEditorRef.current?.handleBulkPublish) {
      this.reelEditorRef.current.handleBulkPublish();
      return;
    }

    const validation = validatePost(this.state);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    // Xử lý Story riêng
    if (isStory) {
      const mediaUrls = originalData.media.map(m => m.url);
      let thumbnailUrl = null;

      const firstMedia = originalData.media[0];
      if (firstMedia && firstMedia.url) {
        const isVideo = firstMedia.url.match(/\.(mp4|mov|avi|mkv|webm)$/i) ||
          firstMedia.url.includes('/video/') ||
          firstMedia.url.includes('resource_type=video');

        if (isVideo && firstMedia.url.includes('cloudinary.com')) {
          thumbnailUrl = firstMedia.url
            .replace('/video/upload/', '/video/upload/so_auto,w_400,h_400,c_fill/')
            .replace(/\.(mp4|mov|avi|mkv|webm)$/i, '.jpg');
        }
      }

      const storyPayload = {
        mediaUrls,
        socialAccountIds: selectedAccountIds,
        thumbnailUrl,
        scheduledTime: scheduleTime || undefined
      };

      postsQueueManager.addStoryToQueue(storyPayload);

      toast.success(
        scheduleTime
          ? "Story scheduled and added to queue!"
          : "Story added to queue! Check header for status."
      );

      this.props.onClose();
      return;
    }

    // Xử lý Post thường
    const payload = buildPostPayload(this.state);
    const queueId = postsQueueManager.addToQueue(payload);
    const unsubscribe = postsQueueManager.subscribe((queue) => {
      const queueItem = queue.items.find(item => item.id === queueId);
      if (queueItem && queueItem.status === 'success') {
        if (this.props.onPostCreated) {
          this.props.onPostCreated();
        }
        unsubscribe();
      }
    });
    const { scheduleTime: postScheduleTime } = this.state;
    toast.success(
      postScheduleTime
        ? "Post scheduled and added to queue!"
        : "Post added to queue! Check header for status."
    );
    this.props.onClose();
  };

  handleNext = () => {
    if (this.state.currentStep === 1) {
      const validation = validatePost(this.state);
      if (!validation.valid) {
        toast.error(validation.error);
        return;
      }
    }
    this.setState(prev => ({ currentStep: prev.currentStep + 1 }));
  };

  handleBack = () => {
    this.setState(prev => ({ currentStep: prev.currentStep - 1 }));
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
      activePreviewTab
    } = this.state;
    const currentData = this.getCurrentData();

    return (
      <div className="fixed inset-0 bg-slate-100 z-50 flex flex-col">
        <ComposerHeader
          onClose={onClose}
          onLoadDraft={this.handleLoadDraft}
          isReel={isReel}
          isStory={isStory}
          isEditMode={this.state.isEditMode}
        />
        <div className="flex-1 flex overflow-hidden">
          <AccountSelector
            socialAccounts={socialAccounts}
            selectedAccountIds={selectedAccountIds}
            onToggleAccount={this.handleAccountToggle}
            disabled={this.state.isEditMode}
            disabledMessage="You can't change where this post was published."
          />
          <div className="flex-1 flex flex-col border-r border-slate-200 bg-white min-w-[400px]">
            <PostEditor
              ref={this.reelEditorRef}
              activeTab={activeTab}
              onTabChange={this.handleTabChange}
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
              topicType={currentData.topicType || 'STANDARD'}
              setTopicType={(val) => this.updateData('topicType', val)}
              cta={currentData.cta || { enabled: false, actionType: 'LEARN_MORE', url: '' }}
              setCta={(val) => this.updateData('cta', val)}
              event={currentData.event || { title: '', startDate: '', endDate: '', startTime: '', endTime: '' }}
              setEvent={(val) => this.updateData('event', val)}
              offer={currentData.offer || { title: '', couponCode: '', redeemUrl: '', termsConditions: '' }}
              setOffer={(val) => this.updateData('offer', val)}
              onSelectMedia={(idx) => this.setState({ activeMediaIndex: idx })}
              selectedAccountIds={selectedAccountIds}
              onClose={onClose}
              onPostCreated={this.props.onPostCreated}
            />
          </div>
          <div className="w-[35%] bg-slate-100 p-6 overflow-y-auto flex flex-col items-center border-l border-slate-200">
            <div className="flex bg-slate-200 p-1 rounded-lg mb-6 w-full max-w-[300px]">
              <button
                onClick={() => this.setState({ activePreviewTab: 'facebook' })}
                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${activePreviewTab === 'facebook'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                Facebook
              </button>
              <button
                onClick={() => this.setState({ activePreviewTab: 'instagram' })}
                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${activePreviewTab === 'instagram'
                  ? 'bg-white text-pink-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                Instagram
              </button>
              {(!isReel && !isStory) && (
                <button
                  onClick={() => this.setState({ activePreviewTab: 'google' })}
                  className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${activePreviewTab === 'google'
                    ? 'bg-white text-blue-500 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                  Google
                </button>
              )}
            </div>
            <div className="flex flex-col gap-6 items-center w-full">
              {activePreviewTab === 'facebook' && (
                <div className="w-full animate-in fade-in duration-300">
                  <Preview
                    data={currentData}
                    platform="facebook"
                    user={socialAccounts.find(acc =>
                      selectedAccountIds.includes(acc.id) && acc.provider === 'facebook_page'
                    ) || { name: "Facebook User" }}
                    isReel={isReel}
                    isStory={isStory}
                    activeIndex={this.state.activeMediaIndex}
                  />
                </div>
              )}
              {activePreviewTab === 'instagram' && (
                <div className="w-full animate-in fade-in duration-300">
                  <Preview
                    data={this.getFinalData("instagram")}
                    platform="instagram"
                    user={socialAccounts.find(acc =>
                      selectedAccountIds.includes(acc.id) && acc.provider === 'instagram_business'
                    ) || { name: "Instagram User" }}
                    isReel={isReel}
                    isStory={isStory}
                    activeIndex={this.state.activeMediaIndex}
                  />
                </div>
              )}
              {activePreviewTab === 'google' && (
                <div className="w-full animate-in fade-in duration-300">
                  <Preview
                    data={this.getFinalData("google")}
                    platform="google"
                    user={socialAccounts.find(acc =>
                      selectedAccountIds.includes(acc.id) && acc.provider === 'google_business'
                    ) || { name: "Google Business" }}
                    isReel={false}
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
          isSubmitting={isPosting || isUploading}
          scheduleDate={scheduleTime}
          onScheduleDateChange={this.setScheduleTime}
          isEditMode={this.state.isEditMode}
          isReel={isReel}
          hasContent={(() => {
            const selectedAccounts = this.props.socialAccounts.filter(
              acc => selectedAccountIds.includes(acc.id)
            );
            const mediaUrls = (currentData.media || []).map(m => m.url).filter(Boolean);
            const validation = postValidationService.validate({
              selectedAccounts,
              mediaUrls,
              content: currentData.text || '',
              isReel,
              isStory
            });
            const hasBasicContent = Boolean(
              (currentData.text && currentData.text.trim()) ||
              (currentData.media && currentData.media.length > 0)
            );
            return hasBasicContent && validation.canPublish;
          })()}
          validationWarning={(() => {
            const selectedAccounts = this.props.socialAccounts.filter(
              acc => selectedAccountIds.includes(acc.id)
            );
            const mediaUrls = (currentData.media || []).map(m => m.url).filter(Boolean);
            const validation = postValidationService.validate({
              selectedAccounts,
              mediaUrls,
              content: currentData.text || '',
              isReel,
              isStory
            });
            if (validation.errors.length > 0) {
              return validation.errors[0].message;
            }
            if (validation.warnings.length > 0) {
              return validation.warnings[0].message;
            }
            return null;
          })()}
        />
      </div>
    );
  }
}

export default Composer;