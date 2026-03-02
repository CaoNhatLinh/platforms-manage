import React from "react";
import {
  HiPlus,
  HiTrash,
  HiVideoCamera,
  HiLink,
  HiChevronDown,
  HiCalendar,
  HiDocumentText,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";
import { formatForDatetimeInput } from "@/shared/utils/dateUtils";
import UrlInputModal from "../modals/UrlInputModal";
import { HiUpload } from "react-icons/hi";
import { cn } from "@/shared/utils/uiUtils";
import { getVideoMetadata, getUrlFileSize } from "@/shared/utils/mediaUtils";
import PlatformTabs from "../composer/PlatformTabs";
import MediaEditorModal from "../media/MediaEditorModal";
import { ReelActionHandler } from "../../handlers/ReelActionHandler";
import { logInfo } from "@/shared/utils/logger";
import MultiScheduleSection from "../scheduling/MultiScheduleSection";

const REEL_TABS = [
  { id: "original", label: "Original Draft" },
  { id: "facebook", label: "Facebook" },
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
];

const normalizeFilenameToTitle = (filename) => {
  if (!filename) return "";
  const nameWithoutExt = filename.replace(/\.[^/.]+$/, "");
  return nameWithoutExt.replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();
};

const extractTitleFromUrl = (url) => {
  if (!url) return "";
  try {
    const pathname = new URL(url).pathname;
    const filename = pathname.split("/").pop() || "";
    return normalizeFilenameToTitle(filename) || "New Video";
  } catch {
    const parts = url.split("/");
    const lastPart = parts[parts.length - 1] || "";
    return normalizeFilenameToTitle(lastPart) || "New Video";
  }
};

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
      groupFirstPostTime: this.getDefaultScheduleTime(),
      showProEditor: false,
      selectedReelIds: new Set(),
      showAddVideoMenu: false,
      // Multi-schedule state
      schedules: [],
      aiSuggestions: [],
      daysRange: 1,
      spreadTimings: false,
    };
  }

  componentDidMount() {
    // Generate initial AI suggestions
    this.generateAiSuggestions(this.state.daysRange);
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

  getDefaultScheduleTime = () => {
    const now = new Date();
    now.setHours(now.getHours() + 1);

    const minutes = now.getMinutes();
    if (minutes < 30) {
      now.setMinutes(30, 0, 0);
    } else {
      now.setMinutes(0, 0, 0);
      now.setHours(now.getHours() + 1);
    }

    return formatForDatetimeInput(now);
  };

  getIdSuffix = (baseId, platform) => {
    if (platform === "facebook") return baseId + "_fb";
    if (platform === "instagram") return baseId + "_ig";
    return baseId;
  };
  getBaseId = (platformId) => {
    return String(platformId).replace(/_fb$|_ig$/, "");
  };
  isSameId = (id1, id2) => {
    return String(id1) === String(id2);
  };
  updateReelInTab = (reels, reelId, updateFn) => {
    return reels.map((r) => (this.isSameId(r.id, reelId) ? updateFn(r) : r));
  };
  updateReelWithSync = (reelId, updateFn, callback) => {
    const { activeTab } = this.props;

    this.setState((prev) => {
      const newReelsByTab = { ...prev.reelsByTab };
      const baseId = this.getBaseId(reelId);

      if (activeTab === "original") {
        newReelsByTab.original = this.updateReelInTab(
          newReelsByTab.original,
          baseId,
          updateFn,
        );
        newReelsByTab.facebook = this.updateReelInTab(
          newReelsByTab.facebook,
          baseId + "_fb",
          updateFn,
        );
        newReelsByTab.instagram = this.updateReelInTab(
          newReelsByTab.instagram,
          baseId + "_ig",
          updateFn,
        );
        newReelsByTab.tiktok = this.updateReelInTab(
          newReelsByTab.tiktok,
          baseId + "_tt",
          updateFn,
        );
      } else {
        newReelsByTab[activeTab] = this.updateReelInTab(
          newReelsByTab[activeTab] || [],
          reelId,
          updateFn,
        );
      }

      return { reelsByTab: newReelsByTab };
    }, callback);
  };

  getMinScheduleTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 15);
    return formatForDatetimeInput(now);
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
          tiktokOptions: {
            privacyLevel: "PUBLIC_TO_EVERYONE",
            disableComment: false,
            disableDuet: false,
            disableStitch: false,
          },
        }));

        this.setState((prev) => ({
          reelsByTab: {
            original: [...prev.reelsByTab.original, ...newReels],
            facebook: [
              ...prev.reelsByTab.facebook,
              ...newReels.map((r) => ({ ...r, id: r.id + "_fb" })),
            ],
            instagram: [
              ...prev.reelsByTab.instagram,
              ...newReels.map((r) => ({ ...r, id: r.id + "_ig" })),
            ],
            tiktok: [
              ...prev.reelsByTab.tiktok,
              ...newReels.map((r) => ({ ...r, id: r.id + "_tt" })),
            ],
          },
          selectedVideoId: prev.selectedVideoId || newReels[0]?.id,
        }));
      }
    }
  }

  handleAddVideos = () => {
    if (this.props.isPublished) return;
    this.fileInputRef.current?.click();
  };

  // Ch? t?o local preview - kh�ng upload l�n cloud (gi?ng StoryEditor)
  handleFileSelect = async (e) => {
    if (this.props.isPublished) return;
    const files = Array.from(e.target.files || []);
    const videoFiles = files.filter((f) => f.type.startsWith("video/"));

    if (videoFiles.length === 0) return;

    // T?o local preview v?i File object - upload s? du?c x? l� b?i server khi publish
    const localReels = await Promise.all(
      videoFiles.map(async (file) => {
        let duration = 0;
        try {
          const metadata = await getVideoMetadata(file);
          duration = metadata.duration || 0;
        } catch (err) {
          logInfo("Failed to get video metadata", err);
        }

        return {
          id: Date.now() + Math.random(),
          file, // Gi? File object d? upload sau khi publish
          url: URL.createObjectURL(file), // Local preview URL
          thumbnailUrl: "",
          title: normalizeFilenameToTitle(file.name),
          description: "",
          duration,
          bytes: file.size,
          progress: 100, // S?n s�ng publish
          scheduleOption: "now",
          isLocal: true, // ��nh d?u chua upload l�n cloud
          tiktokOptions: {
            privacyLevel: "PUBLIC_TO_EVERYONE",
            disableComment: false,
            disableDuet: false,
            disableStitch: false,
          },
        };
      }),
    );

    this.setState(
      (prev) => ({
        reelsByTab: {
          original: [...prev.reelsByTab.original, ...localReels],
          facebook: [
            ...prev.reelsByTab.facebook,
            ...localReels.map((r) => ({ ...r, id: r.id + "_fb" })),
          ],
          instagram: [
            ...prev.reelsByTab.instagram,
            ...localReels.map((r) => ({ ...r, id: r.id + "_ig" })),
          ],
          tiktok: [
            ...prev.reelsByTab.tiktok,
            ...localReels.map((r) => ({ ...r, id: r.id + "_tt" })),
          ],
        },
        selectedVideoId: prev.selectedVideoId || localReels[0]?.id,
      }),
      () => this.syncMediaToProps(),
    );

    e.target.value = "";
  };

  syncMediaToProps = () => {
    const { setMedia, activeTab } = this.props;
    const { reelsByTab } = this.state;
    const reels = reelsByTab[activeTab] || reelsByTab.original || [];
    const mediaList = reels.map((reel) => ({
      file: reel.file,
      url: reel.url,
      thumbnailUrl: reel.thumbnailUrl,
      type: "video",
      resource_type: "video",
      title: reel.title,
      description: reel.description,
    }));
    setMedia?.(mediaList);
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
      const newReelsByTab = { ...prev.reelsByTab };
      const newSelectedReelIds = new Set(prev.selectedReelIds);
      newSelectedReelIds.delete(reelId);

      if (activeTab === "original") {
        const baseId = this.getBaseId(reelId);
        newReelsByTab.original = newReelsByTab.original.filter(
          (r) => r.id !== baseId && r.id !== reelId,
        );
        newReelsByTab.facebook = newReelsByTab.facebook.filter(
          (r) => r.id !== baseId + "_fb",
        );
        newReelsByTab.instagram = newReelsByTab.instagram.filter(
          (r) => r.id !== baseId + "_ig",
        );
        newReelsByTab.tiktok = newReelsByTab.tiktok.filter(
          (r) => r.id !== baseId + "_tt",
        );
      } else {
        newReelsByTab[activeTab] = (newReelsByTab[activeTab] || []).filter(
          (r) => r.id !== reelId,
        );
      }

      return { reelsByTab: newReelsByTab, selectedReelIds: newSelectedReelIds };
    }, this.syncMediaToProps);
  };

  handleScheduleOptionChange = (reelId, scheduleOption) => {
    this.updateReelWithSync(
      reelId,
      (r) => {
        const scheduledTime =
          scheduleOption === "schedule"
            ? r.scheduledTime || this.getDefaultScheduleTime()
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

  handleTikTokOptionChange = (reelId, optionKey, value) => {
    this.updateReelWithSync(
      reelId,
      (r) => ({
        ...r,
        tiktokOptions: {
          ...r.tiktokOptions,
          [optionKey]: value,
        },
      }),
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
    const reels = reelsByTab[tabKey] || [];
    const selectionAvailable = selectedReelIds.size > 0;

    if (reels.length === 0) return;

    const updateItem = (item, idx) => {
      if (groupScheduleType === "draft") {
        return { ...item, scheduleOption: "draft", scheduledTime: null };
      }

      if (groupFirstPostTime) {
        const firstTime = new Date(groupFirstPostTime);
        let interval = 24 * 60 * 60 * 1000; // onePerDay default

        if (groupScheduleType === "twoPerDay") {
          interval = 12 * 60 * 60 * 1000;
        } else if (groupScheduleType === "onePerWeek") {
          interval = 7 * 24 * 60 * 60 * 1000;
        }

        const scheduledDate = new Date(firstTime.getTime() + interval * idx);
        return {
          ...item,
          scheduleOption: "schedule",
          scheduledTime: formatForDatetimeInput(scheduledDate),
        };
      }
      return item;
    };

    // Helper to apply update
    const batchUpdate = (list) => {
      let selectedCount = 0;
      return list.map((reel) => {
        if (selectionAvailable && !selectedReelIds.has(reel.id)) return reel;

        const updatedReel = updateItem(reel, selectedCount);
        selectedCount++;
        return updatedReel;
      });
    };

    this.setState((prev) => {
      const newReelsByTab = { ...prev.reelsByTab };

      if (activeTab === "original") {
        // Update Original List
        newReelsByTab.original = batchUpdate(newReelsByTab.original);

        // Sync to FB/IG/TikTok (Cascade)
        // Note: We use the NEWLY updated original list as source of truth for sync
        newReelsByTab.facebook = newReelsByTab.facebook.map((r, idx) => {
          const updatedOriginal = newReelsByTab.original[idx];
          // Verify if the original was updated? Or just blind sync?
          // Blind sync is safer
          return {
            ...r,
            scheduleOption: updatedOriginal.scheduleOption,
            scheduledTime: updatedOriginal.scheduledTime,
          };
        });
        newReelsByTab.instagram = newReelsByTab.instagram.map((r, idx) => {
          const updatedOriginal = newReelsByTab.original[idx];
          return {
            ...r,
            scheduleOption: updatedOriginal.scheduleOption,
            scheduledTime: updatedOriginal.scheduledTime,
          };
        });
        newReelsByTab.tiktok = newReelsByTab.tiktok.map((r, idx) => {
          const updatedOriginal = newReelsByTab.original[idx];
          return {
            ...r,
            scheduleOption: updatedOriginal.scheduleOption,
            scheduledTime: updatedOriginal.scheduledTime,
          };
        });
      } else {
        newReelsByTab[tabKey] = batchUpdate(newReelsByTab[tabKey]);
      }

      return {
        reelsByTab: newReelsByTab,
        showGroupScheduling: false,
        selectedReelIds: new Set(),
      };
    }, this.syncMediaToProps);

    toast.success(
      `Schedule applied to ${selectionAvailable ? "selected" : "all"} reels!`,
    );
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
      draft.thumbnailUrl || this.getVideoThumbnail(videoUrl) || "";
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
        reelsByTab: {
          original:
            activeTab === "original"
              ? [...prev.reelsByTab.original, newReel]
              : prev.reelsByTab.original,
          facebook:
            activeTab === "facebook"
              ? [
                  ...prev.reelsByTab.facebook,
                  { ...newReel, id: newReel.id + "_fb" },
                ]
              : prev.reelsByTab.facebook,
          instagram:
            activeTab === "instagram"
              ? [
                  ...prev.reelsByTab.instagram,
                  { ...newReel, id: newReel.id + "_ig" },
                ]
              : prev.reelsByTab.instagram,
          tiktok:
            activeTab === "tiktok"
              ? [
                  ...prev.reelsByTab.tiktok,
                  { ...newReel, id: newReel.id + "_tt" },
                ]
              : prev.reelsByTab.tiktok,
        },
        selectedVideoId: newReel.id,
      }),
      this.syncMediaToProps,
    );
  };

  handleGenerateThumbnail = (video, reelId) => {
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);

    const thumbnailUrl = canvas.toDataURL("image/jpeg");
    const { activeTab } = this.props;
    const tabKey = activeTab === "original" ? "original" : activeTab;
    this.setState((prev) => ({
      reelsByTab: {
        ...prev.reelsByTab,
        [tabKey]: (prev.reelsByTab[tabKey] || []).map((r) =>
          r.id === reelId ? { ...r, thumbnailUrl } : r,
        ),
      },
    }));
  };

  getVideoThumbnail = (videoUrl) => {
    if (!videoUrl) return null;
    if (videoUrl.includes(".jpg") || videoUrl.includes(".png")) return videoUrl;
    if (videoUrl.includes("cloudinary.com") && videoUrl.includes("/video/")) {
      return videoUrl
        .replace("/video/upload/", "/video/upload/so_auto,w_120,h_120,c_fill/")
        .replace(/\.(mp4|mov|webm|avi|mkv)$/i, ".jpg");
    }
    return null;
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

    // G?i to�n b? reelsByTab d? ReelActionHandler c� th? b�c t�ch c?u h�nh ri�ng cho t?ng platform
    await ReelActionHandler.handleBulkPublish({
      reelsByTab: processedReelsByTab,
      selectedAccountIds,
      socialAccounts: accounts,
      onPostCreated,
      onClose,
      // Fallback cho legacy (l?y data t? original)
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

  shouldComponentUpdate(nextProps, nextState) {
    // Only re-render if relevant props changed
    if (this.props.media !== nextProps.media) return true;
    if (this.props.activeTab !== nextProps.activeTab) return true;
    if (this.props.onTabChange !== nextProps.onTabChange) return true;
    if (this.props.isEditMode !== nextProps.isEditMode) return true;
    if (this.props.lockedPlatform !== nextProps.lockedPlatform) return true;
    if (this.props.isPublished !== nextProps.isPublished) return true;

    // Check if state changed
    if (this.state.selectedVideoId !== nextState.selectedVideoId) return true;
    if (this.state.showUrlInput !== nextState.showUrlInput) return true;
    if (this.state.showProEditor !== nextState.showProEditor) return true;
    if (this.state.selectedReelIds !== nextState.selectedReelIds) return true;
    if (this.state.showAddVideoMenu !== nextState.showAddVideoMenu) return true;

    // Check if reels changed (simple check)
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
          onClose={() => this.setState({ showProEditor: false })}
          onSave={this.handleSaveMediaEdit}
        />
      );
    }

    const tabKey = activeTab === "original" ? "original" : activeTab;
    const reels = reelsByTab[tabKey] || [];
    const isTabLocked = isEditMode && lockedPlatform;

    return (
      <div className="flex-1 flex flex-col bg-background h-full overflow-hidden text-text-main relative">
        {/* Compact Toolbar */}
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
                onClick={() =>
                  !this.props.isPublished &&
                  this.setState({
                    showGroupScheduling: !this.state.showGroupScheduling,
                  })
                }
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
                      onClick={() => {
                        this.handleAddVideos();
                        this.handleCloseAddVideoMenu();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-main hover:bg-secondary/10 hover:text-primary transition-colors text-left"
                    >
                      <HiUpload size={16} />
                      Import File
                    </button>
                    <button
                      onClick={() => {
                        this.setState({
                          showUrlInput: true,
                          urlInputValue: "",
                        });
                        this.handleCloseAddVideoMenu();
                      }}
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
          <div className="absolute top-14 right-6 w-72 bg-white border border-slate-200 rounded-lg shadow-2xl z-50 p-4">
            <div className="space-y-2 mb-3">
              {["draft", "onePerDay", "twoPerDay", "onePerWeek"].map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-2 text-sm cursor-pointer text-slate-700 hover:text-blue-600"
                >
                  <input
                    type="radio"
                    name="groupSchedule"
                    value={opt}
                    checked={this.state.groupScheduleType === opt}
                    onChange={(e) =>
                      this.setState({ groupScheduleType: e.target.value })
                    }
                    className="rounded-full bg-slate-100 border-slate-300"
                  />
                  {opt === "draft" && "Save as draft"}
                  {opt === "onePerDay" && "One post per day"}
                  {opt === "twoPerDay" && "Two posts per day"}
                  {opt === "onePerWeek" && "One post per week"}
                </label>
              ))}
            </div>
            {this.state.groupScheduleType !== "draft" && (
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <p className="text-xs text-slate-500">
                  Select time for first post
                </p>
                <input
                  type="datetime-local"
                  value={this.state.groupFirstPostTime || ""}
                  min={this.getMinScheduleTime()}
                  onChange={(e) =>
                    this.setState({ groupFirstPostTime: e.target.value })
                  }
                  className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}
            <button
              onClick={this.handleApplyGroupSchedule}
              className="w-full mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
            >
              Apply to All
            </button>
          </div>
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
                  {reels.map((reel) => (
                    <div
                      key={reel.id}
                      onClick={() => this.handleSelectVideo(reel.id)}
                      className={`aspect-[9/16] relative group rounded-2xl overflow-hidden cursor-pointer border-2 transition-all duration-500 bg-zinc-900 ${
                        selectedVideoId === reel.id
                          ? "border-blue-500 shadow-xl shadow-blue-100 scale-[1.02] z-10"
                          : "border-transparent ring-1 ring-slate-200/50 grayscale-[0.3] hover:grayscale-0 hover:ring-slate-300"
                      }`}
                    >
                      <div className="absolute inset-0">
                        {reel.thumbnailUrl ||
                        this.getVideoThumbnail(reel.url) ? (
                          <img
                            src={
                              reel.thumbnailUrl ||
                              this.getVideoThumbnail(reel.url)
                            }
                            alt={reel.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <video
                            src={reel.url}
                            className="w-full h-full object-cover"
                            muted
                            loop={true}
                            playsInline
                            onMouseOver={(e) => e.target.play().catch(() => {})}
                            onMouseOut={(e) => {
                              e.target.pause();
                              e.target.currentTime = 0;
                            }}
                          />
                        )}
                      </div>

                      {/* Subtle Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-80 group-hover:opacity-60 transition-opacity duration-500 pointer-events-none" />

                      {/* Selection Checkbox */}
                      <div className="absolute top-3 right-3 z-20">
                        {reel.progress < 100 ? (
                          <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                        ) : (
                          <div
                            className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${selectedReelIds.has(reel.id) ? "bg-blue-600 text-white" : "bg-black/20 border border-white/40 hover:bg-black/40"}`}
                            onClick={(e) =>
                              this.handleToggleReelSelection(reel.id, e)
                            }
                          >
                            {selectedReelIds.has(reel.id) && (
                              <svg
                                className="w-2.5 h-2.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={5}
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Minimal Action Buttons */}
                      <div className="absolute top-3 left-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 -translate-x-2 group-hover:translate-x-0 z-20">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            this.setState({
                              showProEditor: true,
                              selectedVideoId: reel.id,
                            });
                          }}
                          className="w-7 h-7 flex items-center justify-center bg-white text-slate-900 rounded-md hover:bg-blue-600 hover:text-white transition-colors"
                        >
                          <HiPlus size={14} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            this.handleDeleteReel(reel.id);
                          }}
                          className="w-7 h-7 flex items-center justify-center bg-white text-slate-900 rounded-md hover:bg-red-600 hover:text-white transition-colors"
                        >
                          <HiTrash size={14} />
                        </button>
                      </div>

                      {/* Info Bottom Bar */}
                      <div className="absolute bottom-0 left-0 right-0 p-3 z-10">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-xs font-semibold bg-blue-500 text-white px-1.5 py-0.5 rounded uppercase tracking-wide">
                            Reel
                          </span>
                          {reel.scheduledTime && (
                            <span className="text-xs font-semibold bg-amber-500 text-white px-1.5 py-0.5 rounded uppercase tracking-wide">
                              Scheduled
                            </span>
                          )}
                        </div>
                        <p className="font-bold text-xs text-white truncate drop-shadow-md mb-1">
                          {reel.title}
                        </p>
                        <div className="flex items-center justify-between text-xs font-bold text-white/50">
                          <span>
                            {((reel.bytes || 0) / (1024 * 1024)).toFixed(1)} MB
                          </span>
                          {reel.duration && (
                            <span>{Math.floor(reel.duration)}s</span>
                          )}
                        </div>
                      </div>

                      {/* Overlay for not selected items when one is active */}
                      {selectedVideoId && selectedVideoId !== reel.id && (
                        <div className="absolute inset-0 bg-slate-900/5 pointer-events-none group-hover:bg-transparent transition-colors duration-300 transition-opacity" />
                      )}
                    </div>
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

          {/* Compact Right Editor Sidebar */}
          <div className="w-72 xl:w-80 bg-surface border-l border-border flex flex-col z-30">
            {selectedReel ? (
              <div className="flex-1 flex flex-col h-full overflow-hidden">
                <div className="p-5 pb-4 border-b border-border">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center shadow-lg shadow-slate-100">
                        <HiVideoCamera className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-800 tracking-tight">
                          Reel Settings
                        </h3>
                        <p className="text-xs font-medium text-slate-400">
                          Metadata Editor
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => this.handleDeleteReel(selectedReel.id)}
                      className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-600"
                    >
                      <HiTrash size={18} />
                    </button>
                  </div>

                  {/* Mini Stats Row */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    <div className="px-2 py-1 bg-slate-50 border border-slate-200/60 rounded-md text-xs font-semibold text-slate-500">
                      {selectedReel.duration
                        ? `${Math.floor(selectedReel.duration)}s`
                        : "--"}{" "}
                      Duration
                    </div>
                    <div className="px-2 py-1 bg-slate-50 border border-slate-200/60 rounded-md text-xs font-semibold text-slate-500">
                      {((selectedReel.bytes || 0) / (1024 * 1024)).toFixed(1)}{" "}
                      MB
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6 pb-20">
                  <section className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400">
                      Video Title
                    </label>
                    <input
                      type="text"
                      value={selectedReel.title}
                      onChange={(e) =>
                        this.handleTitleChange(selectedReel.id, e.target.value)
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm font-bold text-slate-900 placeholder-slate-300 focus:bg-white focus:border-blue-500 transition-all outline-none"
                      placeholder="A catchy title..."
                    />
                  </section>

                  <section className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-400">
                        Caption
                      </label>
                      <span className="text-xs font-medium text-slate-300">
                        {selectedReel.description?.length || 0} / 2200
                      </span>
                    </div>
                    <textarea
                      value={selectedReel.description}
                      onChange={(e) =>
                        this.handleDescriptionChange(
                          selectedReel.id,
                          e.target.value,
                        )
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm font-medium text-slate-900 placeholder-slate-300 focus:bg-white focus:border-blue-500 transition-all outline-none resize-none min-h-36"
                      placeholder="Write a caption..."
                    />
                  </section>

                  <div className="h-px bg-slate-50"></div>

                  <section className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400">
                      Schedule
                    </label>
                    <div className="flex rounded-md bg-slate-100 p-1 gap-1">
                      {["now", "schedule", "draft"].map((opt) => (
                        <button
                          key={opt}
                          onClick={() =>
                            this.handleScheduleOptionChange(
                              selectedReel.id,
                              opt,
                            )
                          }
                          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${selectedReel.scheduleOption === opt ? "bg-white shadow-sm text-blue-600" : "text-slate-500"}`}
                        >
                          {opt.replace("_", " ")}
                        </button>
                      ))}
                    </div>

                    {selectedReel.scheduleOption === "schedule" && (
                      <input
                        type="datetime-local"
                        value={selectedReel.scheduledTime || ""}
                        min={this.getMinScheduleTime()}
                        onChange={(e) =>
                          this.handleScheduledTimeChange(
                            selectedReel.id,
                            e.target.value,
                          )
                        }
                        className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 outline-none shadow-sm mt-2"
                      />
                    )}
                  </section>

                  {selectedReel.scheduleOption === "schedule" && (
                    <section className="space-y-4">
                      <label className="text-xs font-semibold text-slate-400">
                        Schedule Times
                      </label>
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
                    </section>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/30">
                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mb-4 shadow-sm border border-slate-100">
                  <HiVideoCamera className="w-5 h-5 text-slate-200" />
                </div>
                <p className="text-xs font-medium text-slate-400 leading-loose">
                  Select a reel
                  <br />
                  to edit details
                </p>
              </div>
            )}
          </div>
        </div>

        <UrlInputModal
          isOpen={showUrlInput}
          onClose={() => this.setState({ showUrlInput: false })}
          urlValue={urlInputValue}
          setUrlValue={(val) => this.setState({ urlInputValue: val })}
          mediaType="video"
          setMediaType={() => {}}
          videoOnly={true}
          onAdd={async () => {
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
              tiktokOptions: {
                privacyLevel: "PUBLIC_TO_EVERYONE",
                disableComment: false,
                disableDuet: false,
                disableStitch: false,
              },
            };
            this.setState(
              (prev) => ({
                reelsByTab: {
                  original: [...prev.reelsByTab.original, newReel],
                  facebook: [
                    ...prev.reelsByTab.facebook,
                    { ...newReel, id: newReel.id + "_fb" },
                  ],
                  instagram: [
                    ...prev.reelsByTab.instagram,
                    { ...newReel, id: newReel.id + "_ig" },
                  ],
                  tiktok: [
                    ...prev.reelsByTab.tiktok,
                    { ...newReel, id: newReel.id + "_tt" },
                  ],
                },
                showUrlInput: false,
                urlInputValue: "",
                selectedVideoId: prev.selectedVideoId || newReel.id,
              }),
              () => this.syncMediaToProps(),
            );
          }}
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
