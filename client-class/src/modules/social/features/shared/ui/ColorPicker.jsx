import React, { Component } from "react";

import { TAG_COLORS } from '../../../constants/colors';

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

  handleColorSelectFromData = (e) => {
    const color = e.currentTarget.dataset.color;
    if (color) this.handleColorSelect(color);
  };

  toggleOpen = () => {
    this.setState((prev) => ({ isOpen: !prev.isOpen }));
  };

  render() {
    const { value, className = "" } = this.props;
    const { isOpen } = this.state;

    return (
      <div className={`relative ${className}`} ref={this.wrapperRef}>
        <button
          type="button"
          onClick={this.toggleOpen}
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
                  data-color={color}
                  onClick={this.handleColorSelectFromData}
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
