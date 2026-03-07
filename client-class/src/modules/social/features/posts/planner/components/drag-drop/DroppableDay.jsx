import { PureComponent } from "react";

import { ITEM_TYPES } from "../../../../../constants/dndConstants";
import { withDrop } from "../../../../../hoc/dndHoc";

class DroppableDayBase extends PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      isHovered: false,
      showDropdown: false,
    };
  }

  handleMouseEnter = () => {
    this.setState({ isHovered: true });
  };

  handleMouseLeave = () => {
    this.setState({ isHovered: false, showDropdown: false });
  };

  handleOverlayClick = (e) => {
    e.stopPropagation();
    const { day, onQuickSchedule } = this.props;
    onQuickSchedule && onQuickSchedule(day, "post");
  };

  handlePlusClick = (e) => {
    e.stopPropagation();
    this.setState((prev) => ({ showDropdown: !prev.showDropdown }));
  };

  handleSelectType = (type) => {
    const { day, onQuickSchedule } = this.props;
    onQuickSchedule && onQuickSchedule(day, type);
    this.setState({ showDropdown: false });
  };

  handleCloseDropdown = () => {
    this.setState({ showDropdown: false });
  };

  render() {
    const { children, isCurrentMonth, isFutureDay, dropRef, isOver } =
      this.props;
    const { isHovered, showDropdown } = this.state;

    const style = {
      backgroundColor: isOver ? "#E3F2FD" : undefined,
    };

    return (
      <div
        ref={dropRef}
        style={style}
        className={`bg-white p-2 flex flex-col transition-colors relative ${!isCurrentMonth ? "bg-slate-50/50" : ""}`}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
      >
        {isFutureDay && isHovered && (
          <div
            className="absolute inset-0 bg-blue-100/80 cursor-pointer z-0 transition-all border-2 border-blue-300 border-dashed"
            onClick={this.handleOverlayClick}
          />
        )}
        <div className="relative z-10">
          {typeof children === "function"
            ? children({
              isHovered,
              isFutureDay,
              showDropdown,
              onPlusClick: this.handlePlusClick,
              onSelectType: this.handleSelectType,
              onCloseDropdown: this.handleCloseDropdown,
            })
            : children}
        </div>
      </div>
    );
  }
}

const DroppableDay = withDrop(DroppableDayBase, [ITEM_TYPES.CALENDAR_POST]);

export default DroppableDay;
