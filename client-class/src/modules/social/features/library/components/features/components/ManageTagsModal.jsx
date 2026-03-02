import React, { Component } from "react";
import { HiXMark, HiTrash, HiPlus, HiPencil, HiCheck } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";

class ManageTagsModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      newTagName: "",
      newTagColor: "#94a3b8",
      editingTagId: null,
      editName: "",
      editColor: "",
      showColorPicker: false,
      colorPickerTarget: null, // 'new' or tagId
    };
  }

  handleAdd = () => {
    const { newTagName, newTagColor } = this.state;
    if (!newTagName.trim()) return;

    this.props.onCreateTag({
      name: newTagName.trim(),
      color: newTagColor,
    });

    this.setState({ newTagName: "", newTagColor: "#94a3b8" });
  };

  handleStartEdit = (tag) => {
    this.setState({
      editingTagId: tag.id,
      editName: tag.name,
      editColor: tag.color,
    });
  };

  handleSaveEdit = () => {
    const { editingTagId, editName, editColor } = this.state;
    if (!editName.trim()) return;

    this.props.onUpdateTag(editingTagId, {
      name: editName.trim(),
      color: editColor,
    });

    this.setState({ editingTagId: null, editName: "", editColor: "" });
  };

  renderColorPicker = (currentColor, onSelect) => {
    const predefinedColors = [
      "#ef4444",
      "#f97316",
      "#f59e0b",
      "#84cc16",
      "#22c55e",
      "#06b6d4",
      "#3b82f6",
      "#6366f1",
      "#a855f7",
      "#d946ef",
      "#f43f5e",
      "#64748b",
      "#94a3b8",
      "#0f172a",
    ];

    return (
      <div className="absolute z-50 mt-2 p-4 bg-white border border-slate-200 shadow-lg animate-in fade-in zoom-in-95 duration-300 w-[220px]">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1 h-3 bg-slate-900" />
          <span className="text-xs font-medium text-slate-500">
            Select Color
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2.5">
          {predefinedColors.map((color) => (
            <button
              key={color}
              className={cn(
                "w-7 h-7 border border-slate-100 transition-all duration-300 hover:scale-110 shadow-sm",
                currentColor === color
                  ? "ring-2 ring-offset-2 ring-slate-900 border-transparent"
                  : "hover:border-slate-300",
              )}
              style={{ backgroundColor: color }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(color);
              }}
            />
          ))}
        </div>
        {/* Fallback Custom Input */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-3 px-1">
            <div
              className="w-4 h-4 shadow-sm border border-slate-100"
              style={{ backgroundColor: currentColor }}
            />
            <span className="text-xs text-slate-400 font-mono font-bold">
              {currentColor.toUpperCase()}
            </span>
          </div>
        </div>
      </div>
    );
  };

  render() {
    const { tags, onClose, onDeleteTag } = this.props;
    const {
      newTagName,
      newTagColor,
      editingTagId,
      editName,
      editColor,
      showColorPicker,
      colorPickerTarget,
    } = this.state;

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-500">
        <div
          className="bg-white border border-slate-200 shadow-lg w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-500"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="h-20 px-8 border-b border-slate-100 flex items-center justify-between bg-white">
            <div className="flex flex-col">
              <h3 className="text-lg font-semibold text-slate-900 leading-none mb-1">
                Manage Tags
              </h3>
              <p className="text-xs font-medium text-slate-400">
                Create and organize your tags
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100"
            >
              <HiXMark size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="p-8 max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 bg-slate-50/30">
            <div className="space-y-3">
              {tags.length === 0 ? (
                <div className="text-center py-16 px-4 bg-white border border-dashed border-slate-200 space-y-3">
                  <div className="text-slate-200 flex justify-center">
                    <HiPlus size={32} />
                  </div>
                  <p className="text-xs font-medium text-slate-400">
                    No tags yet.
                  </p>
                </div>
              ) : (
                tags.map((tag) => (
                  <div
                    key={tag.id}
                    className="group flex items-center gap-4 p-4 bg-white border border-slate-200 hover:border-slate-900 hover:shadow-sm transition-all duration-300"
                  >
                    {editingTagId === tag.id ? (
                      <div className="flex-1 flex items-center gap-4">
                        <div className="relative">
                          <div
                            className="w-8 h-8 cursor-pointer border border-slate-200 shadow-sm transition-transform hover:scale-105"
                            style={{ backgroundColor: editColor }}
                            onClick={() =>
                              this.setState({
                                showColorPicker: true,
                                colorPickerTarget: tag.id,
                              })
                            }
                          />
                          {showColorPicker && colorPickerTarget === tag.id && (
                            <>
                              <div
                                className="fixed inset-0 z-40"
                                onClick={() =>
                                  this.setState({
                                    showColorPicker: false,
                                    colorPickerTarget: null,
                                  })
                                }
                              />
                              {this.renderColorPicker(editColor, (color) =>
                                this.setState({
                                  editColor: color,
                                  showColorPicker: false,
                                  colorPickerTarget: null,
                                }),
                              )}
                            </>
                          )}
                        </div>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) =>
                            this.setState({ editName: e.target.value })
                          }
                          className="flex-1 px-3 py-1.5 text-xs font-bold border-b-2 border-slate-900 outline-none bg-transparent"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={this.handleSaveEdit}
                            className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center hover:bg-black transition-all active:scale-95 shadow-lg shadow-slate-900/10"
                          >
                            <HiCheck size={16} />
                          </button>
                          <button
                            onClick={() =>
                              this.setState({ editingTagId: null })
                            }
                            className="w-8 h-8 bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-slate-200 hover:text-slate-900 transition-all active:scale-95"
                          >
                            <HiXMark size={16} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div
                          className="w-1.5 h-6"
                          style={{ backgroundColor: tag.color }}
                        />
                        <span className="flex-1 text-xs font-medium text-slate-900">
                          {tag.name}
                        </span>
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                          <button
                            onClick={() => this.handleStartEdit(tag)}
                            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100"
                          >
                            <HiPencil size={14} />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm("Delete this tag?"))
                                onDeleteTag(tag.id);
                            }}
                            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all border border-transparent hover:border-rose-100"
                          >
                            <HiTrash size={14} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Footer - Create New */}
          <div className="p-8 bg-white border-t border-slate-100">
            <div className="flex items-center gap-3 mb-4 px-1">
              <span className="w-1 h-3 bg-slate-900" />
              <h4 className="text-xs font-semibold text-slate-400">
                Create New Tag
              </h4>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <div
                  className="w-11 h-11 cursor-pointer border border-slate-200 shadow-sm transition-all duration-300 hover:scale-105 hover:border-slate-900 focus:ring-2 ring-slate-900 ring-offset-2"
                  style={{ backgroundColor: newTagColor }}
                  onClick={() =>
                    this.setState({
                      showColorPicker: true,
                      colorPickerTarget: "new",
                    })
                  }
                />
                {showColorPicker && colorPickerTarget === "new" && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() =>
                        this.setState({
                          showColorPicker: false,
                          colorPickerTarget: null,
                        })
                      }
                    />
                    <div className="absolute bottom-full left-0 mb-4 z-50">
                      {this.renderColorPicker(newTagColor, (color) =>
                        this.setState({
                          newTagColor: color,
                          showColorPicker: false,
                          colorPickerTarget: null,
                        }),
                      )}
                    </div>
                  </>
                )}
              </div>
              <div className="flex-1 relative group">
                <input
                  type="text"
                  placeholder="Enter tag name..."
                  value={newTagName}
                  onChange={(e) =>
                    this.setState({ newTagName: e.target.value })
                  }
                  onKeyDown={(e) => e.key === "Enter" && this.handleAdd()}
                  className="w-full h-11 px-4 text-xs font-medium border border-slate-100 bg-slate-50 focus:bg-white focus:border-slate-900 outline-none transition-all"
                />
                <div className="absolute bottom-0 left-0 h-0.5 w-0 group-focus-within:w-full bg-slate-900 transition-all duration-500" />
              </div>
              <button
                onClick={this.handleAdd}
                disabled={!newTagName.trim()}
                className="h-11 px-6 bg-slate-900 text-white flex items-center justify-center hover:bg-black transition-all active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed shadow-sm"
              >
                <HiPlus size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default ManageTagsModal;
