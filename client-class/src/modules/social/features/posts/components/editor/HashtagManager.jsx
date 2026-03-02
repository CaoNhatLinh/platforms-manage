import React, { Component } from "react";
import {
  HiHashtag,
  HiPlus,
  HiTrash,
  HiCheck,
  HiOutlineBookmark,
  HiXMark,
  HiMagnifyingGlass,
  HiTag,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";
import hashtagService from "@/shared/services/hashtagService";
import { cn } from "@/shared/utils/uiUtils";
import { logError } from "@/shared/utils/logger";

/**
 * HashtagManager - Manage hashtag sets (Modal Version)
 *
 * Props:
 * - platform: string - Current platform (facebook, instagram, tiktok) to filter groups
 * - onSelect: function(tags: string) - Callback when selecting a set
 * - onClose: function - Callback when closing popup
 */
class HashtagManager extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hashtagSets: [],
      newSetName: "",
      newSetTags: "",
      searchTerm: "",
      showAddForm: false,
      loading: true,
      saving: false,
      // Pagination state
      currentPage: 1,
      pageSize: 12, // Show 12 sets per page (fits 2x6 grid)
      total: 0,
      totalPages: 0,
    };
  }

  componentDidMount() {
    this.fetchGroups();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.platform !== this.props.platform) {
      this.fetchGroups(1); // Reset to page 1 when platform changes
    }
  }

  fetchGroups = async (page = 1) => {
    try {
      this.setState({ loading: true });
      const { pageSize } = this.state;
      const result = await hashtagService.getGroups(
        this.props.platform,
        page,
        pageSize,
      );

      this.setState({
        hashtagSets: result.data || [],
        currentPage: page,
        total: result.meta?.total || 0,
        totalPages: result.meta?.totalPages || 0,
        loading: false,
      });
    } catch (error) {
      logError("Failed to load hashtags", error);
      toast.error("Failed to load hashtag sets");
      this.setState({ loading: false });
    }
  };

  handleAddSet = async () => {
    const { newSetName, newSetTags } = this.state;
    if (!newSetName.trim() || !newSetTags.trim()) {
      toast.error("Please enter name and hashtags");
      return;
    }

    // Convert string to tags array
    const tagsArray = newSetTags
      .split(/[\s,]+/)
      .filter((t) => t.trim())
      .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`));

    try {
      this.setState({ saving: true });
      await hashtagService.createGroup({
        name: newSetName.trim(),
        tags: tagsArray,
        platform: this.props.platform || null,
      });

      toast.success("Hashtag set saved!");
      this.setState({
        newSetName: "",
        newSetTags: "",
        showAddForm: false,
        saving: false,
      });
      this.fetchGroups(this.state.currentPage); // Refresh current page
    } catch (error) {
      logError("Failed to save", error);
      toast.error("Failed to save hashtag set");
      this.setState({ saving: false });
    }
  };

  handleDeleteSet = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this hashtag set?")) return;

    try {
      await hashtagService.deleteGroup(id);
      toast.success("Hashtag set deleted");
      this.fetchGroups(this.state.currentPage); // Refresh current page
    } catch (error) {
      logError("Failed to delete", error);
      toast.error("Failed to delete");
    }
  };

  handleSelectSet = (tags) => {
    // tags is array, convert to string for editor insert
    const tagsString = Array.isArray(tags) ? tags.join(" ") : tags;
    this.props.onSelect(tagsString);
    if (this.props.onClose) this.props.onClose();
  };

  getFilteredSets = () => {
    const { hashtagSets, searchTerm } = this.state;
    if (!searchTerm) return hashtagSets;
    const lowerTerm = searchTerm.toLowerCase();
    return hashtagSets.filter(
      (set) =>
        set.name.toLowerCase().includes(lowerTerm) ||
        (Array.isArray(set.tags) ? set.tags.join(" ") : set.tags)
          .toLowerCase()
          .includes(lowerTerm),
    );
  };

  handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= this.state.totalPages) {
      this.fetchGroups(newPage);
    }
  };

  handleSearchChange = (searchTerm) => {
    this.setState({ searchTerm });
    // If search changes, we might want to refetch with search on server
    // For now, client-side filtering is fine
  };

  render() {
    const {
      newSetName,
      newSetTags,
      showAddForm,
      loading,
      saving,
      searchTerm,
      currentPage,
      totalPages,
      total,
    } = this.state;
    const filteredSets = this.getFilteredSets();

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div
          className="bg-white rounded-xl shadow-2xl w-full max-w-3xl h-[600px] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 ring-1 ring-slate-900/5"
          onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
        >
          {/* Header */}
          <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                <HiHashtag size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Hashtag Manager
                </h3>
                {this.props.platform && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={cn(
                        "w-2 h-2 rounded-full",
                        this.props.platform === "facebook"
                          ? "bg-blue-600"
                          : this.props.platform === "instagram"
                            ? "bg-pink-600"
                            : "bg-slate-400",
                      )}
                    ></span>
                    <span className="text-xs text-slate-500 capitalize">
                      {this.props.platform}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={this.props.onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <HiXMark size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 flex overflow-hidden">
            {/* Sidebar / List View */}
            <div className="flex-1 flex flex-col bg-slate-50/50">
              {/* Toolbar */}
              {!showAddForm && (
                <div className="p-4 border-b border-slate-200/60 flex items-center gap-3 bg-white/50">
                  <div className="relative flex-1">
                    <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Search sets..."
                      value={searchTerm}
                      onChange={(e) => this.handleSearchChange(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <button
                    onClick={() => this.setState({ showAddForm: true })}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-sm whitespace-nowrap"
                  >
                    <HiPlus className="w-4 h-4" /> New Set
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                {loading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : showAddForm ? (
                  <div className="max-w-xl mx-auto mt-4 bg-white border border-blue-100 rounded-xl shadow-sm p-6 animate-in slide-in-from-right-4 duration-200">
                    <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                        <HiPlus size={16} />
                      </div>
                      Create New Hashtag Set
                    </h4>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                          Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Daily Motivation, Product Launch"
                          value={newSetName}
                          onChange={(e) =>
                            this.setState({ newSetName: e.target.value })
                          }
                          className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 transition-all font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                          Hashtags
                        </label>
                        <textarea
                          placeholder="#motivation #daily #inspiration"
                          value={newSetTags}
                          onChange={(e) =>
                            this.setState({ newSetTags: e.target.value })
                          }
                          className="w-full px-4 py-3 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500/20 min-h-[120px] resize-none transition-all text-slate-600"
                        />
                        <p className="text-[10px] text-slate-400 mt-1.5 text-right">
                          Separated by space or comma
                        </p>
                      </div>

                      <div className="pt-2 flex gap-3 justify-end">
                        <button
                          onClick={() => this.setState({ showAddForm: false })}
                          className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={this.handleAddSet}
                          disabled={saving}
                          className="px-6 py-2 text-sm font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
                        >
                          {saving && (
                            <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          )}
                          {saving ? "Saving..." : "Save Set"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : loading ? (
                  <div className="h-40 flex flex-col items-center justify-center">
                    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                    <p className="text-xs text-slate-400">
                      Loading your hashtag sets...
                    </p>
                  </div>
                ) : filteredSets.length === 0 ? (
                  <div className="h-60 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
                      <HiOutlineBookmark size={24} className="text-slate-300" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      No hashtag sets found
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                      {searchTerm
                        ? "Try a different search term."
                        : "Create your first set to quickly reuse common hashtags."}
                    </p>
                    {!searchTerm && (
                      <button
                        onClick={() => this.setState({ showAddForm: true })}
                        className="mt-4 px-4 py-2 bg-white border border-slate-200 text-blue-600 text-xs font-bold rounded-lg hover:bg-blue-50 transition-colors shadow-sm"
                      >
                        Create Set
                      </button>
                    )}
                  </div>
                ) : filteredSets.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-32 text-slate-500">
                    <HiHashtag className="w-8 h-8 mb-2 text-slate-300" />
                    <p className="text-sm">
                      {searchTerm
                        ? "No sets match your search"
                        : "No hashtag sets yet"}
                    </p>
                    {!searchTerm && (
                      <button
                        onClick={() => this.setState({ showAddForm: true })}
                        className="mt-2 text-xs text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Create your first set
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredSets.map((set) => {
                      const tags = Array.isArray(set.tags)
                        ? set.tags
                        : set.tags?.split(" ") || [];
                      return (
                        <div
                          key={set.id}
                          onClick={() => this.handleSelectSet(set.tags)}
                          className="group relative bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-4 cursor-pointer transition-all hover:shadow-md active:scale-[0.99] flex flex-col h-full"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-bold text-slate-800 text-sm group-hover:text-blue-600 transition-colors line-clamp-1">
                              {set.name}
                            </h4>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => this.handleDeleteSet(set.id, e)}
                                className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                                title="Delete"
                              >
                                <HiTrash size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="flex-1 flex flex-wrap gap-1 content-start mb-3">
                            {tags.slice(0, 6).map((tag, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-50 text-slate-600 border border-slate-100"
                              >
                                {tag}
                              </span>
                            ))}
                            {tags.length > 6 && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-50 text-slate-400 border border-slate-100">
                                +{tags.length - 6} more
                              </span>
                            )}
                          </div>

                          <div className="pt-3 mt-auto border-t border-slate-50 flex items-center text-[10px] text-slate-400 font-medium group-hover:text-blue-500 transition-colors">
                            <HiCheck className="w-3.5 h-3.5 mr-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                            Click to apply
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer with Pagination */}
          <div className="h-16 bg-slate-50 border-t border-slate-100 flex items-center justify-between px-6 shrink-0">
            <div className="flex items-center gap-2 text-[10px] text-slate-500">
              <HiTag className="text-slate-400" />
              <span>
                Pro Tip: Group hashtags by content pillars (e.g. Edu, Promo,
                Viral)
              </span>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500">
                {total > 0
                  ? `${(currentPage - 1) * this.state.pageSize + 1}-${Math.min(currentPage * this.state.pageSize, total)} of ${total}`
                  : "0 sets"}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => this.handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1 || loading}
                  className="p-1.5 text-slate-400 hover:text-slate-600 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors"
                  title="Previous page"
                >
                  <HiXMark className="w-3.5 h-3.5 rotate-90" />
                </button>

                <span className="text-xs text-slate-600 font-medium px-2">
                  {currentPage} / {totalPages || 1}
                </span>

                <button
                  onClick={() => this.handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages || loading}
                  className="p-1.5 text-slate-400 hover:text-slate-600 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors"
                  title="Next page"
                >
                  <HiXMark className="w-3.5 h-3.5 -rotate-90" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default HashtagManager;
