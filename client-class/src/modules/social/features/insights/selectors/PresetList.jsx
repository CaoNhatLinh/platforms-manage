import { Component } from "react";

import { getAvailablePresets } from "../../../utils/insightsPlatformConfig";

class PresetList extends Component {
  static defaultProps = {
    platform: "facebook",
    activePreset: null,
    onSelect: null,
  };

  handlePresetClick = (e) => {
    const { onSelect } = this.props;
    const value = e.currentTarget.dataset.value;
    onSelect(value);
  };

  handleSelectCustom = () => {
    const { onSelect } = this.props;
    onSelect("custom");
  };

  render() {
    const { platform, activePreset, onSelect } = this.props;
    const presets = getAvailablePresets(platform);

    return (
      <div className="space-y-1">
        {presets.map((preset) => (
          <button
            key={preset.value}
            type="button"
            data-value={preset.value}
            onClick={this.handlePresetClick}
            className={`w-full px-3 py-2 text-left text-sm rounded-sm transition-colors ${
              activePreset === preset.value
                ? "bg-blue-50 text-blue-700 font-medium"
                : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  activePreset === preset.value
                    ? "bg-blue-600"
                    : "bg-transparent border border-slate-300"
                }`}
              />
              {preset.label}
            </div>
          </button>
        ))}
        <button
          type="button"
          onClick={this.handleSelectCustom}
          className={`w-full px-3 py-2 text-left text-sm rounded-sm transition-colors ${
            activePreset === "custom"
              ? "bg-blue-50 text-blue-700 font-medium"
              : "text-slate-700 hover:bg-slate-50"
          }`}
        >
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                activePreset === "custom"
                  ? "bg-blue-600"
                  : "bg-transparent border border-slate-300"
              }`}
            />
            Custom
          </div>
        </button>
      </div>
    );
  }
}

export default PresetList;
