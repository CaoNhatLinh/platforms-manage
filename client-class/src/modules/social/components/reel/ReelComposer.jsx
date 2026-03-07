import React, { Component } from "react";

import { toast } from "react-hot-toast";
import { HiArrowPath, HiPlus, HiVideoCamera } from "react-icons/hi2";

import { MediaLibraryPickerModal } from "../library";
import { formatDurationShort, formatFileSize } from "../../utils/formatters";
import { getVideoMetadata } from "../../utils/mediaUtils";
import { generateUniqueId } from "../../utils/textUtils";
import { cn } from "../../utils/uiUtils";

import { ReelActionHandler } from "../../utils/reelActionHandler";
import PlatformTabs from "../composer/panels/PlatformTabs";
import SmartCaptionEditor from "../editor/caption/SmartCaptionEditor";
import DraggableMediaList from "../media/dnd/DraggableMediaList";
import MediaEditorModal from "../media/editors/MediaEditorModal";
import MultiScheduleSection from "../scheduling/MultiScheduleSection";

const PLATFORM_TABS = [
  { id: "original", label: "Original Draft" },
  { id: "facebook", label: "Facebook" },
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "scheduled", label: "Scheduled" },
];

const AI_SUGGESTION_HOURS = [
  { hour: 9, label: "Morning Peak" },
  { hour: 14, label: "Afternoon" },
  { hour: 19, label: "Evening Peak" },
];

class ReelComposer extends Component {
  constructor(props) {
    super(props);
    this.fileInputRef = React.createRef();
    this.state = {
      reelsByTab: {
        original: [],
        facebook: [],
        instagram: [],
        tiktok: [],
        scheduled: [],
      },
      activeTab: "original",
      selectedReelId: null,
      checkedReelIds: new Set(),
      editingReelId: null,
      showLibraryPicker: false,

      schedules: [],
      aiSuggestions: [],
      daysRange: 1,
      spreadTimings: false,

      selectedReelStatus: "publish",
    };
  }

  componentDidMount() {
    if (this.props.media?.length > 0) {
      this.loadMediaFromProps(this.props.media);
    }
    this.generateAiSuggestions(this.state.daysRange);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.media !== this.props.media && this.props.media?.length > 0) {
      this.loadMediaFromProps(this.props.media);
    }
  }

  loadMediaFromProps = (mediaList) => {
    const videoMedia = mediaList.filter(
      (m) =>
        m.file?.type?.startsWith("video/") ||
        m.type === "video" ||
        m.url?.match(/\.(mp4|mov|avi|webm)$/i),
    );

    if (videoMedia.length === 0) return;

    this.setState((prev) => {
      const existingReels = prev.reelsByTab.original || [];
      let updatedReels = [...existingReels];
      let hasChanges = false;

      videoMedia.forEach((m) => {
        const existingIndex = existingReels.findIndex(
          (r) =>
            r.url === m.url ||
            (r.file && m.file && r.file.name === m.file.name),
        );

        const reelData = {
          id: m.id || generateUniqueId("reel"),
          file: m.file,
          url: m.url || (m.file ? URL.createObjectURL(m.file) : ""),
          title:
            m.title ||
            m.file?.name?.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ") ||
            "Untitled",
          caption: m.caption || "",
          firstComment: m.firstComment || "",
          duration: m.duration || 0,
          size: m.file?.size || m.size,
          type: m.file?.type || m.type || "video/mp4",
          status: m.status || "publish",
          scheduledAt: m.scheduledAt || "",
        };

        if (existingIndex >= 0) {
          if (
            JSON.stringify(updatedReels[existingIndex]) !==
            JSON.stringify(reelData)
          ) {
            updatedReels[existingIndex] = {
              ...updatedReels[existingIndex],
              ...reelData,
            };
            hasChanges = true;
          }
        } else {
          updatedReels.push(reelData);
          hasChanges = true;
        }
      });

      if (!hasChanges) return prev;

      return {
        reelsByTab: {
          ...prev.reelsByTab,
          original: updatedReels,
        },
        selectedReelId: prev.selectedReelId || updatedReels[0]?.id,
      };
    });
  };

  syncToParent = () => {
    const currentReels = this.getCurrentReels();

    if (this.props.setMedia) {
      const parentMedia = currentReels.map((r) => ({
        ...r,
        type: "video",
        originalType: r.type,
        isLocal: true,
      }));
      this.props.setMedia(parentMedia);
    }

    if (this.props.setSelectedIndex && this.state.selectedReelId) {
      const index = currentReels.findIndex(
        (r) => r.id === this.state.selectedReelId,
      );
      if (index >= 0) {
        this.props.setSelectedIndex(index);
      }
    }
  };

  handleTabChange = (tabId) => {
    this.setState({ activeTab: tabId }, () => {
      const { reelsByTab } = this.state;
      if (
        tabId !== "original" &&
        reelsByTab[tabId].length === 0 &&
        reelsByTab.original.length > 0
      ) {
        this.setState(
          (prev) => ({
            reelsByTab: {
              ...prev.reelsByTab,
              [tabId]: prev.reelsByTab.original.map((r) => ({ ...r })),
            },
          }),
          () => {
            this.syncToParent();
          },
        );
      } else {
        this.syncToParent();
      }
    });
  };

  handleSyncFromOriginal = () => {
    const { activeTab } = this.state;
    if (activeTab === "original") return;

    this.setState(
      (prev) => ({
        reelsByTab: {
          ...prev.reelsByTab,
          [activeTab]: prev.reelsByTab.original.map((r) => ({ ...r })),
        },
      }),
      () => {
        this.syncToParent();
        toast.success("Synced with Original content");
      },
    );
  };

  getCurrentReels = () => {
    const { reelsByTab, activeTab } = this.state;
    return reelsByTab[activeTab] || [];
  };

  handleAddVideos = () => {
    this.fileInputRef.current?.click();
  };

  handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const videoFiles = files.filter((f) => f.type.startsWith("video/"));
    if (videoFiles.length !== files.length) {
      toast.error("Chỉ hỗ trợ file video cho Reels");
    }

    const newReels = await Promise.all(
      videoFiles.map(async (file) => {
        let duration = 0;
        try {
          const metadata = await getVideoMetadata(file);
          duration = metadata.duration;
        } catch {
        }

        return {
          id: generateUniqueId("reel"),
          file,
          url: URL.createObjectURL(file),
          title: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
          caption: "",
          firstComment: "",
          duration,
          size: file.size,
          type: file.type || "video/mp4",
          status: "publish",
          scheduledAt: "",
          isLocal: true,
        };
      }),
    );

    this.setState(
      (prev) => ({
        reelsByTab: {
          ...prev.reelsByTab,
          original: [...prev.reelsByTab.original, ...newReels],
        },
        selectedReelId: prev.selectedReelId || newReels[0]?.id,
      }),
      () => {
        if (this.state.activeTab === "original") {
          this.syncToParent();
        }
      },
    );

    e.target.value = "";
    toast.success(`Added ${newReels.length} video`);
  };

  handleSelectReel = (reelId) => {
    const selectedReel = this.getCurrentReels().find((r) => r.id === reelId);
    this.setState(
      {
        selectedReelId: reelId,
        selectedReelStatus: selectedReel ? selectedReel.status : "publish",
      },
      () => {
        if (this.props.setSelectedIndex) {
          const currentReels = this.getCurrentReels();
          const index = currentReels.findIndex((r) => r.id === reelId);
          if (index >= 0) this.props.setSelectedIndex(index);
        }
      },
    );
  };

  handleRemoveReel = (reelId) => {
    const { activeTab } = this.state;

    this.setState(
      (prev) => {
        const newReels = prev.reelsByTab[activeTab].filter(
          (r) => r.id !== reelId,
        );
        return {
          reelsByTab: {
            ...prev.reelsByTab,
            [activeTab]: newReels,
          },
          selectedReelId:
            prev.selectedReelId === reelId
              ? newReels[0]?.id || null
              : prev.selectedReelId,
        };
      },
      () => {
        this.syncToParent();
      },
    );
  };

  handleUpdateReel = (reelId, updates) => {
    const { activeTab } = this.state;

    this.setState(
      (prev) => ({
        reelsByTab: {
          ...prev.reelsByTab,
          [activeTab]: prev.reelsByTab[activeTab].map((r) =>
            r.id === reelId ? { ...r, ...updates } : r,
          ),
        },
      }),
      () => {
        this.syncToParent();
      },
    );
  };

  getSelectedReel = () => {
    const reels = this.getCurrentReels();
    const { selectedReelId } = this.state;
    return reels.find((r) => r.id === selectedReelId) || reels[0];
  };

  toggleCheckReel = (id) => {
    this.setState((prev) => {
      const newChecked = new Set(prev.checkedReelIds);
      if (newChecked.has(id)) {
        newChecked.delete(id);
      } else {
        newChecked.add(id);
      }
      if (this.props.onSelectedMediaChange) {
        setTimeout(() => {
          this.props.onSelectedMediaChange({
            type: "reel",
            selectedIds: Array.from(newChecked),
          });
        }, 0);
      }
      return { checkedReelIds: newChecked };
    });
  };

  toggleSelectAll = () => {
    const reels = this.getCurrentReels();
    this.setState((prev) => {
      const allSelected = reels.every((r) => prev.checkedReelIds.has(r.id));
      const newChecked = allSelected
        ? new Set()
        : new Set(reels.map((r) => r.id));
      if (this.props.onSelectedMediaChange) {
        setTimeout(() => {
          this.props.onSelectedMediaChange({
            type: "reel",
            selectedIds: Array.from(newChecked),
          });
        }, 0);
      }
      return { checkedReelIds: newChecked };
    });
  };

  handleReorderReels = (newReels) => {
    const { activeTab } = this.state;
    this.setState(
      (prev) => ({
        reelsByTab: {
          ...prev.reelsByTab,
          [activeTab]: newReels,
        },
      }),
      () => {
        this.syncToParent();
      },
    );
  };

  handleCaptionChange = (newCaption) => {
    const selectedReel = this.getSelectedReel();
    if (selectedReel) {
      this.handleUpdateReel(selectedReel.id, { caption: newCaption });
    }
  };

  handleReelStatusChange = (status) => {
    const selectedReel = this.getSelectedReel();
    if (selectedReel) {
      this.handleUpdateReel(selectedReel.id, { status });
      this.setState({ selectedReelStatus: status });
      if (status !== "schedule") {
        this.handleUpdateReel(selectedReel.id, { scheduledAt: "" });
      }
    }
  };

  handleReelScheduleChange = (date) => {
    const selectedReel = this.getSelectedReel();
    if (selectedReel) {
      this.handleUpdateReel(selectedReel.id, {
        scheduledAt: date,
        status: "schedule",
      });
    }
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
    this.setState({ daysRange });
    this.generateAiSuggestions(daysRange);
  };

  handleSpreadTimingsChange = (spreadTimings) => {
    this.setState({ spreadTimings });
  };

  handleOpenLibraryPicker = () => {
    this.setState({ showLibraryPicker: true });
  };

  handleCloseLibraryPicker = () => {
    this.setState({ showLibraryPicker: false });
  };

  handleSelectedReelTitleChange = (e) => {
    const selectedReel = this.getSelectedReel();
    if (selectedReel) {
      this.handleUpdateReel(selectedReel.id, { title: e.target.value });
    }
  };

  handleSelectedReelFirstCommentChange = (e) => {
    const selectedReel = this.getSelectedReel();
    if (selectedReel) {
      this.handleUpdateReel(selectedReel.id, { firstComment: e.target.value });
    }
  };

  handleStatusButtonClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const status = e.currentTarget.dataset.status;
    this.handleReelStatusChange(status);
  };

  handleScheduleDateTimeChange = (e) => {
    this.handleReelScheduleChange(e.target.value);
  };

  handleSelectReelByIndex = (index) => {
    const reels = this.getCurrentReels();
    this.handleSelectReel(reels[index]?.id);
  };

  handleEditReelByIndex = (index) => {
    const reels = this.getCurrentReels();
    this.handleEditReel(reels[index]?.id);
  };

  handleRemoveReelByIndex = (index) => {
    const reels = this.getCurrentReels();
    this.handleRemoveReel(reels[index]?.id);
  };

  generateAiSuggestions = (daysRange = 1) => {
    const suggestions = [];
    const now = new Date();
    const startOfTomorrow = new Date(now);
    startOfTomorrow.setDate(now.getDate() + 1);
    startOfTomorrow.setHours(9, 0, 0, 0);

    for (let day = 0; day < daysRange; day++) {
      const baseDate = new Date(startOfTomorrow);
      baseDate.setDate(startOfTomorrow.getDate() + day);

      AI_SUGGESTION_HOURS.forEach(({ hour }) => {
        const suggestionTime = new Date(baseDate);
        suggestionTime.setHours(hour, 0, 0, 0);
        if (suggestionTime > now) {
          suggestions.push({
            datetime: suggestionTime.toISOString(),
            selected: false,
          });
        }
      });
    }

    this.setState({ aiSuggestions: suggestions });
  };

  handleEditReel = (reelId) => {
    this.setState({ editingReelId: reelId });
  };

  handleCloseEditModal = () => {
    this.setState({ editingReelId: null });
  };

  handleSaveEditedReel = (editedMedia) => {
    const { editingReelId, activeTab } = this.state;
    if (!editingReelId) return;

    this.setState((prev) => {
      const newReels = prev.reelsByTab[activeTab].map((r) =>
        r.id === editingReelId ? { ...r, editData: editedMedia } : r,
      );
      return {
        reelsByTab: {
          ...prev.reelsByTab,
          [activeTab]: newReels,
        },
        editingReelId: null,
      };
    });
    toast.success("Video updated!");
  };

  shouldComponentUpdate(nextProps, nextState) {
    if (this.props.media !== nextProps.media) return true;
    if (this.props.setMedia !== nextProps.setMedia) return true;
    if (this.props.setSelectedIndex !== nextProps.setSelectedIndex) return true;
    if (this.props.isPublished !== nextProps.isPublished) return true;

    if (this.state.activeTab !== nextState.activeTab) return true;
    if (this.state.selectedReelId !== nextState.selectedReelId) return true;
    if (this.state.checkedReelIds !== nextState.checkedReelIds) return true;
    if (this.state.editingReelId !== nextState.editingReelId) return true;
    if (this.state.showLibraryPicker !== nextState.showLibraryPicker)
      return true;

    const currentReels = this.getCurrentReels();
    const nextReels = nextState.reelsByTab[nextState.activeTab] || [];
    if (currentReels.length !== nextReels.length) return true;
    for (let i = 0; i < currentReels.length; i++) {
      if (
        currentReels[i].id !== nextReels[i].id ||
        currentReels[i].title !== nextReels[i].title ||
        currentReels[i].caption !== nextReels[i].caption
      )
        return true;
    }

    return false;
  }

  handleLibrarySelect = (selectedAssets) => {
    const videoAssets = selectedAssets.filter((a) => a.type === "video");
    if (videoAssets.length === 0) {
      toast.error("Please select video files only");
      return;
    }

    const newReels = videoAssets.map((asset) => ({
      id: generateUniqueId("reel"),
      url: asset.url,
      title: asset.name?.replace(/\.[^/.]+$/, "") || "Library Video",
      caption: "",
      firstComment: "",
      duration: asset.duration || 0,
      size: asset.size,
      type: asset.mimeType || "video/mp4",
      status: "publish",
      scheduledAt: "",
      isFromLibrary: true,
      libraryAssetId: asset.id,
    }));

    this.setState(
      (prev) => ({
        reelsByTab: {
          ...prev.reelsByTab,
          original: [...prev.reelsByTab.original, ...newReels],
        },
        selectedReelId: prev.selectedReelId || newReels[0]?.id,
        showLibraryPicker: false,
      }),
      () => {
        if (this.state.activeTab === "original") {
          this.syncToParent();
        }
        toast.success(`Added ${newReels.length} video(s) from library`);
      },
    );
  };

  handlePublish = () => {
    const { selectedAccountIds, onPostCreated, onClose, accounts } = this.props;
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

    ReelActionHandler.handleBulkPublish({
      reels: processedReelsByTab.original || [],
      selectedAccountIds,
      onPostCreated,
      onClose,
      reelsByTab: processedReelsByTab,
      socialAccounts: accounts,
    });
  };

  handleBulkScheduleApply = (selectedIds, scheduleTimes) => {
    this.setState((prev) => {
      const newReelsByTab = { ...prev.reelsByTab };
      const scheduledTab = newReelsByTab.scheduled || [];

      Object.keys(newReelsByTab).forEach((tabKey) => {
        if (tabKey !== "scheduled") {
          newReelsByTab[tabKey] = newReelsByTab[tabKey].filter((reel) => {
            if (selectedIds.includes(reel.id)) {
              scheduledTab.push({
                ...reel,
                status: "schedule",
                scheduleTimes: scheduleTimes.map((t) => t.toISOString()),
              });
              return false;
            }
            return true;
          });
        }
      });

      newReelsByTab.scheduled = scheduledTab;

      return {
        reelsByTab: newReelsByTab,
        checkedReelIds: new Set(),
        activeTab: "scheduled",
      };
    });
  };

  render() {
    const { activeTab, selectedReelId, checkedReelIds, editingReelId } =
      this.state;

    const availableTabs = PLATFORM_TABS.filter(
      (tab) =>
        tab.id !== "scheduled" ||
        (this.state.reelsByTab.scheduled &&
          this.state.reelsByTab.scheduled.length > 0),
    );

    const effectiveActiveTab = availableTabs.find((t) => t.id === activeTab)
      ? activeTab
      : "original";

    const reels = this.state.reelsByTab[effectiveActiveTab] || [];
    const selectedReel =
      reels.find((r) => r.id === this.state.selectedReelId) || reels[0];
    const hasReels = reels.length > 0;

    return (
      <div className="h-full flex flex-col">
        <div className="px-4 py-2 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
          <PlatformTabs
            tabs={availableTabs}
            activeTab={effectiveActiveTab}
            onTabChange={this.handleTabChange}
          />

          <div className="flex items-center gap-2">
            {effectiveActiveTab !== "original" && (
              <button
                onClick={this.handleSyncFromOriginal}
                className="flex items-center gap-1 px-2 py-1 text-[10px] text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded"
              >
                <HiArrowPath size={12} />
                Sync
              </button>
            )}
            <button
              onClick={this.handleOpenLibraryPicker}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 text-slate-700 rounded-md text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              From Library
            </button>
            <button
              onClick={this.handleAddVideos}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              <HiPlus size={14} />
              Add Video
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {!hasReels ? (
            <div
              onClick={this.handleAddVideos}
              className="h-full flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 transition-all"
            >
              <HiVideoCamera size={40} className="text-slate-400 mb-3" />
              <p className="text-sm font-medium text-slate-600">
                Click to add videos
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Files up to 60s, 100MB
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <DraggableMediaList
                  items={reels}
                  selectedIndex={reels.findIndex(
                    (r) => r.id === selectedReelId,
                  )}
                  checkedIds={checkedReelIds}
                  onSelect={this.handleSelectReelByIndex}
                  onToggleCheck={(id) => this.toggleCheckReel(id)}
                  onEdit={this.handleEditReelByIndex}
                  onRemove={this.handleRemoveReelByIndex}
                  onReorder={this.handleReorderReels}
                  onAdd={this.handleAddVideos}
                  variant="reel"
                />
              </div>
              {selectedReel && (
                <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-4 h-fit">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <HiVideoCamera size={18} className="text-blue-600" />
                      <span className="text-sm font-bold text-slate-900">
                        Reel Settings
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 uppercase">
                      Metadata Editor
                    </span>
                  </div>

                  <div className="flex gap-2 text-xs">
                    <span className="px-2 py-1 bg-slate-100 rounded text-slate-600">
                      {formatDurationShort(selectedReel.duration)} Duration
                    </span>
                    {(selectedReel.file?.size || selectedReel.size) && (
                      <span className="px-2 py-1 bg-slate-100 rounded text-slate-600">
                        {formatFileSize(
                          selectedReel.file?.size || selectedReel.size,
                        )}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                      Video Title
                    </label>
                    <input
                      type="text"
                      value={selectedReel.title}
                      onChange={this.handleSelectedReelTitleChange}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                        Caption
                      </label>
                      <SmartCaptionEditor
                        value={selectedReel.caption}
                        onChange={this.handleCaptionChange}
                        platform={
                          effectiveActiveTab === "original" ||
                          effectiveActiveTab === "scheduled"
                            ? "instagram"
                            : effectiveActiveTab
                        }
                        placeholder="Write a caption..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                      First Comment{" "}
                      <span className="text-slate-400">(Optional)</span>
                    </label>
                    <textarea
                      value={selectedReel.firstComment || ""}
                      onChange={this.handleSelectedReelFirstCommentChange}
                      placeholder="Add an additional comment after posting..."
                      rows={2}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      This comment will be posted automatically after your reel
                      is published.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Publishing Options
                    </h4>
                    <div className="grid grid-cols-3 gap-1 mb-3">
                      {["publish", "schedule", "draft"].map((status) => (
                        <button
                          key={status}
                          data-status={status}
                          onClick={this.handleStatusButtonClick}
                          className={cn(
                            "px-2 py-1.5 rounded-md text-[11px] font-semibold capitalize border transition-all",
                            this.state.selectedReelStatus === status
                              ? "bg-white border-blue-200 text-blue-700 shadow-sm"
                              : "bg-transparent border-transparent text-slate-500 hover:bg-white/50",
                          )}
                        >
                          {status}
                        </button>
                      ))}
                    </div>

                    {this.state.selectedReelStatus === "schedule" && (
                      <div className="animate-in slide-in-from-top-2 fade-in duration-200">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                          Schedule Time
                        </label>
                        <input
                          type="datetime-local"
                          value={selectedReel.scheduledAt || ""}
                          onChange={this.handleScheduleDateTimeChange}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-md text-xs focus:outline-none focus:border-blue-500 transition-colors"
                        />
                      </div>
                    )}
                  </div>

                  {this.state.selectedReelStatus === "schedule" && (
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                        Schedule Times
                      </h4>
                      <MultiScheduleSection
                        schedules={this.state.schedules}
                        onSchedulesChange={this.handleSchedulesChange}
                        aiSuggestions={this.state.aiSuggestions}
                        onToggleAiSuggestion={this.handleToggleAiSuggestion}
                        daysRange={this.state.daysRange}
                        onDaysRangeChange={this.handleDaysRangeChange}
                        spreadTimings={this.state.spreadTimings}
                        onSpreadTimingsChange={this.handleSpreadTimingsChange}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <input
          ref={this.fileInputRef}
          type="file"
          accept="video/*"
          multiple
          className="hidden"
          onChange={this.handleFileSelect}
        />

        {editingReelId &&
          (() => {
            const editingReel = reels.find((r) => r.id === editingReelId);
            return (
              editingReel && (
                <MediaEditorModal
                  isOpen={true}
                  media={editingReel}
                  onClose={this.handleCloseEditModal}
                  onSave={this.handleSaveEditedReel}
                />
              )
            );
          })()}


        <MediaLibraryPickerModal
          isOpen={this.state.showLibraryPicker}
          onClose={this.handleCloseLibraryPicker}
          onSelect={this.handleLibrarySelect}
          filterType="video"
          title="Select Videos from Library"
        />
      </div>
    );
  }
}

export default React.memo(ReelComposer);
