import React from "react";

import { useDragLayer } from "react-dnd";
import { HiOutlineFolder } from "react-icons/hi2";

const DRAG_LAYER_Z_INDEX = 100;

const layerStyles = {
  position: "fixed",
  pointerEvents: "none",
  zIndex: DRAG_LAYER_Z_INDEX,
  left: 0,
  top: 0,
  width: "100%",
  height: "100%",
};

function getItemStyles(initialOffset, currentOffset) {
  if (!initialOffset || !currentOffset) {
    return {
      display: "none",
    };
  }
  let { x, y } = currentOffset;
  const transform = `translate(${x}px, ${y}px)`;
  return {
    transform,
    WebkitTransform: transform,
  };
}

const CustomDragLayer = () => {
  const { itemType, isDragging, item, initialOffset, currentOffset } =
    useDragLayer((monitor) => ({
      item: monitor.getItem(),
      itemType: monitor.getItemType(),
      initialOffset: monitor.getInitialSourceClientOffset(),
      currentOffset: monitor.getSourceClientOffset(),
      isDragging: monitor.isDragging(),
    }));

  if (!isDragging) {
    return null;
  }

  if (itemType !== "FOLDER") {
    return null;
  }

  return (
    <div style={layerStyles}>
      <div style={getItemStyles(initialOffset, currentOffset)}>
        <FolderDragPreview item={item} />
      </div>
    </div>
  );
};

const FolderDragPreview = ({ item }) => {
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-lg shadow-xl border border-primary/20 bg-opacity-90 w-64 backdrop-blur-sm">
      <HiOutlineFolder className="text-xl text-primary" />
      <span className="font-medium text-slate-700 truncate">{item.name}</span>
    </div>
  );
};

export default CustomDragLayer;
