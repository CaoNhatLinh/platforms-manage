/**
 * ReelComposer Component - v3
 *
 * Cải tiến từ feedback:
 * 1. Bỏ footer riêng (sử dụng ComposerFooter của parent)
 * 2. Thêm Platform tabs (Original/Facebook/Instagram/TikTok)
 * 3. Fix First Comment placeholder
 * 4. Thêm AI cho Caption
 */
import React, { Component } from "react";
import { HiPlus, HiVideoCamera, HiXMark, HiArrowPath } from "react-icons/hi2";
import { toast } from "react-hot-toast";

// Shared Components
import { ReelActionHandler } from "../../handlers/ReelActionHandler";
import { cn } from "@/shared/utils/uiUtils";
import PlatformTabs from "../composer/PlatformTabs";
import SmartCaptionEditor from "../editor/SmartCaptionEditor";
import MultiScheduleSection from "../scheduling/MultiScheduleSection";

// Utils
import { getVideoMetadata } from "@/shared/utils/mediaUtils";
import { generateUniqueId } from "@/shared/utils/textUtils";
import { formatDurationShort, formatFileSize } from "@/shared/utils/formatters";

import MediaEditorModal from "../media/MediaEditorModal";
import DraggableMediaList from "../media/DraggableMediaList";
import MediaLibraryPickerModal from "@/modules/social/features/library/components/modals/MediaLibraryPickerModal";

// Platform Tabs
const PLATFORM_TABS = [
  { id: "original", label: "Original Draft" },
  { id: "facebook", label: "Facebook" },
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "scheduled", label: "Scheduled" },
];

class ReelComposer extends Component {
  constructor(props) {
    super(props);
    this.fileInputRef = React.createRef();
    this.state = {
      // Reels by platform
      reelsByTab: {
        original: [],
        facebook: [],
        instagram: [],
        tiktok: [],
        scheduled: [],
      },
      activeTab: "original",
      selectedReelId: null,
      checkedReelIds: new Set(), // Multi-select support

      // Edit modal
      editingReelId: null,
      showLibraryPicker: false,

      // Multi-schedule state
      schedules: [],
      aiSuggestions: [],
      daysRange: 1,
      spreadTimings: false,

      // Track selected reel status for UI
      selectedReelStatus: "publish",
    };
  }

  componentDidMount() {
    // Sync media từ props
    if (this.props.media?.length > 0) {
      this.loadMediaFromProps(this.props.media);
    }
    // Generate initial AI suggestions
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
          // Update existing reel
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
          // Add new reel
          updatedReels.push(reelData);
          hasChanges = true;
        }
      });

      if (!hasChanges) return prev;

      return {
        reelsByTab: {
          ...prev.reelsByTab,
          original: updatedReels,
          // Also update other tabs if needed, but for now keep original
        },
        selectedReelId: prev.selectedReelId || updatedReels[0]?.id,
      };
    });
  };

  // ============ SYNC TO PARENT ============
  syncToParent = () => {
    const currentReels = this.getCurrentReels();

    // Notify Parent about the CURRENT active media list
    if (this.props.setMedia) {
      // Map back to format expected by parent if needed, or pass full object
      // Parent usually expects { file, url, type } or the full object
      const parentMedia = currentReels.map((r) => ({
        ...r,
        type: "video", // Force generic type for Parent validation
        originalType: r.type, // Keep original mime type if needed
        isLocal: true, // Mark as local file for upload
      }));
      this.props.setMedia(parentMedia);
    }

    // Verify if parent has setSelectedIndex prop
    if (this.props.setSelectedIndex && this.state.selectedReelId) {
      const index = currentReels.findIndex(
        (r) => r.id === this.state.selectedReelId,
      );
      if (index >= 0) {
        this.props.setSelectedIndex(index);
      }
    }
  };

  // ============ TABS ============

  handleTabChange = (tabId) => {
    // Use callback to ensure state is updated before syncing
    this.setState({ activeTab: tabId }, () => {
      // Nếu tab platform chưa có reels, sync từ original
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

  // ============ REELS MANAGEMENT ============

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
          // Ignore
        }

        return {
          id: generateUniqueId("reel"),
          file,
          url: URL.createObjectURL(file),
          title: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
          caption: "",
          firstComment: "",
          duration,
          size: file.size, // Persist size for tabs
          type: file.type || "video/mp4", // Persist type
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
        // Sync original if we added to original (or whatever logic handles adding)
        // Usually adding goes to original or active tab?
        // Code above adds to 'original'. If active tab is not original, we might want to verify behavior.
        // But existing code adds to 'original'.

        // If active tab is NOT original, we might need to decide if we add to active tab too.
        // For now, let's stick to existing logic but call syncToParent if activeTab is original.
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
        // Optional: debounced sync if needed, but for now instant sync is safer for state consistency
        this.syncToParent();
      },
    );
  };

  getSelectedReel = () => {
    const reels = this.getCurrentReels();
    const { selectedReelId } = this.state;
    return reels.find((r) => r.id === selectedReelId) || reels[0];
  };

  // ============ SELECTION ============
  toggleCheckReel = (id) => {
    this.setState((prev) => {
      const newChecked = new Set(prev.checkedReelIds);
      if (newChecked.has(id)) {
        newChecked.delete(id);
      } else {
        newChecked.add(id);
      }
      // Notify parent about selected media change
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
      // Notify parent about selected media change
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

  // ============ REORDER (DRAG & DROP) ============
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

  // ============ CAPTION UPDATE ============
  handleCaptionChange = (newCaption) => {
    const selectedReel = this.getSelectedReel();
    if (selectedReel) {
      this.handleUpdateReel(selectedReel.id, { caption: newCaption });
    }
  };

  // ============ STATUS & SCHEDULING ============
  handleReelStatusChange = (status) => {
    const selectedReel = this.getSelectedReel();
    if (selectedReel) {
      this.handleUpdateReel(selectedReel.id, { status });
      // Update local state for immediate UI feedback
      this.setState({ selectedReelStatus: status });
      // Reset scheduledAt if switching to publish/draft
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

  // Multi-schedule handlers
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
    // Here you could call an API to get new AI suggestions based on the days range
    this.generateAiSuggestions(daysRange);
  };

  handleSpreadTimingsChange = (spreadTimings) => {
    this.setState({ spreadTimings });
  };

  generateAiSuggestions = (daysRange = 1) => {
    // Generate AI suggested times for the next N days
    const suggestions = [];
    const now = new Date();
    const startOfTomorrow = new Date(now);
    startOfTomorrow.setDate(now.getDate() + 1);
    startOfTomorrow.setHours(9, 0, 0, 0); // Start at 9 AM tomorrow

    for (let day = 0; day < daysRange; day++) {
      const baseDate = new Date(startOfTomorrow);
      baseDate.setDate(startOfTomorrow.getDate() + day);

      // Suggest 3 times per day: morning, afternoon, evening
      const times = [
        { hour: 9, label: "Morning Peak" },
        { hour: 14, label: "Afternoon" },
        { hour: 19, label: "Evening Peak" },
      ];

      times.forEach(({ hour }) => {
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

  // ============ EDIT MEDIA ============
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
    // Only re-render if relevant props changed
    if (this.props.media !== nextProps.media) return true;
    if (this.props.setMedia !== nextProps.setMedia) return true;
    if (this.props.setSelectedIndex !== nextProps.setSelectedIndex) return true;
    if (this.props.isPublished !== nextProps.isPublished) return true;

    // Check if state changed
    if (this.state.activeTab !== nextState.activeTab) return true;
    if (this.state.selectedReelId !== nextState.selectedReelId) return true;
    if (this.state.checkedReelIds !== nextState.checkedReelIds) return true;
    if (this.state.editingReelId !== nextState.editingReelId) return true;
    if (this.state.showLibraryPicker !== nextState.showLibraryPicker)
      return true;

    // Check if reels changed (simple check)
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
    // Filter videos only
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

  // ============ PUBLISHING ============
  handlePublish = () => {
    const { selectedAccountIds, onPostCreated, onClose, accounts } = this.props;
    const { reelsByTab, schedules } = this.state;

    // Convert schedules to scheduleTimes format for each reel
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
    // Move selected reels to 'scheduled' tab and set scheduleTimes
    this.setState((prev) => {
      const newReelsByTab = { ...prev.reelsByTab };
      const scheduledTab = newReelsByTab.scheduled || [];

      // Find and move selected reels to scheduled tab
      Object.keys(newReelsByTab).forEach((tabKey) => {
        if (tabKey !== "scheduled") {
          newReelsByTab[tabKey] = newReelsByTab[tabKey].filter((reel) => {
            if (selectedIds.includes(reel.id)) {
              // Move to scheduled tab with scheduleTimes
              scheduledTab.push({
                ...reel,
                status: "schedule",
                scheduleTimes: scheduleTimes.map((t) => t.toISOString()),
              });
              return false; // Remove from current tab
            }
            return true; // Keep in current tab
          });
        }
      });

      newReelsByTab.scheduled = scheduledTab;

      // Clear selection
      return {
        reelsByTab: newReelsByTab,
        checkedReelIds: new Set(),
        activeTab: "scheduled", // Switch to scheduled tab
      };
    });
  };

  // ============ RENDER ============

  render() {
    const { activeTab, selectedReelId, checkedReelIds, editingReelId } =
      this.state;

    // Compute available tabs (hide scheduled if empty)
    const availableTabs = PLATFORM_TABS.filter(
      (tab) =>
        tab.id !== "scheduled" ||
        (this.state.reelsByTab.scheduled &&
          this.state.reelsByTab.scheduled.length > 0),
    );

    // If current activeTab is not available, switch to original
    const effectiveActiveTab = availableTabs.find((t) => t.id === activeTab)
      ? activeTab
      : "original";

    const reels = this.state.reelsByTab[effectiveActiveTab] || [];
    const selectedReel =
      reels.find((r) => r.id === this.state.selectedReelId) || reels[0];
    const hasReels = reels.length > 0;

    return (
      <div className="h-full flex flex-col">
        {/* Platform Tabs */}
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
              onClick={() => this.setState({ showLibraryPicker: true })}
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

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {!hasReels ? (
            // ... Empty State ... (reuse existing or simplify)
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
              {/* Video List with Drag Support */}
              <div>
                <DraggableMediaList
                  items={reels}
                  selectedIndex={reels.findIndex(
                    (r) => r.id === selectedReelId,
                  )}
                  checkedIds={checkedReelIds}
                  onSelect={(index) => this.handleSelectReel(reels[index]?.id)}
                  onToggleCheck={(id) => this.toggleCheckReel(id)}
                  onEdit={(index) => this.handleEditReel(reels[index]?.id)}
                  onRemove={(index) => this.handleRemoveReel(reels[index]?.id)}
                  onReorder={this.handleReorderReels}
                  onAdd={this.handleAddVideos}
                  variant="reel"
                />
              </div>
              {/* Selected Reel Settings */}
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

                  {/* Duration & Size Tags */}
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

                  {/* Title */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                      Video Title
                    </label>
                    <input
                      type="text"
                      value={selectedReel.title}
                      onChange={(e) =>
                        this.handleUpdateReel(selectedReel.id, {
                          title: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  {/* Caption Editor with Smart Features */}
                  <div className="space-y-4">
                    {/* Caption Editor */}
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
                        } // Default to insta logic
                        placeholder="Write a caption..."
                      />
                    </div>
                  </div>
                  {/* First Comment */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                      First Comment{" "}
                      <span className="text-slate-400">(Optional)</span>
                    </label>
                    <textarea
                      value={selectedReel.firstComment || ""}
                      onChange={(e) =>
                        this.handleUpdateReel(selectedReel.id, {
                          firstComment: e.target.value,
                        })
                      }
                      placeholder="Add an additional comment after posting..."
                      rows={2}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      This comment will be posted automatically after your reel
                      is published.
                    </p>
                  </div>

                  {/* Publishing Options */}
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Publishing Options
                    </h4>
                    <div className="grid grid-cols-3 gap-1 mb-3">
                      {["publish", "schedule", "draft"].map((status) => (
                        <button
                          key={status}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            this.handleReelStatusChange(status);
                          }}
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
                          onChange={(e) =>
                            this.handleReelScheduleChange(e.target.value)
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-md text-xs focus:outline-none focus:border-blue-500 transition-colors"
                        />
                      </div>
                    )}
                  </div>

                  {/* Schedule Times - Only show when scheduled */}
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

        {/* Hidden File Input */}
        <input
          ref={this.fileInputRef}
          type="file"
          accept="video/*"
          multiple
          className="hidden"
          onChange={this.handleFileSelect}
        />

        {/* Media Editor Modal */}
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

        {/* Media Library Picker Modal (Videos Only) */}
        <MediaLibraryPickerModal
          isOpen={this.state.showLibraryPicker}
          onClose={() => this.setState({ showLibraryPicker: false })}
          onSelect={this.handleLibrarySelect}
          filterType="video"
          title="Select Videos from Library"
        />
      </div>
    );
  }
}

export default React.memo(ReelComposer);
