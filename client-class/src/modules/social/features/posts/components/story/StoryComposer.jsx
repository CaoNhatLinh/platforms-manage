/**
 * StoryComposer Component - v2
 *
 * Cải tiến:
 * 1. Bỏ footer riêng (sử dụng ComposerFooter của parent)
 * 2. Thêm Platform tabs (Original/Facebook/Instagram)
 * 3. Thêm AI caption suggestion
 */
import React, { Component } from "react";
import {
  HiPlus,
  HiPhoto,
  HiXMark,
  HiArrowPath,
  HiSparkles,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";
import StoryActionHandler from "../../handlers/StoryActionHandler";

// Shared Components
import { cn } from "@/shared/utils/uiUtils";
import PlatformTabs from "../composer/PlatformTabs";
import SmartCaptionEditor from "../editor/SmartCaptionEditor";
import MediaEditorModal from "../media/MediaEditorModal";
import DraggableMediaList from "../media/DraggableMediaList";
import MediaLibraryPickerModal from "@/modules/social/features/library/components/modals/MediaLibraryPickerModal";
import MultiScheduleSection from "../scheduling/MultiScheduleSection";

// Utils
import { getVideoMetadata } from "@/shared/utils/mediaUtils";
import { generateUniqueId } from "@/shared/utils/textUtils";

// Platform Tabs for Stories (TikTok không có Stories)
const PLATFORM_TABS = [
  { id: "original", label: "Original Draft" },
  { id: "facebook", label: "Facebook" },
  { id: "instagram", label: "Instagram" },
  { id: "scheduled", label: "Scheduled" },
];

class StoryComposer extends Component {
  constructor(props) {
    super(props);
    this.fileInputRef = React.createRef();
    this.state = {
      // Media by platform
      mediaByTab: {
        original: [],
        facebook: [],
        instagram: [],
        scheduled: [],
      },
      activeTab: "original",
      selectedMediaIndex: 0,
      checkedMediaIds: new Set(), // Multi-select support

      // Caption (stories có thể có text overlay)
      storyCaption: "",

      // Edit modal
      editingMediaIndex: null,
      showLibraryPicker: false,

      // Multi-schedule state
      schedules: [],
      aiSuggestions: [],
      daysRange: 1,
      spreadTimings: false,

      // Track selected story status for UI
      selectedStoryStatus: "publish",
    };
  }

  componentDidMount() {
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
    const items = mediaList.map((m) => {
      const isVideo =
        m.file?.type?.startsWith("video/") ||
        m.type === "video" ||
        m.url?.match(/\.(mp4|mov|avi|webm)$/i);

      return {
        id: m.id || generateUniqueId("story"),
        file: m.file,
        url: m.url || (m.file ? URL.createObjectURL(m.file) : ""),
        type: isVideo ? "video" : "image",
        duration: m.duration || 0,
        name: m.file?.name || m.name || (isVideo ? "Video" : "Image"),
        size: m.file?.size || m.size,
        originalType: m.file?.type || m.type,
        status: m.status || "publish",
        scheduledAt: m.scheduledAt || "",
      };
    });

    if (items.length > 0) {
      this.setState((prev) => {
        const existingMedia = prev.mediaByTab.original || [];
        let updatedMedia = [...existingMedia];
        let hasChanges = false;

        items.forEach((m) => {
          const existingIndex = existingMedia.findIndex(
            (existing) =>
              existing.url === m.url ||
              (existing.file && m.file && existing.file.name === m.file.name),
          );

          if (existingIndex >= 0) {
            // Update existing media
            if (
              JSON.stringify(updatedMedia[existingIndex]) !== JSON.stringify(m)
            ) {
              updatedMedia[existingIndex] = {
                ...updatedMedia[existingIndex],
                ...m,
              };
              hasChanges = true;
            }
          } else {
            // Add new media
            updatedMedia.push(m);
            hasChanges = true;
          }
        });

        if (!hasChanges) return prev;

        return {
          mediaByTab: {
            ...prev.mediaByTab,
            original: updatedMedia,
          },
          selectedMediaIndex:
            prev.selectedMediaIndex !== undefined ? prev.selectedMediaIndex : 0,
        };
      });
    }
  };

  // ============ TABS ============

  handleTabChange = (tabId) => {
    this.setState({ activeTab: tabId });

    const { mediaByTab } = this.state;
    if (
      tabId !== "original" &&
      mediaByTab[tabId].length === 0 &&
      mediaByTab.original.length > 0
    ) {
      this.setState((prev) => ({
        mediaByTab: {
          ...prev.mediaByTab,
          [tabId]: prev.mediaByTab.original.map((m) => ({ ...m })),
        },
      }));
    }
  };

  handleSyncFromOriginal = () => {
    const { activeTab } = this.state;
    if (activeTab === "original") return;

    this.setState((prev) => ({
      mediaByTab: {
        ...prev.mediaByTab,
        [activeTab]: prev.mediaByTab.original.map((m) => ({ ...m })),
      },
    }));
    toast.success("Synced with Original content");
  };

  getCurrentMedia = () => {
    const { mediaByTab, activeTab } = this.state;
    return mediaByTab[activeTab] || [];
  };

  // ============ MEDIA HANDLING ============

  handleAddMedia = () => {
    this.fileInputRef.current?.click();
  };

  handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter(
      (f) => f.type.startsWith("video/") || f.type.startsWith("image/"),
    );

    const newItems = await Promise.all(
      validFiles.map(async (file) => {
        const isVideo = file.type.startsWith("video/");
        let duration = 0;

        if (isVideo) {
          try {
            const metadata = await getVideoMetadata(file);
            duration = metadata.duration;

            if (duration > 60) {
              toast.error(`Video "${file.name}" dài hơn 60s`);
              return null;
            }
          } catch {
            // Ignore
          }
        }

        return {
          id: generateUniqueId("story"),
          file,
          url: URL.createObjectURL(file),
          type: isVideo ? "video" : "image",
          duration,
          name: file.name,
          size: file.size,
          originalType: file.type,
          status: "publish",
          scheduledAt: "",
          isLocal: true,
        };
      }),
    );

    const validItems = newItems.filter(Boolean);

    this.setState((prev) => ({
      mediaByTab: {
        ...prev.mediaByTab,
        original: [...prev.mediaByTab.original, ...validItems],
      },
      selectedMediaIndex: prev.mediaByTab.original.length,
    }));

    // Notify parent
    if (this.props.setMedia) {
      const allMedia = [
        ...(this.props.media || []),
        ...validItems.map((item) => ({
          file: item.file,
          url: item.url,
          type: item.type,
          isLocal: true, // Mark as local file for upload
        })),
      ];
      this.props.setMedia(allMedia);
    }

    e.target.value = "";

    if (validItems.length > 0) {
      toast.success(`Added ${validItems.length} media`);
    }
  };

  handleRemoveMedia = (index) => {
    const { activeTab } = this.state;

    this.setState((prev) => {
      const newItems = [...prev.mediaByTab[activeTab]];
      newItems.splice(index, 1);

      return {
        mediaByTab: {
          ...prev.mediaByTab,
          [activeTab]: newItems,
        },
        selectedMediaIndex: Math.min(
          prev.selectedMediaIndex,
          newItems.length - 1,
        ),
      };
    });
  };

  handleSelectMedia = (index) => {
    const selectedMedia = this.getCurrentMedia()[index];
    this.setState({
      selectedMediaIndex: index,
      selectedStoryStatus: selectedMedia ? selectedMedia.status : "publish",
    });
    // Notify parent if callback provided
    if (this.props.onSelectMedia) {
      this.props.onSelectMedia(index);
    }
  };

  // ============ SELECTION ============
  toggleCheckMedia = (index) => {
    const media = this.getCurrentMedia()[index];
    if (!media) return;
    const id = media.id;

    this.setState((prev) => {
      const newChecked = new Set(prev.checkedMediaIds);
      if (newChecked.has(id)) {
        newChecked.delete(id);
      } else {
        newChecked.add(id);
      }
      // Notify parent about selected media change
      if (this.props.onSelectedMediaChange) {
        setTimeout(() => {
          this.props.onSelectedMediaChange({
            type: "story",
            selectedIds: Array.from(newChecked),
          });
        }, 0);
      }
      return { checkedMediaIds: newChecked };
    });
  };

  toggleSelectAll = () => {
    const items = this.getCurrentMedia();
    this.setState((prev) => {
      const allSelected = items.every((m) => prev.checkedMediaIds.has(m.id));
      if (allSelected) {
        return { checkedMediaIds: new Set() };
      } else {
        return { checkedMediaIds: new Set(items.map((m) => m.id)) };
      }
    });
  };

  // ============ REORDER (DRAG & DROP) ============
  handleReorderMedia = (newItems) => {
    const { activeTab } = this.state;
    this.setState((prev) => ({
      mediaByTab: {
        ...prev.mediaByTab,
        [activeTab]: newItems,
      },
    }));
    // Notify parent
    if (this.props.setMedia) {
      this.props.setMedia(
        newItems.map((item) => ({
          file: item.file,
          url: item.url,
          type: item.type,
          isLocal: true,
        })),
      );
    }
  };

  handleCaptionChange = (newCaption) => {
    this.setState({ storyCaption: newCaption });
  };

  onEmojiClick = (emojiData) => {
    this.setState((prev) => ({
      storyCaption: (prev.storyCaption || "") + emojiData.emoji,
      showEmojiPicker: false,
    }));
  };

  handleHashtagSelect = (tags) => {
    this.setState((prev) => {
      const current = prev.storyCaption || "";
      const newCaption = current.endsWith(" ")
        ? current + tags
        : current + " " + tags;
      return {
        storyCaption: newCaption,
        showHashtagManager: false,
      };
    });
    toast.success("Hashtags added!");
  };

  handleUpdateMedia = (index, updates) => {
    const { activeTab } = this.state;
    this.setState((prev) => {
      const newItems = [...prev.mediaByTab[activeTab]];
      if (newItems[index]) {
        newItems[index] = { ...newItems[index], ...updates };
      }
      return {
        mediaByTab: {
          ...prev.mediaByTab,
          [activeTab]: newItems,
        },
      };
    });
  };

  handleStatusChange = (status) => {
    const { selectedMediaIndex } = this.state;
    this.handleUpdateMedia(selectedMediaIndex, { status });
    // Update local state for immediate UI feedback
    this.setState({ selectedStoryStatus: status });
    if (status !== "schedule") {
      this.handleUpdateMedia(selectedMediaIndex, { scheduledAt: "" });
    }
  };

  handleScheduleChange = (date) => {
    const { selectedMediaIndex } = this.state;
    this.handleUpdateMedia(selectedMediaIndex, {
      scheduledAt: date,
      status: "schedule",
    });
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
  handleEditMedia = (index) => {
    this.setState({ editingMediaIndex: index });
  };

  handleCloseEditModal = () => {
    this.setState({ editingMediaIndex: null });
  };

  handleSaveEditedMedia = (editedMedia) => {
    const { editingMediaIndex, activeTab } = this.state;
    if (editingMediaIndex === null) return;

    this.setState((prev) => {
      const newItems = [...prev.mediaByTab[activeTab]];
      if (newItems[editingMediaIndex]) {
        newItems[editingMediaIndex] = {
          ...newItems[editingMediaIndex],
          editData: editedMedia,
        };
      }
      return {
        mediaByTab: {
          ...prev.mediaByTab,
          [activeTab]: newItems,
        },
        editingMediaIndex: null,
      };
    });
    toast.success("Media updated!");
  };

  handleLibrarySelect = (selectedAssets) => {
    const newItems = selectedAssets.map((asset) => ({
      id: generateUniqueId("story"),
      url: asset.url,
      type: asset.type || "image",
      name: asset.name || "Library Media",
      duration: asset.duration || 0,
      size: asset.size,
      originalType: asset.mimeType,
      status: "publish",
      scheduledAt: "",
      isFromLibrary: true,
      libraryAssetId: asset.id,
    }));

    this.setState((prev) => ({
      mediaByTab: {
        ...prev.mediaByTab,
        original: [...prev.mediaByTab.original, ...newItems],
      },
      selectedMediaIndex: prev.mediaByTab.original.length,
      showLibraryPicker: false,
    }));

    // Notify parent
    if (this.props.setMedia) {
      const allMedia = [
        ...(this.props.media || []),
        ...newItems.map((item) => ({
          url: item.url,
          type: item.type,
          isFromLibrary: true,
          libraryAssetId: item.libraryAssetId,
        })),
      ];
      this.props.setMedia(allMedia);
    }

    toast.success(`Added ${newItems.length} media from library`);
  };

  // ============ PUBLISHING ============
  handlePublish = () => {
    const { selectedAccountIds, onPostCreated, onClose, accounts } = this.props;
    const { mediaByTab, storyCaption, schedules } = this.state;

    // Convert schedules to scheduleTimes format for each media item
    const processedMediaByTab = {};
    Object.keys(mediaByTab).forEach((tabKey) => {
      processedMediaByTab[tabKey] = mediaByTab[tabKey].map((item) => ({
        ...item,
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

    StoryActionHandler.handleBulkPublish({
      media: processedMediaByTab.original || [],
      selectedAccountIds,
      onPostCreated,
      onClose,
      mediaByTab: processedMediaByTab,
      socialAccounts: accounts,
      storyCaption,
    });
  };

  handleBulkScheduleApply = (selectedIds, scheduleTimes) => {
    // Move selected stories to 'scheduled' tab and set scheduleTimes
    this.setState((prev) => {
      const newMediaByTab = { ...prev.mediaByTab };
      const scheduledTab = newMediaByTab.scheduled || [];

      // Find and move selected media to scheduled tab
      Object.keys(newMediaByTab).forEach((tabKey) => {
        if (tabKey !== "scheduled") {
          newMediaByTab[tabKey] = newMediaByTab[tabKey].filter((item) => {
            if (selectedIds.includes(item.id)) {
              // Move to scheduled tab with scheduleTimes
              scheduledTab.push({
                ...item,
                status: "schedule",
                scheduleTimes: scheduleTimes.map((t) => t.toISOString()),
              });
              return false; // Remove from current tab
            }
            return true; // Keep in current tab
          });
        }
      });

      newMediaByTab.scheduled = scheduledTab;

      // Clear selection
      return {
        mediaByTab: newMediaByTab,
        checkedMediaIds: new Set(),
        activeTab: "scheduled", // Switch to scheduled tab
      };
    });
  };

  shouldComponentUpdate(nextProps, nextState) {
    // Only re-render if relevant props changed
    if (this.props.media !== nextProps.media) return true;
    if (this.props.setMedia !== nextProps.setMedia) return true;
    if (this.props.setSelectedIndex !== nextProps.setSelectedIndex) return true;
    if (this.props.isPublished !== nextProps.isPublished) return true;
    if (this.props.selectedAccountIds !== nextProps.selectedAccountIds)
      return true;
    if (this.props.onPostCreated !== nextProps.onPostCreated) return true;
    if (this.props.onClose !== nextProps.onClose) return true;
    if (this.props.accounts !== nextProps.accounts) return true;

    // Check if state changed
    if (this.state.activeTab !== nextState.activeTab) return true;
    if (this.state.selectedMediaIndex !== nextState.selectedMediaIndex)
      return true;
    if (this.state.checkedMediaIds !== nextState.checkedMediaIds) return true;
    if (this.state.editingMediaIndex !== nextState.editingMediaIndex)
      return true;
    if (this.state.showLibraryPicker !== nextState.showLibraryPicker)
      return true;
    if (this.state.storyCaption !== nextState.storyCaption) return true;

    // Check if media changed (simple check)
    const currentMedia = this.getCurrentMedia();
    const nextMedia = nextState.mediaByTab[nextState.activeTab] || [];
    if (currentMedia.length !== nextMedia.length) return true;
    for (let i = 0; i < currentMedia.length; i++) {
      if (
        currentMedia[i].id !== nextMedia[i].id ||
        currentMedia[i].name !== nextMedia[i].name ||
        currentMedia[i].url !== nextMedia[i].url
      )
        return true;
    }

    return false;
  }

  // ============ RENDER ============

  render() {
    const {
      activeTab,
      selectedMediaIndex,
      storyCaption,
      checkedMediaIds,
      editingMediaIndex,
    } = this.state;

    // Compute available tabs (hide scheduled if empty)
    const availableTabs = PLATFORM_TABS.filter(
      (tab) =>
        tab.id !== "scheduled" ||
        (this.state.mediaByTab.scheduled &&
          this.state.mediaByTab.scheduled.length > 0),
    );

    // If current activeTab is not available, switch to original
    const effectiveActiveTab = availableTabs.find((t) => t.id === activeTab)
      ? activeTab
      : "original";

    const mediaItems = this.state.mediaByTab[effectiveActiveTab] || [];
    const hasMedia = mediaItems.length > 0;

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
                className="flex items-center gap-1 px-2 py-1 text-[10px] text-slate-500 hover:text-pink-600 hover:bg-pink-50 rounded"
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
              onClick={this.handleAddMedia}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-pink-500 text-white rounded-md text-xs font-semibold hover:bg-pink-600 transition-colors"
            >
              <HiPlus size={14} />
              Add Media
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {!hasMedia ? (
            // Empty State
            <div
              onClick={this.handleAddMedia}
              className="h-full flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-pink-400 hover:bg-pink-50/50 transition-all"
            >
              <HiPhoto size={40} className="text-slate-400 mb-3" />
              <p className="text-sm font-medium text-slate-600">
                Click to add media
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Images or videos up to 60s
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Media List with Drag Support */}
              <div>
                <DraggableMediaList
                  items={mediaItems}
                  selectedIndex={selectedMediaIndex}
                  checkedIds={checkedMediaIds}
                  onSelect={(index) => this.handleSelectMedia(index)}
                  onToggleCheck={(id) => {
                    this.setState((prev) => {
                      const newChecked = new Set(prev.checkedMediaIds);
                      if (newChecked.has(id)) {
                        newChecked.delete(id);
                      } else {
                        newChecked.add(id);
                      }
                      return { checkedMediaIds: newChecked };
                    });
                  }}
                  onEdit={(index) => this.handleEditMedia(index)}
                  onRemove={(index) => this.handleRemoveMedia(index)}
                  onReorder={this.handleReorderMedia}
                  onAdd={this.handleAddMedia}
                  variant="story"
                  maxItems={10}
                />
              </div>

              {/* Right Panel: Caption/Overlays */}
              <div className="h-full flex flex-col">
                <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm h-full overflow-y-auto">
                  <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <HiSparkles className="text-pink-500" />
                    Story Details
                  </h3>
                  {/* Caption Editor with Smart Features */}
                  <div className="mb-4">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                      Story Text / Caption
                    </label>
                    <SmartCaptionEditor
                      value={storyCaption}
                      onChange={this.handleCaptionChange}
                      platform={
                        effectiveActiveTab === "original" ||
                        effectiveActiveTab === "scheduled"
                          ? "instagram"
                          : effectiveActiveTab
                      }
                      placeholder="Write text to overlay on your story..."
                      minHeight="140px"
                    />
                  </div>

                  {/* Info Box */}
                  <div className="p-3 bg-pink-50 rounded-md border border-pink-100 mt-4">
                    <p className="text-xs text-pink-700">
                      <strong>Note:</strong> Stories automatically delete after
                      24 hours. Video maximum 60 seconds.
                    </p>
                  </div>

                  {/* Publishing Options */}
                  {this.getCurrentMedia()[selectedMediaIndex] && (
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mt-4">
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
                              this.handleStatusChange(status);
                            }}
                            className={cn(
                              "px-2 py-1.5 rounded-md text-[11px] font-semibold capitalize border transition-all",
                              this.state.selectedStoryStatus === status
                                ? "bg-white border-pink-200 text-pink-700 shadow-sm"
                                : "bg-transparent border-transparent text-slate-500 hover:bg-white/50",
                            )}
                          >
                            {status}
                          </button>
                        ))}
                      </div>

                      {this.state.selectedStoryStatus === "schedule" && (
                        <div className="animate-in slide-in-from-top-2 fade-in duration-200">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                            Schedule Time
                          </label>
                          <input
                            type="datetime-local"
                            value={
                              this.getCurrentMedia()[selectedMediaIndex]
                                .scheduledAt || ""
                            }
                            onChange={(e) =>
                              this.handleScheduleChange(e.target.value)
                            }
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-md text-xs focus:outline-none focus:border-pink-500 transition-colors"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Schedule Times - Only show when scheduled */}
                  {this.getCurrentMedia()[selectedMediaIndex] &&
                    this.state.selectedStoryStatus === "schedule" && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mt-4">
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
              </div>
            </div>
          )}
        </div>

        <input
          ref={this.fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={this.handleFileSelect}
        />

        {/* Media Editor Modal */}
        {editingMediaIndex !== null && mediaItems[editingMediaIndex] && (
          <MediaEditorModal
            isOpen={true}
            media={mediaItems[editingMediaIndex]}
            onClose={this.handleCloseEditModal}
            onSave={this.handleSaveEditedMedia}
          />
        )}

        {/* Media Library Picker Modal */}
        <MediaLibraryPickerModal
          isOpen={this.state.showLibraryPicker}
          onClose={() => this.setState({ showLibraryPicker: false })}
          onSelect={this.handleLibrarySelect}
          title="Select Media from Library"
        />
      </div>
    );
  }
}

export default React.memo(StoryComposer);
