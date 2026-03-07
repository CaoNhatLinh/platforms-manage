import React, { Component } from "react";

import { toast } from "react-hot-toast";
import { FaSpinner } from "react-icons/fa";
import {
  HiOutlineBeaker,
  HiOutlineInformationCircle,
  HiOutlinePlus,
} from "react-icons/hi2";

import CreatePlaceholderModal from "./CreatePlaceholderModal";
import PlaceholderCard from "./PlaceholderCard";
import { ConfirmationModal as ConfirmModal } from "../shared/ui";
import { PLACEHOLDER_TYPES } from "../../constants/placeholder";
import { SETTINGS_LABELS } from "../../constants/settings";
import placeholderPresetService from "../../services/placeholderPresetService";
import placeholderService from "../../services/placeholderService";
import { logError } from "../../utils/logger";

class PlaceholderSettings extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: true,
      isSaving: false,
      placeholders: [],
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

  fetchPlaceholders = async () => {
    this.setState({ isLoading: true });
    try {
      const result = await placeholderPresetService.getPresets();
      if (result.success) {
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

  handleEditStart = (placeholder) => {
    this.setState({
      editingId: placeholder.id,
      editingValue: placeholder.sampleValue || placeholder.value,
    });
  };

  handleEditCancel = () => {
    this.setState({
      editingId: null,
      editingValue: "",
    });
  };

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

  handleOpenCreateModal = () => {
    this.setState({ showCreateModal: true });
  };

  handleCloseCreateModal = () => {
    this.setState({ showCreateModal: false });
  };

  handleDeleteClick = (e) => {
    const id = e.currentTarget.dataset.placeholderId;
    const placeholder = this.state.placeholders.find((p) => p.id === id);
    if (placeholder) this.handleDelete(placeholder);
  };

  handleEditValueChange = (e) => {
    this.setState({ editingValue: e.target.value });
  };

  handleEditKeyDown = (e) => {
    if (e.key === "Enter") {
      const placeholder = this.state.placeholders.find(
        (p) => p.id === this.state.editingId,
      );
      if (placeholder) this.handleEditSave(placeholder);
    } else if (e.key === "Escape") {
      this.handleEditCancel();
    }
  };

  handleEditSaveClick = (e) => {
    const id = e.currentTarget.dataset.placeholderId;
    const placeholder = this.state.placeholders.find((p) => p.id === id);
    if (placeholder) this.handleEditSave(placeholder);
  };

  handleEditStartClick = (e) => {
    const id = e.currentTarget.dataset.placeholderId;
    const placeholder = this.state.placeholders.find((p) => p.id === id);
    if (placeholder?.type === PLACEHOLDER_TYPES.STATIC) {
      this.handleEditStart(placeholder);
    }
  };

  handleNewPlaceholderChange = (e) => {
    const { name, value } = e.target;
    const sanitized =
      name === "key" ? value.replace(/[^a-zA-Z0-9_.]/g, "") : value;
    this.setState((prev) => ({
      newPlaceholder: { ...prev.newPlaceholder, [name]: sanitized },
    }));
  };

  handleSetPlaceholderType = (e) => {
    const type = e.currentTarget.dataset.type;
    this.setState((prev) => ({
      newPlaceholder: { ...prev.newPlaceholder, type, value: "" },
    }));
  };

  handleDynamicValueSelect = (value) => {
    this.setState((prev) => ({
      newPlaceholder: { ...prev.newPlaceholder, value },
    }));
  };

  handleDescriptionChange = (e) => {
    this.setState((prev) => ({
      newPlaceholder: { ...prev.newPlaceholder, description: e.target.value },
    }));
  };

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
          <PlaceholderCard
            key={placeholder.id}
            placeholder={placeholder}
            isEditing={editingId === placeholder.id}
            editingValue={editingValue}
            onEditValueChange={this.handleEditValueChange}
            onEditKeyDown={this.handleEditKeyDown}
            onEditSaveClick={this.handleEditSaveClick}
            onEditStartClick={this.handleEditStartClick}
            onEditCancel={this.handleEditCancel}
            onDeleteClick={this.handleDeleteClick}
          />
        ))}
      </div>
    );
  };

  renderCreateModal = () => {
    const { showCreateModal, newPlaceholder, isSaving } = this.state;

    return (
      <CreatePlaceholderModal
        isOpen={showCreateModal}
        isSaving={isSaving}
        newPlaceholder={newPlaceholder}
        onClose={this.handleCloseCreateModal}
        onCreate={this.handleCreatePlaceholder}
        onFieldChange={this.handleNewPlaceholderChange}
        onDescriptionChange={this.handleDescriptionChange}
        onSetType={this.handleSetPlaceholderType}
        onDynamicValueSelect={this.handleDynamicValueSelect}
      />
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
            onClick={this.handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all shadow-sm"
          >
            <HiOutlinePlus className="w-4 h-4" />
            Create Placeholder
          </button>
        </div>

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
