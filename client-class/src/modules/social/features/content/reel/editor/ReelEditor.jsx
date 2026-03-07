import React from "react";

import { toast } from "react-hot-toast";
import { HiUpload } from "react-icons/hi";
import { HiCalendar, HiLink, HiPlus } from "react-icons/hi2";

import { getUrlFileSize, getVideoMetadata } from "../../../../utils/mediaUtils";
import { formatForDatetimeInput } from "../../../../utils/dateUtils";
import { cn } from "../../../../utils/uiUtils";

import { getContentTypeTabs } from "../../../../constants/platformConfig";
import { ReelActionHandler } from "../../../../utils/reelActionHandler";
import PlatformTabs from "../../composer/panels/PlatformTabs";
import MediaEditorModal from "../../media/editors/MediaEditorModal";
import UrlInputModal from "../../../posts/post/modals/UrlInputModal";

import ReelCard from "../ReelCard";
import ReelSettingsSidebar from "../settings/ReelSettingsSidebar";

import {
  ReelGroupSchedulePanel,
  normalizeFilenameToTitle,
  extractTitleFromUrl,
  getVideoThumbnail,
  syncUpdateAcrossTabs,
  addReelsToAllTabs,
  addReelToActiveTab,
  deleteReelFromTabs,
  buildMediaList,
  DEFAULT_TIKTOK_OPTIONS,
  getDefaultScheduleTime,
  getMinScheduleTime,
  generateAiSuggestions,
  applyGroupSchedule,
} from "./";

const REEL_TABS = getContentTypeTabs('reel', { includeOriginal: true, includeScheduled: false });

class ReelEditor extends React.Component {
  constructor(props) {
    super(props);
    this.fileInputRef = React.createRef();
    this.state = {
      selectedVideoId: null,
      showUrlInput: false,
      urlInputValue: "",
      reelsByTab: {
        original: [],
        facebook: [],
        instagram: [],
        tiktok: [],
      },

      showGroupScheduling: false,
      groupScheduleType: "onePerDay",
      groupFirstPostTime: getDefaultScheduleTime(),
      showProEditor: false,
      selectedReelIds: new Set(),
      showAddVideoMenu: false,
      schedules: [],
      aiSuggestions: [],
      daysRange: 1,
      spreadTimings: false,
    };
  }

  componentDidMount() {
    this.setState({ aiSuggestions: generateAiSuggestions(this.state.daysRange) });
  }

  handleAddVideoMenuToggle = () => {
    if (this.props.isPublished) return;
    this.setState((prev) => ({ showAddVideoMenu: !prev.showAddVideoMenu }));
  };

  handleCloseAddVideoMenu = () => {
    this.setState({ showAddVideoMenu: false });
  };

  handleToggleSelectAll = () => {
    const { activeTab } = this.props;
    const { reelsByTab, selectedReelIds } = this.state;
    const tabKey = activeTab === "original" ? "original" : activeTab;
    const reels = reelsByTab[tabKey] || [];

    if (selectedReelIds.size === reels.length) {
      this.setState({ selectedReelIds: new Set() });
    } else {
      this.setState({ selectedReelIds: new Set(reels.map((r) => r.id)) });
    }
  };

  handleToggleReelSelection = (reelId, e) => {
    e.stopPropagation();
    this.setState((prev) => {
      const newSet = new Set(prev.selectedReelIds);
      if (newSet.has(reelId)) {
        newSet.delete(reelId);
      } else {
        newSet.add(reelId);
      }
      return { selectedReelIds: newSet };
    });
  };

  updateReelWithSync = (reelId, updateFn, callback) => {
    const { activeTab } = this.props;
    this.setState((prev) => ({
      reelsByTab: syncUpdateAcrossTabs(prev.reelsByTab, reelId, activeTab, updateFn),
    }), callback);
  };

  componentDidUpdate(prevProps) {
    if (prevProps.media !== this.props.media && this.props.media.length > 0) {
      const existingUrls = this.state.reelsByTab.original.map(
        (r) => r.url || r.file?.name,
      );
      const newMedia = this.props.media.filter(
        (m) => !existingUrls.includes(m.url || m.file?.name),
      );

      if (newMedia.length > 0) {
        const newReels = newMedia.map((m) => ({
          id: Date.now() + Math.random(),
          file: m.file,
          url: m.url,
          thumbnailUrl: m.thumbnailUrl || "",
          title: normalizeFilenameToTitle(
            m.file?.name || m.originalFilename || "",
          ),
          description: "",
          progress: m.progress || 100,
          tiktokOptions: { ...DEFAULT_TIKTOK_OPTIONS },
        }));

        this.setState((prev) => ({
          reelsByTab: addReelsToAllTabs(prev.reelsByTab, newReels),
          selectedVideoId: prev.selectedVideoId || newReels[0]?.id,
        }));
      }
    }
  }

  handleAddVideos = () => {
    if (this.props.isPublished) return;
    this.fileInputRef.current?.click();
  };

  handleFileSelect = async (e) => {
    if (this.props.isPublished) return;
    const files = Array.from(e.target.files || []);
    const videoFiles = files.filter((f) => f.type.startsWith("video/"));

    if (videoFiles.length === 0) return;

    const localReels = await Promise.all(
      videoFiles.map(async (file) => {
        let duration = 0;
        try {
          const metadata = await getVideoMetadata(file);
          duration = metadata.duration || 0;
        } catch {
        }

        return {
          id: Date.now() + Math.random(),
          file,
          url: URL.createObjectURL(file),
          thumbnailUrl: "",
          title: normalizeFilenameToTitle(file.name),
          description: "",
          duration,
          bytes: file.size,
          progress: 100, 
          scheduleOption: "now",
          isLocal: true, 
          tiktokOptions: { ...DEFAULT_TIKTOK_OPTIONS },
        };
      }),
    );

    this.setState(
      (prev) => ({
        reelsByTab: addReelsToAllTabs(prev.reelsByTab, localReels),
        selectedVideoId: prev.selectedVideoId || localReels[0]?.id,
      }),
      () => this.syncMediaToProps(),
    );

    e.target.value = "";
  };

  syncMediaToProps = () => {
    const { setMedia, activeTab } = this.props;
    setMedia?.(buildMediaList(this.state.reelsByTab, activeTab));
  };

  handleTitleChange = (reelId, title) => {
    this.updateReelWithSync(
      reelId,
      (r) => ({ ...r, title }),
      this.syncMediaToProps,
    );
  };

  handleDescriptionChange = (reelId, description) => {
    this.updateReelWithSync(
      reelId,
      (r) => ({ ...r, description }),
      this.syncMediaToProps,
    );
  };

  handleDeleteReel = (reelId) => {
    if (this.props.isPublished) return;
    const { activeTab } = this.props;

    this.setState((prev) => {
      const newSelectedReelIds = new Set(prev.selectedReelIds);
      newSelectedReelIds.delete(reelId);

      return {
        reelsByTab: deleteReelFromTabs(prev.reelsByTab, reelId, activeTab),
        selectedReelIds: newSelectedReelIds,
      };
    }, this.syncMediaToProps);
  };

  handleScheduleOptionChange = (reelId, scheduleOption) => {
    this.updateReelWithSync(
      reelId,
      (r) => {
        const scheduledTime =
          scheduleOption === "schedule"
            ? r.scheduledTime || getDefaultScheduleTime()
            : null;
        return { ...r, scheduleOption, scheduledTime };
      },
      this.syncMediaToProps,
    );
  };

  handleScheduledTimeChange = (reelId, scheduledTime) => {
    this.updateReelWithSync(
      reelId,
      (r) => ({ ...r, scheduledTime }),
      this.syncMediaToProps,
    );
  };

  handleApplyGroupSchedule = () => {
    const { activeTab } = this.props;
    const {
      groupScheduleType,
      groupFirstPostTime,
      reelsByTab,
      selectedReelIds,
    } = this.state;
    const tabKey = activeTab === "original" ? "original" : activeTab;
    const selectionAvailable = selectedReelIds.size > 0;

    if ((reelsByTab[tabKey] || []).length === 0) return;

    this.setState((prev) => ({
      reelsByTab: applyGroupSchedule(
        prev.reelsByTab,
        activeTab,
        groupScheduleType,
        groupFirstPostTime,
        prev.selectedReelIds,
      ),
      showGroupScheduling: false,
      selectedReelIds: new Set(),
    }), this.syncMediaToProps);

    toast.success(
      `Schedule applied to ${selectionAvailable ? "selected" : "all"} reels!`,
    );
  };

  handleSchedulesChange = (schedules) => {
    this.setState({ schedules });
  };

  handleToggleAiSuggestion = (index) => {
    this.setState((prev) => ({
      aiSuggestions: prev.aiSuggestions.map((suggestion, idx) =>
        idx === index
          ? { ...suggestion, selected: !suggestion.selected }
          : suggestion,
      ),
    }));
  };

  handleDaysRangeChange = (daysRange) => {
    this.setState({ daysRange, aiSuggestions: generateAiSuggestions(daysRange) });
  };

  handleSpreadTimingsChange = (spreadTimings) => {
    this.setState({ spreadTimings });
  };

  handleSelectVideo = (reelId) => {
    const { activeTab, onSelectMedia } = this.props;
    const tabKey = activeTab === "original" ? "original" : activeTab;
    const reels = this.state.reelsByTab[tabKey] || [];
    const index = reels.findIndex((r) => r.id === reelId);

    this.setState({ selectedVideoId: reelId });

    if (onSelectMedia && index >= 0) {
      onSelectMedia(index);
    }
  };

  addReelFromDraft = (draft) => {
    const { activeTab } = this.props;
    const videoUrl = draft.mediaUrls?.[0] || "";
    const thumbnailUrl =
      draft.thumbnailUrl || getVideoThumbnail(videoUrl) || "";
    const newReel = {
      id: Date.now() + Math.random(),
      url: videoUrl,
      thumbnailUrl: thumbnailUrl,
      title: draft.reelTitle || draft.content || "Draft Reel",
      description: draft.content || "",
      progress: 100,
      scheduleOption: draft.scheduledTime ? "schedule" : "publish_now",
      scheduledTime: draft.scheduledTime
        ? formatForDatetimeInput(draft.scheduledTime)
        : null,
    };

    this.setState(
      (prev) => ({
        reelsByTab: addReelToActiveTab(prev.reelsByTab, newReel, activeTab),
        selectedVideoId: newReel.id,
      }),
      this.syncMediaToProps,
    );
  };

  getSelectedVideo = () => {
    const { activeTab } = this.props;
    const { selectedVideoId, reelsByTab } = this.state;
    const tabKey = activeTab === "original" ? "original" : activeTab;
    const reels = reelsByTab[tabKey] || [];
    return reels.find((r) => r.id === selectedVideoId) || reels[0];
  };

  handleBulkPublish = async () => {
    const { selectedAccountIds, onClose, onPostCreated, accounts } = this.props;
    const { reelsByTab, schedules } = this.state;
    const processedReelsByTab = {};
    Object.keys(reelsByTab).forEach((tabKey) => {
      processedReelsByTab[tabKey] = reelsByTab[tabKey].map((reel) => ({
        ...reel,
        scheduleTimes:
          schedules.length > 0
            ? schedules
                .filter((s) => s.date && s.time)
                .map((s) => {
                  const dateTime = new Date(`${s.date}T${s.time}`);
                  return dateTime.toISOString();
                })
            : undefined,
      }));
    });

    await ReelActionHandler.handleBulkPublish({
      reelsByTab: processedReelsByTab,
      selectedAccountIds,
      socialAccounts: accounts,
      onPostCreated,
      onClose,
      reels: processedReelsByTab.original || [],
    });
  };

  handleSaveMediaEdit = (editData) => {
    const { selectedVideoId } = this.state;
    if (!selectedVideoId) return;

    this.updateReelWithSync(
      selectedVideoId,
      (reel) => ({
        ...reel,
        editData: editData,
      }),
      this.syncMediaToProps,
    );

    this.setState({ showProEditor: false });
  };

  handleCloseProEditor = () => {
    this.setState({ showProEditor: false });
  };

  handleToggleGroupScheduling = () => {
    if (this.props.isPublished) return;
    this.setState((prev) => ({
      showGroupScheduling: !prev.showGroupScheduling,
    }));
  };

  handleImportFile = () => {
    this.handleAddVideos();
    this.handleCloseAddVideoMenu();
  };

  handleAddFromUrl = () => {
    this.setState({ showUrlInput: true, urlInputValue: "" });
    this.handleCloseAddVideoMenu();
  };

  handleGroupScheduleTypeChange = (e) => {
    this.setState({ groupScheduleType: e.target.value });
  };

  handleGroupFirstPostTimeChange = (e) => {
    this.setState({ groupFirstPostTime: e.target.value });
  };

  handleReelCardClick = (e) => {
    const index = Number(e.currentTarget.dataset.reelIndex);
    const reels = this.state.reelsByTab[this.props.activeTab] || [];
    if (reels[index]) this.handleSelectVideo(reels[index].id);
  };

  handleVideoMouseOver = (e) => {
    e.target.play().catch(() => {});
  };

  handleVideoMouseOut = (e) => {
    e.target.pause();
    e.target.currentTime = 0;
  };

  handleReelCheckboxClick = (e) => {
    const index = Number(e.currentTarget.dataset.reelIndex);
    const reels = this.state.reelsByTab[this.props.activeTab] || [];
    if (reels[index]) this.handleToggleReelSelection(reels[index].id, e);
  };

  handleOpenProEditorForReel = (e) => {
    e.stopPropagation();
    const index = Number(e.currentTarget.dataset.reelIndex);
    const reels = this.state.reelsByTab[this.props.activeTab] || [];
    if (reels[index]) {
      this.setState({ showProEditor: true, selectedVideoId: reels[index].id });
    }
  };

  handleDeleteReelInGrid = (e) => {
    e.stopPropagation();
    const index = Number(e.currentTarget.dataset.reelIndex);
    const reels = this.state.reelsByTab[this.props.activeTab] || [];
    if (reels[index]) this.handleDeleteReel(reels[index].id);
  };

  handleDeleteSelectedReel = () => {
    const selectedReel = this.getSelectedVideo();
    if (selectedReel) this.handleDeleteReel(selectedReel.id);
  };

  handleSelectedReelTitleChange = (e) => {
    const selectedReel = this.getSelectedVideo();
    if (selectedReel) this.handleTitleChange(selectedReel.id, e.target.value);
  };

  handleSelectedReelDescriptionChange = (e) => {
    const selectedReel = this.getSelectedVideo();
    if (selectedReel)
      this.handleDescriptionChange(selectedReel.id, e.target.value);
  };

  handleScheduleOptionClick = (e) => {
    const opt = e.currentTarget.dataset.option;
    const selectedReel = this.getSelectedVideo();
    if (selectedReel) this.handleScheduleOptionChange(selectedReel.id, opt);
  };

  handleSelectedReelScheduledTimeChange = (e) => {
    const selectedReel = this.getSelectedVideo();
    if (selectedReel)
      this.handleScheduledTimeChange(selectedReel.id, e.target.value);
  };

  handleCloseUrlInput = () => {
    this.setState({ showUrlInput: false });
  };

  handleSetUrlValue = (val) => {
    this.setState({ urlInputValue: val });
  };

  handleSetMediaTypeNoop = () => {};

  handleUrlInputAdd = async () => {
    const { urlInputValue } = this.state;
    const url = urlInputValue;
    if (!url) return;

    const meta = await getVideoMetadata(url);
    const bytes = await getUrlFileSize(url);

    const newReel = {
      id: Date.now() + Math.random(),
      file: null,
      url: url,
      thumbnailUrl: "",
      title: extractTitleFromUrl(url),
      description: "",
      progress: 100,
      scheduleOption: "now",
      duration: meta.duration || 0,
      bytes: bytes,
      tiktokOptions: { ...DEFAULT_TIKTOK_OPTIONS },
    };
    this.setState(
      (prev) => ({
        reelsByTab: addReelsToAllTabs(prev.reelsByTab, [newReel]),
        showUrlInput: false,
        urlInputValue: "",
        selectedVideoId: prev.selectedVideoId || newReel.id,
      }),
      () => this.syncMediaToProps(),
    );
  };

  shouldComponentUpdate(nextProps, nextState) {
    if (this.props.media !== nextProps.media) return true;
    if (this.props.activeTab !== nextProps.activeTab) return true;
    if (this.props.onTabChange !== nextProps.onTabChange) return true;
    if (this.props.isEditMode !== nextProps.isEditMode) return true;
    if (this.props.lockedPlatform !== nextProps.lockedPlatform) return true;
    if (this.props.isPublished !== nextProps.isPublished) return true;

    if (this.state.selectedVideoId !== nextState.selectedVideoId) return true;
    if (this.state.showUrlInput !== nextState.showUrlInput) return true;
    if (this.state.showProEditor !== nextState.showProEditor) return true;
    if (this.state.selectedReelIds !== nextState.selectedReelIds) return true;
    if (this.state.showAddVideoMenu !== nextState.showAddVideoMenu) return true;

    const currentReels = this.state.reelsByTab[this.props.activeTab] || [];
    const nextReels = nextState.reelsByTab[nextProps.activeTab] || [];
    if (currentReels.length !== nextReels.length) return true;
    for (let i = 0; i < currentReels.length; i++) {
      if (
        currentReels[i].id !== nextReels[i].id ||
        currentReels[i].title !== nextReels[i].title ||
        currentReels[i].description !== nextReels[i].description
      )
        return true;
    }

    return false;
  }

  render() {
    const { activeTab, onTabChange, isEditMode, lockedPlatform } = this.props;
    const {
      selectedVideoId,
      reelsByTab,
      showUrlInput,
      urlInputValue,
      showProEditor,
      selectedReelIds,
    } = this.state;

    const selectedReel = this.getSelectedVideo();

    if (showProEditor && selectedReel) {
      return (
        <MediaEditorModal
          isOpen={true}
          media={{ ...selectedReel, type: "video" }}
          onClose={this.handleCloseProEditor}
          onSave={this.handleSaveMediaEdit}
        />
      );
    }

    const tabKey = activeTab === "original" ? "original" : activeTab;
    const reels = reelsByTab[tabKey] || [];
    const isTabLocked = isEditMode && lockedPlatform;

    return (
      <div className="flex-1 flex flex-col bg-background h-full overflow-hidden text-text-main relative">
        <div className="flex items-center justify-between px-4 lg:px-6 py-1.5 border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-[40]">
          <div className="flex items-center gap-4">
            <PlatformTabs
              tabs={REEL_TABS}
              activeTab={activeTab}
              onTabChange={onTabChange}
              isEditMode={isTabLocked}
              lockedPlatform={lockedPlatform}
            />

            {reels.length > 0 && (
              <button
                onClick={this.handleToggleSelectAll}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all border ${
                  selectedReelIds.size === reels.length
                    ? "bg-slate-900 border-slate-900 text-white shadow-md"
                    : "border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-all ${
                    selectedReelIds.size === reels.length
                      ? "bg-white border-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {selectedReelIds.size === reels.length && (
                    <svg
                      className="w-2.5 h-2.5 text-slate-900"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={4}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                </div>
                {selectedReelIds.size === reels.length
                  ? "Deselect All"
                  : "Select All"}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-100/80 p-0.5 rounded-lg border border-slate-200/50">
              <button
                onClick={this.handleToggleGroupScheduling}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  this.props.isPublished
                    ? "text-slate-300 cursor-not-allowed"
                    : this.state.showGroupScheduling
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-900"
                }`}
                disabled={this.props.isPublished}
              >
                <HiCalendar size={14} />
                {selectedReelIds.size > 0
                  ? `Schedule (${selectedReelIds.size})`
                  : "Schedule All"}
              </button>
            </div>

            <div className="relative">
              <button
                onClick={this.handleAddVideoMenuToggle}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all active:scale-95",
                  this.props.isPublished
                    ? "bg-secondary/10 text-text-muted cursor-not-allowed"
                    : "bg-primary text-white hover:bg-primary-hover shadow-md shadow-primary/20",
                )}
                disabled={this.props.isPublished}
              >
                <HiPlus size={14} />
                Add Videos
              </button>

              {this.state.showAddVideoMenu && (
                <>
                  <div
                    className="fixed inset-0 z-[45]"
                    onClick={this.handleCloseAddVideoMenu}
                  />
                  <div className="absolute top-full right-0 mt-2 w-48 bg-surface border border-border rounded-lg shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <button
                      onClick={this.handleImportFile}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-main hover:bg-secondary/10 hover:text-primary transition-colors text-left"
                    >
                      <HiUpload size={16} />
                      Import File
                    </button>
                    <button
                      onClick={this.handleAddFromUrl}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-main hover:bg-secondary/10 hover:text-primary transition-colors text-left"
                    >
                      <HiLink size={16} />
                      Add from URL
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {this.state.showGroupScheduling && (
          <ReelGroupSchedulePanel
            groupScheduleType={this.state.groupScheduleType}
            groupFirstPostTime={this.state.groupFirstPostTime}
            minScheduleTime={getMinScheduleTime()}
            onApply={this.handleApplyGroupSchedule}
            onTypeChange={this.handleGroupScheduleTypeChange}
            onFirstPostTimeChange={this.handleGroupFirstPostTimeChange}
          />
        )}

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 bg-secondary/5 relative overflow-hidden">
            {reels.length === 0 && (
              <div
                className="flex-1 flex flex-col items-center justify-center m-8 border-2 border-dashed border-border rounded-3xl bg-surface/50 hover:bg-surface hover:border-primary/50 transition-all cursor-pointer group"
                onClick={this.handleAddVideos}
              >
                <div className="w-14 h-14 rounded-full bg-background flex items-center justify-center mb-4 shadow-sm border border-border group-hover:scale-110 transition-transform">
                  <HiUpload className="w-6 h-6 text-text-muted group-hover:text-primary transition-colors" />
                </div>
                <h3 className="text-sm font-bold text-text-main">
                  Add Videos to start
                </h3>
                <p className="text-xs text-text-muted mt-1">
                  Click to upload or drag files here
                </p>
              </div>
            )}
            <div className="flex-1 p-6 overflow-y-auto">
              {reels.length > 0 && (
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
                  {reels.map((reel, reelIndex) => (
                    <ReelCard
                      key={reel.id}
                      reel={reel}
                      reelIndex={reelIndex}
                      isSelected={selectedVideoId === reel.id}
                      isChecked={selectedReelIds.has(reel.id)}
                      hasSelection={!!selectedVideoId}
                      onCardClick={this.handleReelCardClick}
                      onVideoMouseOver={this.handleVideoMouseOver}
                      onVideoMouseOut={this.handleVideoMouseOut}
                      onCheckboxClick={this.handleReelCheckboxClick}
                      onOpenProEditor={this.handleOpenProEditorForReel}
                      onDeleteClick={this.handleDeleteReelInGrid}
                      getVideoThumbnail={getVideoThumbnail}
                    />
                  ))}
                </div>
              )}
            </div>
            {reels.some((r) => r.progress < 100) && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-200">
                <div
                  className="h-full bg-blue-600 transition-all duration-300 relative"
                  style={{
                    width: `${reels.reduce((acc, r) => acc + r.progress, 0) / reels.length}%`,
                  }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-shimmer"></div>
                </div>
              </div>
            )}
          </div>

          <ReelSettingsSidebar
            selectedReel={selectedReel}
            schedules={this.state.schedules}
            aiSuggestions={this.state.aiSuggestions}
            daysRange={this.state.daysRange}
            spreadTimings={this.state.spreadTimings}
            minScheduleTime={getMinScheduleTime()}
            onDeleteReel={this.handleDeleteSelectedReel}
            onTitleChange={this.handleSelectedReelTitleChange}
            onDescriptionChange={this.handleSelectedReelDescriptionChange}
            onScheduleOptionClick={this.handleScheduleOptionClick}
            onScheduledTimeChange={this.handleSelectedReelScheduledTimeChange}
            onSchedulesChange={this.handleSchedulesChange}
            onToggleAiSuggestion={this.handleToggleAiSuggestion}
            onDaysRangeChange={this.handleDaysRangeChange}
            onSpreadTimingsChange={this.handleSpreadTimingsChange}
          />
        </div>

        <UrlInputModal
          isOpen={showUrlInput}
          onClose={this.handleCloseUrlInput}
          urlValue={urlInputValue}
          setUrlValue={this.handleSetUrlValue}
          mediaType="video"
          setMediaType={this.handleSetMediaTypeNoop}
          videoOnly={true}
          onAdd={this.handleUrlInputAdd}
        />

        <input
          ref={this.fileInputRef}
          type="file"
          accept=".mp4,.mov,.avi,.mkv,.webm"
          multiple
          className="hidden"
          onChange={this.handleFileSelect}
        />
      </div>
    );
  }
}

export default React.memo(ReelEditor);
