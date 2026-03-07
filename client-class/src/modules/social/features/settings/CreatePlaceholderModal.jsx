import React, { Component } from "react";

import { FaSpinner } from "react-icons/fa";
import {
  HiOutlineBeaker,
  HiOutlineBolt,
  HiOutlineInformationCircle,
} from "react-icons/hi2";

import {
  Button,
  Dropdown,
} from "../shared/ui";
import {
  DYNAMIC_VALUE_DESCRIPTIONS,
  DYNAMIC_VALUE_TYPES,
  PLACEHOLDER_TYPES,
} from "../../constants/placeholder";
import { cn } from "../../utils/uiUtils";
import ModalWrapper from "../shared/ui/ModalWrapper";

/**
 * CreatePlaceholderModal — Modal form for creating a new placeholder.
 *
 * Props:
 *   isOpen              - Boolean to show/hide modal
 *   isSaving            - Boolean saving state
 *   newPlaceholder      - Object { key, label, type, value, description }
 *   onClose             - () => void
 *   onCreate            - () => void
 *   onFieldChange       - (e) => void  (for key, label, value inputs)
 *   onDescriptionChange - (e) => void
 *   onSetType           - (e) => void
 *   onDynamicValueSelect - (value) => void
 */
class CreatePlaceholderModal extends Component {
  buildDynamicOptions = () =>
    Object.entries(DYNAMIC_VALUE_TYPES).map(([, value]) => ({
      label: DYNAMIC_VALUE_DESCRIPTIONS[value] || value,
      value,
      active: this.props.newPlaceholder.value === value,
      onClick: () => this.props.onDynamicValueSelect(value),
    }));

  renderTitle() {
    return (
      <div className="flex items-center gap-2">
        <HiOutlineBeaker className="w-5 h-5 text-indigo-500" />
        <span>Create New Placeholder</span>
      </div>
    );
  }

  render() {
    const {
      isOpen,
      isSaving,
      newPlaceholder,
      onClose,
      onCreate,
      onFieldChange,
      onDescriptionChange,
      onSetType,
    } = this.props;

    if (!isOpen) return null;

    const dynamicOptions = this.buildDynamicOptions();

    return (
      <ModalWrapper
        isOpen
        onClose={onClose}
        size="md"
        backdrop="dark"
        title={this.renderTitle()}
        closeOnBackdrop={false}
      >

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  Key *
                </label>
                <input
                  type="text"
                  value={newPlaceholder.key}
                  onChange={onFieldChange}
                  name="key"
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
                  onChange={onFieldChange}
                  name="label"
                  placeholder="Brand Name"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-600">
                Value Type *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onSetType}
                  data-type={PLACEHOLDER_TYPES.STATIC}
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
                  onClick={onSetType}
                  data-type={PLACEHOLDER_TYPES.DYNAMIC}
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

            {newPlaceholder.type === PLACEHOLDER_TYPES.STATIC ? (
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  Value *
                </label>
                <input
                  type="text"
                  value={newPlaceholder.value}
                  onChange={onFieldChange}
                  name="value"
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

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">
                Description
              </label>
              <textarea
                value={newPlaceholder.description}
                onChange={onDescriptionChange}
                placeholder="Description for this placeholder..."
                rows={2}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none resize-none"
              />
            </div>

            <div className="flex items-start gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200">
              <HiOutlineInformationCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <p className="text-xs text-indigo-700">
                Placeholder will have the form{" "}
                <code className="bg-indigo-100 px-1">{`{${newPlaceholder.key || "key"}}`}</code>
              </p>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              onClick={onClose}
              className="px-4 py-2"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={onCreate}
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

      </ModalWrapper>
    );
  }
}

export default CreatePlaceholderModal;
