import React, { Component } from "react";

import { ITEM_TYPES, withDragDrop } from "../../../hoc/dndHoc";
import { cn } from "../../../utils/uiUtils";

const FOLDER_DND_TYPE = ITEM_TYPES.FOLDER || "folder";

class RootDropZoneComponent extends Component {
  render() {
    const { children, dragDropRef, isOver, canDrop } = this.props;

    return (
      <div
        ref={dragDropRef}
        className={cn(
          "transition-all duration-300 rounded-lg relative",
          isOver && canDrop
            ? "bg-indigo-50/50 border-2 border-dashed border-indigo-400"
            : "border-2 border-transparent",
        )}
      >
        {isOver && canDrop && (
          <div className="absolute inset-0 flex items-center justify-center bg-indigo-50/80 rounded-lg z-20 pointer-events-none">
            <span className="text-indigo-600 font-semibold text-xs">
              Move to Root
            </span>
          </div>
        )}
        {children}
      </div>
    );
  }
}

const RootDropZone = withDragDrop(RootDropZoneComponent, FOLDER_DND_TYPE);

export default RootDropZone;
