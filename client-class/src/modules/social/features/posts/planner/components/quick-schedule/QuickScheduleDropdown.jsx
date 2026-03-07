import { PureComponent } from "react";

import PostCreateMenu from "../../../post/create/PostCreateMenu";
import { withClickOutside } from "../../../../../hoc/dndHoc";

class QuickScheduleDropdownBase extends PureComponent {
  handleSelect = (id) => {
    const { onSelect, onClose } = this.props;
    onSelect(id);
    onClose();
  };

  render() {
    const { isOpen, onClose, onSelect, containerRef } = this.props;

    if (!isOpen) return null;

    return (
      <PostCreateMenu
        onSelect={this.handleSelect}
        containerRef={containerRef}
        className="absolute top-0 right-full mr-2 w-56 z-50"
      />
    );
  }
}

const QuickScheduleDropdown = withClickOutside(QuickScheduleDropdownBase);

export default QuickScheduleDropdown;
