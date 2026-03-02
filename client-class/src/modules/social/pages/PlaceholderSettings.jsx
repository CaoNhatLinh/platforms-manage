import React, { Component } from "react";
import {
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiOutlinePlus,
  HiOutlineCheck,
  HiOutlineXMark,
  HiOutlineInformationCircle,
  HiOutlineBeaker,
  HiOutlineBolt,
} from "react-icons/hi2";
import { FaSpinner } from "react-icons/fa";
import { toast } from "react-hot-toast";
import placeholderPresetService from "@/shared/services/placeholderPresetService";
import placeholderService from "@/shared/services/placeholderService";
import {
  Button,
  ConfirmationModal as ConfirmModal,
  Dropdown,
} from "@/shared/components/ui";
import { cn } from "@/shared/utils/uiUtils";
import { SETTINGS_LABELS } from "@/shared/constants/settings";
import {
  PLACEHOLDER_TYPES,
  DYNAMIC_VALUE_TYPES,
  DYNAMIC_VALUE_DESCRIPTIONS,
} from "@/shared/constants/placeholder";
import { logError } from "@/shared/utils/logger";

class PlaceholderSettings extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: true,
      isSaving: false,
      placeholders: [], // Only contains user-created placeholders
      editingId: null,
      editingValue: "",
      showCreateModal: false,
      newPlaceholder: {
        key: "",
        label: "",
        type: PLACEHOLDER_TYPES.STATIC,
        value: "",
        description: "",
      },
      confirmModal: {
        isOpen: false,
        title: "",
        message: "",
        onConfirm: null,
      },
    };
  }

  componentDidMount() {
    this.fetchPlaceholders();
  }

  /**
   * Lấy danh sách placeholders (chỉ custom, không có system)
   */
  fetchPlaceholders = async () => {
    this.setState({ isLoading: true });
    try {
      const result = await placeholderPresetService.getPresets();
      if (result.success) {
        // Only get custom placeholders (user-created)
        const customPlaceholders = (result.data || []).filter(
          (p) => !p.isSystem,
        );
        this.setState({ placeholders: customPlaceholders });
      } else {
        toast.error("Cannot load placeholder data");
      }
    } catch (error) {
      logError("Error fetching placeholders", error);
      toast.error("Error loading data");
    } finally {
      this.setState({ isLoading: false });
    }
  };

  /**
   * Start editing value
   */
  handleEditStart = (placeholder) => {
    this.setState({
      editingId: placeholder.id,
      editingValue: placeholder.sampleValue || placeholder.value,
    });
  };

  /**
   * Cancel editing
   */
  handleEditCancel = () => {
    this.setState({
      editingId: null,
      editingValue: "",
    });
  };

  /**
   * Save edited value
   */
  handleEditSave = async (placeholder) => {
    const { editingValue } = this.state;

    if (editingValue === (placeholder.sampleValue || placeholder.value)) {
      this.handleEditCancel();
      return;
    }

    try {
      const result = await placeholderPresetService.updatePreset(
        placeholder.id,
        {
          sampleValue: editingValue,
        },
      );

      if (result.success) {
        await placeholderService.loadPresets(true);

        this.setState((prevState) => ({
          placeholders: prevState.placeholders.map((p) =>
            p.id === placeholder.id
              ? { ...p, sampleValue: editingValue, value: editingValue }
              : p,
          ),
          editingId: null,
          editingValue: "",
        }));
        toast.success("Value updated");
      }
    } catch {
      toast.error("Error updating");
    }
  };

  /**
   * Delete placeholder
   */
  handleDelete = (placeholder) => {
    this.setState({
      confirmModal: {
        isOpen: true,
        title: "Delete Placeholder",
        message: `Are you sure you want to delete placeholder "${placeholder.label}"?`,
        onConfirm: async () => {
          try {
            const result = await placeholderPresetService.deletePreset(
              placeholder.id,
            );
            if (result.success) {
              await placeholderService.loadPresets(true);

              this.setState((prevState) => ({
                placeholders: prevState.placeholders.filter(
                  (p) => p.id !== placeholder.id,
                ),
              }));
              toast.success("Placeholder deleted");
            }
          } catch {
            toast.error("Error deleting placeholder");
          }
          this.closeConfirmModal();
        },
      },
    });
  };

  /**
   * Đóng confirm modal
   */
  closeConfirmModal = () => {
    this.setState({
      confirmModal: {
        isOpen: false,
        title: "",
        message: "",
        onConfirm: null,
      },
    });
  };

  /**
   * Tạo placeholder mới
   */
  handleCreatePlaceholder = async () => {
    const { newPlaceholder } = this.state;

    if (!newPlaceholder.key || !newPlaceholder.label) {
      toast.error("Please fill in Key and Label");
      return;
    }

    if (
      newPlaceholder.type === PLACEHOLDER_TYPES.STATIC &&
      !newPlaceholder.value
    ) {
      toast.error("Please fill in value for placeholder");
      return;
    }

    if (
      newPlaceholder.type === PLACEHOLDER_TYPES.DYNAMIC &&
      !newPlaceholder.value
    ) {
      toast.error("Please select dynamic value type");
      return;
    }

    // Logic thông minh: Lấy category từ phần đầu của Key (Rule: key=brand.name -> category=brand)
    let category = "custom";
    if (newPlaceholder.key.includes(".")) {
      category = newPlaceholder.key.split(".")[0].toLowerCase();
    }

    this.setState({ isSaving: true });
    try {
      const result = await placeholderPresetService.createPreset({
        key: newPlaceholder.key,
        label: newPlaceholder.label,
        category: category,
        type: newPlaceholder.type,
        sampleValue: newPlaceholder.value,
        description: newPlaceholder.description,
      });

      if (result.success) {
        await placeholderService.loadPresets(true);

        this.setState((prevState) => ({
          placeholders: [...prevState.placeholders, result.data],
          showCreateModal: false,
          newPlaceholder: {
            key: "",
            label: "",
            type: PLACEHOLDER_TYPES.STATIC,
            value: "",
            description: "",
          },
        }));
        toast.success("New placeholder created");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Error creating placeholder",
      );
    } finally {
      this.setState({ isSaving: false });
    }
  };

  /**
   * Render danh sách placeholders
   */
  renderPlaceholderList = () => {
    const { placeholders, editingId, editingValue } = this.state;

    if (placeholders.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20 px-6">
          <HiOutlineBeaker className="w-16 h-16 text-slate-300 mb-4" />
          <h3 className="text-sm font-semibold text-slate-600 mb-2">
            No Placeholders yet
          </h3>
          <p className="text-xs text-slate-400 text-center max-w-md">
            Create your first placeholder to use in your templates
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {placeholders.map((placeholder) => (
          <div
            key={placeholder.id}
            className={cn(
              "group relative bg-white border transition-all duration-200",
              placeholder.type === PLACEHOLDER_TYPES.DYNAMIC
                ? "border-indigo-200 hover:border-indigo-400"
                : "border-slate-200 hover:border-slate-300",
              editingId === placeholder.id &&
                "ring-2 ring-slate-400 border-slate-400",
            )}
          >
            <div className="p-4">
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <code className="text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-1 rounded-md">
                    {`{${placeholder.key}}`}
                  </code>
                  {placeholder.type === PLACEHOLDER_TYPES.DYNAMIC && (
                    <HiOutlineBolt
                      className="w-3.5 h-3.5 text-indigo-500"
                      title="Dynamic"
                    />
                  )}
                </div>

                <button
                  onClick={() => this.handleDelete(placeholder)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all"
                  title="Delete"
                >
                  <HiOutlineTrash className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Label */}
              <p className="text-xs font-bold text-slate-600 mb-2">
                {placeholder.label}
              </p>

              {/* Value */}
              {editingId === placeholder.id ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingValue}
                    onChange={(e) =>
                      this.setState({ editingValue: e.target.value })
                    }
                    className="flex-1 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-medium focus:border-slate-400 focus:ring-1 focus:ring-slate-400/30 outline-none"
                    autoFocus
                    disabled={placeholder.type === PLACEHOLDER_TYPES.DYNAMIC}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        this.handleEditSave(placeholder);
                      } else if (e.key === "Escape") {
                        this.handleEditCancel();
                      }
                    }}
                  />
                  <button
                    onClick={() => this.handleEditSave(placeholder)}
                    className="p-1.5 bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors"
                  >
                    <HiOutlineCheck className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={this.handleEditCancel}
                    className="p-1.5 bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                  >
                    <HiOutlineXMark className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() =>
                    placeholder.type === PLACEHOLDER_TYPES.STATIC &&
                    this.handleEditStart(placeholder)
                  }
                  className={cn(
                    "flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 transition-all group/edit",
                    placeholder.type === PLACEHOLDER_TYPES.STATIC &&
                      "cursor-pointer hover:bg-slate-100 hover:border-slate-300",
                  )}
                >
                  <span className="text-sm text-slate-700 font-medium">
                    {placeholder.sampleValue ||
                      placeholder.value ||
                      "[No value yet]"}
                  </span>
                  {placeholder.type === PLACEHOLDER_TYPES.STATIC && (
                    <HiOutlinePencilSquare className="w-4 h-4 text-slate-300 group-hover/edit:text-slate-500 transition-colors" />
                  )}
                </div>
              )}

              {/* Description */}
              {placeholder.description && (
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  {placeholder.description}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  /**
   * Render modal for creating new placeholder
   */
  renderCreateModal = () => {
    const { showCreateModal, newPlaceholder, isSaving } = this.state;

    if (!showCreateModal) return null;

    const dynamicOptions = Object.entries(DYNAMIC_VALUE_TYPES).map(
      ([, value]) => ({
        label: DYNAMIC_VALUE_DESCRIPTIONS[value] || value,
        value: value,
        active: newPlaceholder.value === value,
        onClick: () =>
          this.setState({
            newPlaceholder: { ...newPlaceholder, value },
          }),
      }),
    );

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-in fade-in duration-200">
        <div className="bg-white w-full max-w-md m-4 shadow-2xl animate-in zoom-in-95 duration-300">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HiOutlineBeaker className="w-5 h-5 text-indigo-500" />
              <h3 className="text-sm font-semibold text-slate-800">
                Create New Placeholder
              </h3>
            </div>
            <button
              onClick={() => this.setState({ showCreateModal: false })}
              className="p-1 text-slate-400 hover:text-slate-700 transition-colors rounded-md hover:bg-slate-100"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-4">
            {/* Key & Label */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  Key *
                </label>
                <input
                  type="text"
                  value={newPlaceholder.key}
                  onChange={(e) =>
                    this.setState({
                      newPlaceholder: {
                        ...newPlaceholder,
                        key: e.target.value.replace(/[^a-zA-Z0-9_.]/g, ""),
                      },
                    })
                  }
                  placeholder="brand.name"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  Label *
                </label>
                <input
                  type="text"
                  value={newPlaceholder.label}
                  onChange={(e) =>
                    this.setState({
                      newPlaceholder: {
                        ...newPlaceholder,
                        label: e.target.value,
                      },
                    })
                  }
                  placeholder="Brand Name"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                />
              </div>
            </div>

            {/* Type Selection */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-600">
                Value Type *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() =>
                    this.setState({
                      newPlaceholder: {
                        ...newPlaceholder,
                        type: PLACEHOLDER_TYPES.STATIC,
                        value: "",
                      },
                    })
                  }
                  className={cn(
                    "px-4 py-2 text-sm font-medium border rounded-lg transition-all",
                    newPlaceholder.type === PLACEHOLDER_TYPES.STATIC
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400",
                  )}
                >
                  Static
                </button>
                <button
                  onClick={() =>
                    this.setState({
                      newPlaceholder: {
                        ...newPlaceholder,
                        type: PLACEHOLDER_TYPES.DYNAMIC,
                        value: "",
                      },
                    })
                  }
                  className={cn(
                    "px-4 py-2 text-sm font-medium border rounded-lg transition-all flex items-center justify-center gap-1.5",
                    newPlaceholder.type === PLACEHOLDER_TYPES.DYNAMIC
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-600 border-slate-200 hover:border-indigo-600",
                  )}
                >
                  <HiOutlineBolt className="w-3.5 h-3.5" />
                  Dynamic
                </button>
              </div>
            </div>

            {/* Value Input */}
            {newPlaceholder.type === PLACEHOLDER_TYPES.STATIC ? (
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  Value *
                </label>
                <input
                  type="text"
                  value={newPlaceholder.value}
                  onChange={(e) =>
                    this.setState({
                      newPlaceholder: {
                        ...newPlaceholder,
                        value: e.target.value,
                      },
                    })
                  }
                  placeholder="Nike"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  Calculation Formula *
                </label>
                <Dropdown
                  className="w-full"
                  trigger={
                    <button
                      type="button"
                      className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 text-xs font-medium hover:border-indigo-400 transition-all group"
                    >
                      <span className="text-slate-900 uppercase tracking-tight">
                        {DYNAMIC_VALUE_DESCRIPTIONS[newPlaceholder.value] ||
                          "Select formula..."}
                      </span>
                      <HiOutlineBolt className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" />
                    </button>
                  }
                  items={dynamicOptions}
                  align="left"
                  width="w-full"
                />
              </div>
            )}

            {/* Description */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">
                Description
              </label>
              <textarea
                value={newPlaceholder.description}
                onChange={(e) =>
                  this.setState({
                    newPlaceholder: {
                      ...newPlaceholder,
                      description: e.target.value,
                    },
                  })
                }
                placeholder="Description for this placeholder..."
                rows={2}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none resize-none"
              />
            </div>

            {/* Info Banner */}
            <div className="flex items-start gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200">
              <HiOutlineInformationCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <p className="text-xs text-indigo-700">
                Placeholder will have the form{" "}
                <code className="bg-indigo-100 px-1">{`{${newPlaceholder.key || "key"}}`}</code>
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => this.setState({ showCreateModal: false })}
              className="px-4 py-2"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={this.handleCreatePlaceholder}
              disabled={
                isSaving ||
                !newPlaceholder.key ||
                !newPlaceholder.label ||
                !newPlaceholder.value
              }
            >
              {isSaving ? (
                <FaSpinner className="w-3 h-3 animate-spin" />
              ) : (
                "Create New"
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  render() {
    const { isLoading, confirmModal } = this.state;

    if (isLoading) {
      return (
        <div className="flex items-center justify-center p-20">
          <FaSpinner className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      );
    }

    const content = (
      <div>
        {/* Header Actions */}
        <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-6">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              {SETTINGS_LABELS.PLACEHOLDER_TITLE}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Manage variables for templates
            </p>
          </div>
          <button
            onClick={() => this.setState({ showCreateModal: true })}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all shadow-sm"
          >
            <HiOutlinePlus className="w-4 h-4" />
            Create Placeholder
          </button>
        </div>

        {/* Info Banner */}
        <div className="flex items-start gap-4 px-5 py-4 bg-slate-50 border border-slate-200 rounded-xl mb-8">
          <HiOutlineInformationCircle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-700 mb-1">
              Usage Guide
            </p>
            <p className="text-sm text-slate-500 leading-relaxed">
              Create placeholder with{" "}
              <span className="text-indigo-600 font-medium">Static</span>{" "}
              (fixed) or{" "}
              <span className="text-indigo-600 font-medium">Dynamic</span>{" "}
              (runtime calculated) value. Use in template by typing {`{key}`}.
            </p>
          </div>
        </div>

        {/* Placeholder List */}
        <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm">
          {this.renderPlaceholderList()}
        </div>
      </div>
    );

    if (this.props.isEmbedded) {
      return (
        <div className="p-8">
          {content}
          {this.renderCreateModal()}
          <ConfirmModal
            isOpen={confirmModal.isOpen}
            title={confirmModal.title}
            message={confirmModal.message}
            onConfirm={confirmModal.onConfirm}
            onClose={this.closeConfirmModal}
          />
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-neutral-50 p-10">
        <div className="max-w-4xl mx-auto">{content}</div>

        {this.renderCreateModal()}

        <ConfirmModal
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          onClose={this.closeConfirmModal}
        />
      </div>
    );
  }
}

export default PlaceholderSettings;
