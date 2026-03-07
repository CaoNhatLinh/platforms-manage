import React, { Component } from "react";

import { format } from "date-fns";
import { DATE_FORMATS } from '../../../../constants/dateFormats';
import { HiClock, HiDocumentText, HiTrash, HiXMark } from "react-icons/hi2";

import { postsService } from "../../../../services/postsService";
import { logError } from "../../../../utils/logger";

class ComposerHeader extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showDrafts: false,
      drafts: [],
      isLoadingDrafts: false,
    };
  }
  toggleDrafts = async () => {
    const { showDrafts } = this.state;
    if (!showDrafts) {
      this.setState({ isLoadingDrafts: true, showDrafts: true });
      try {
        const { isReel, isStory } = this.props;
        const postType = isReel ? "reel" : isStory ? "story" : "post";

        const response = await postsService.getDrafts(postType);
        const drafts = Array.isArray(response)
          ? response
          : response?.data || [];
        this.setState({ drafts: Array.isArray(drafts) ? drafts : [] });
      } catch (error) {
        logError("Failed to load drafts", error);
      } finally {
        this.setState({ isLoadingDrafts: false });
      }
    } else {
      this.setState({ showDrafts: false });
    }
  };
  handleSelectDraft = (draft) => {
    const { isReel, onLoadDraft } = this.props;
    if (isReel && draft.postType === "reel") {
      onLoadDraft({ ...draft, _addToReelList: true });
    } else {
      onLoadDraft(draft);
    }

    this.setState({ showDrafts: false });
  };

  handleDeleteDraft = async (e, draftId) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this draft?")) {
      try {
        await postsService.deleteDraft(draftId);
        this.setState((prevState) => ({
          drafts: prevState.drafts.filter((d) => d.id !== draftId),
        }));
      } catch (error) {
        logError("Failed to delete draft", error);
        alert("Failed to delete draft");
      }
    }
  };

  handleDraftClick = (e) => {
    const draftId = e.currentTarget.dataset.draftId;
    const { drafts } = this.state;
    const draft = drafts.find((d) => d.id === draftId);
    if (draft) this.handleSelectDraft(draft);
  };

  render() {
    const { onClose, isReel, isEditMode, isStory } = this.props;
    const { showDrafts, drafts, isLoadingDrafts } = this.state;
    const getTitle = () => {
      if (isEditMode) return "Edit Post";
      if (isStory) return "Create Story";
      if (isReel) return "Create Reel";
      return "New Post";
    };
    const getBadge = () => {
      if (isEditMode) return { bg: "bg-slate-500", letter: "E" };
      if (isStory) return { bg: "bg-black", letter: "S" };
      if (isReel) return { bg: "bg-slate-900", letter: "R" };
      return { bg: "bg-slate-800", letter: "P" };
    };
    const badge = getBadge();
    return (
      <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-[60] relative">
        <div className="flex items-center gap-4">
          <div
            className={`w-10 h-10 ${badge.bg} rounded-lg flex items-center justify-center text-white text-lg font-bold shadow-md`}
          >
            {badge.letter}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 leading-tight">
              {getTitle()}
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">
                {isEditMode ? "Editing existing post" : "Create new content"}
              </span>
              {!isEditMode && (
                <div className="relative">
                  <button
                    onClick={this.toggleDrafts}
                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all ${
                      showDrafts
                        ? "bg-black text-white ring-2 ring-slate-200"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <HiDocumentText size={12} />
                    <span>Drafts</span>
                  </button>

                  {showDrafts && (
                    <div className="absolute top-8 left-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-slate-200 z-[70] max-h-[400px] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
                      <div className="p-3 border-b border-slate-100 bg-slate-50/50 sticky top-0 backdrop-blur-sm z-10">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Your Drafts
                          </h3>
                          <span className="text-[10px] text-slate-400">
                            Select to load
                          </span>
                        </div>
                      </div>
                      {isLoadingDrafts ? (
                        <div className="p-8 text-center text-slate-400">
                          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                          <span className="text-xs font-medium">
                            Loading drafts...
                          </span>
                        </div>
                      ) : drafts.length === 0 ? (
                        <div className="p-8 text-center text-slate-400">
                          <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                            <HiDocumentText
                              size={20}
                              className="text-slate-300"
                            />
                          </div>
                          <p className="text-sm font-medium text-slate-600">
                            No drafts found
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            Save a post as draft to see it here.
                          </p>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
                          {(Array.isArray(drafts) ? drafts : []).map(
                            (draft) => (
                              <div
                                key={draft.id}
                                className="w-full text-left p-4 hover:bg-slate-50 transition-all group relative border-l-2 border-transparent hover:border-blue-500 cursor-pointer flex justify-between items-start"
                                data-draft-id={draft.id}
                                onClick={this.handleDraftClick}
                              >
                                <div className="flex-1">
                                  <div className="flex justify-between items-start mb-1.5">
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        draft.platform === "instagram_business"
                                          ? "bg-pink-100 text-pink-700"
                                          : draft.platform === "facebook_page"
                                            ? "bg-blue-100 text-blue-700"
                                            : "bg-slate-100 text-slate-700"
                                      }`}
                                    >
                                      {(draft.platform || "General")
                                        .replace("_business", "")
                                        .replace("_page", "")
                                        .toUpperCase()}
                                    </span>
                                    <span className="text-[10px] text-slate-400 flex items-center gap-1 bg-white px-1.5 py-0.5 rounded-full border border-slate-100 shadow-sm">
                                      <HiClock size={10} />
                                      {draft.updatedAt
                                        ? format(
                                            new Date(draft.updatedAt),
                                            DATE_FORMATS.SHORT_DATETIME,
                                          )
                                        : "Unknown"}
                                    </span>
                                  </div>
                                  <p className="text-sm text-slate-700 line-clamp-2 font-medium mb-1.5 group-hover:text-blue-700 transition-colors">
                                    {draft.content || (
                                      <span className="italic text-slate-400">
                                        No text content...
                                      </span>
                                    )}
                                  </p>
                                  {draft.mediaUrls &&
                                    draft.mediaUrls.length > 0 && (
                                      <div className="flex items-center gap-1 text-xs text-slate-500">
                                        <div className="w-4 h-4 rounded bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-600">
                                          {draft.mediaUrls.length}
                                        </div>
                                        <span>media item(s)</span>
                                      </div>
                                    )}
                                </div>

                                <button
                                  onClick={(e) =>
                                    this.handleDeleteDraft(e, draft.id)
                                  }
                                  className="ml-2 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                                  title="Delete Draft"
                                >
                                  <HiTrash size={16} />
                                </button>
                              </div>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-all"
            title="Close Composer"
          >
            <HiXMark size={24} />
          </button>
        </div>
      </div>
    );
  }
}
export default ComposerHeader;
