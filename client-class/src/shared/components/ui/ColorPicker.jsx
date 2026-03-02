import React, { Component } from "react";

const TAG_COLORS = [
  "#EF4444", // Red 500
  "#F97316", // Orange 500
  "#F59E0B", // Amber 500
  "#10B981", // Emerald 500
  "#06B6D4", // Cyan 500
  "#3B82F6", // Blue 500
  "#6366F1", // Indigo 500
  "#8B5CF6", // Violet 500
  "#EC4899", // Pink 500
  "#64748B", // Slate 500
];

/**
 * ColorPicker Component
 *
 * Simple color picker for selecting tag colors
 */
class ColorPicker extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isOpen: false,
    };
    this.wrapperRef = React.createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (event) => {
    if (
      this.wrapperRef.current &&
      !this.wrapperRef.current.contains(event.target)
    ) {
      this.setState({ isOpen: false });
    }
  };

  handleColorSelect = (color) => {
    this.props.onChange?.(color);
    this.setState({ isOpen: false });
  };

  render() {
    const { value, className = "" } = this.props;
    const { isOpen } = this.state;

    return (
      <div className={`relative ${className}`} ref={this.wrapperRef}>
        <button
          type="button"
          onClick={() => this.setState({ isOpen: !isOpen })}
          className="flex items-center gap-2 px-3 py-2 border border-border rounded-md bg-surface hover:bg-surface-hover transition-colors"
        >
          <div
            className="w-4 h-4 rounded-full border border-white shadow-sm"
            style={{ backgroundColor: value }}
          />
          <span className="text-sm text-text-main">{value}</span>
        </button>

        {isOpen && (
          <div className="absolute top-full mt-1 left-0 bg-surface border border-border rounded-lg shadow-lg z-50 p-3 w-48">
            <div className="text-xs font-medium text-text-secondary mb-2">
              Select Color
            </div>
            <div className="grid grid-cols-5 gap-2">
              {TAG_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => this.handleColorSelect(color)}
                  className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${
                    value === color
                      ? "border-text-main ring-2 ring-primary/20"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default ColorPicker;
