/* eslint-disable react-refresh/only-export-components */
/**
 * Higher-Order Components (HOC) for react-dnd integration with Class Components
 *
 * react-dnd là thư viện drag-and-drop với hỗ trợ tốt cho class components
 * thông qua HOC pattern: DragSource, DropTarget
 */

import React, { Component } from "react";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { ItemTypes } from "./dndConstants";

// ==========================================
// DndProviderWrapper - Component bọc toàn bộ app với DndProvider
// ==========================================
export class DndProviderWrapper extends Component {
  render() {
    return (
      <DndProvider backend={HTML5Backend}>{this.props.children}</DndProvider>
    );
  }
}

// ==========================================
// HOC: withDrag
// Wrap một class component để có khả năng draggable
// ==========================================
export const withDrag = (WrappedComponent, itemType = ItemTypes.POST) => {
  // Function component wrapper để sử dụng useDrag hook
  const DragWrapper = (props) => {
    const { dragId, dragData, canDrag = true, ...restProps } = props;

    const [{ isDragging }, dragRef, previewRef] = useDrag({
      type: itemType,
      item: () => ({ id: dragId, ...dragData }),
      canDrag: () => canDrag,
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    });

    return (
      <WrappedComponent
        {...restProps}
        dragRef={dragRef}
        previewRef={previewRef}
        isDragging={isDragging}
      />
    );
  };

  DragWrapper.displayName = `withDrag(${WrappedComponent.displayName || WrappedComponent.name || "Component"})`;
  return DragWrapper;
};

// ==========================================
// HOC: withDrop
// Wrap một class component để có khả năng nhận drop
// ==========================================
export const withDrop = (WrappedComponent, acceptTypes = [ItemTypes.POST]) => {
  const DropWrapper = (props) => {
    const { onDropItem, canDropItem, ...restProps } = props;

    const [{ isOver, canDrop }, dropRef] = useDrop({
      accept: acceptTypes,
      drop: (item, monitor) => {
        if (onDropItem) {
          onDropItem(item, monitor);
        }
        return { dropped: true };
      },
      canDrop: (item, monitor) => {
        if (canDropItem) {
          return canDropItem(item, monitor);
        }
        return true;
      },
      collect: (monitor) => ({
        isOver: monitor.isOver(),
        canDrop: monitor.canDrop(),
      }),
    });

    return (
      <WrappedComponent
        {...restProps}
        dropRef={dropRef}
        isOver={isOver}
        canDrop={canDrop}
      />
    );
  };

  DropWrapper.displayName = `withDrop(${WrappedComponent.displayName || WrappedComponent.name || "Component"})`;
  return DropWrapper;
};

// ==========================================
// HOC: withDragDrop
// Kết hợp cả drag và drop trong một component
// ==========================================
export const withDragDrop = (WrappedComponent, itemType = ItemTypes.POST) => {
  const DragDropWrapper = (props) => {
    const {
      dragId,
      dragData,
      canDrag = true,
      onDropItem,
      canDropItem,
      index,
      moveItem,
      enableSortPosition = false,
      ...restProps
    } = props;

    // Track hover sort position for drop indicators (before/after/nest)
    const [sortPosition, setSortPosition] = React.useState(null);
    const nodeRef = React.useRef(null);
    const lastSortPositionRef = React.useRef(null);

    const [{ isDragging }, dragRef, previewRef] = useDrag({
      type: itemType,
      item: () => ({ id: dragId, index, ...dragData }),
      canDrag: () => canDrag,
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    });

    const [{ isOver, canDrop }, dropRef] = useDrop({
      accept: itemType,
      drop: (item, monitor) => {
        if (monitor.didDrop()) return; // Avoid double drop in nested targets

        if (onDropItem) {
          // Pass the sort position action as 3rd argument
          const action = lastSortPositionRef.current || "nest";
          onDropItem(item, monitor, action);
        }
        // Reset sort position after drop
        setSortPosition(null);
        lastSortPositionRef.current = null;
        return { dropped: true };
      },
      canDrop: (item, monitor) => {
        // Cannot drop on itself
        if (item.id === dragId) return false;

        if (canDropItem) {
          return canDropItem(item, monitor);
        }
        return true;
      },
      hover: (item, monitor) => {
        // Don't replace items with themselves
        if (item.id === dragId) {
          if (sortPosition !== null) {
            setSortPosition(null);
            lastSortPositionRef.current = null;
          }
          return;
        }

        // Calculate sort position from hover position within element bounds
        if (enableSortPosition && nodeRef.current) {
          const hoverBoundingRect = nodeRef.current.getBoundingClientRect();
          const hoverHeight = hoverBoundingRect.bottom - hoverBoundingRect.top;
          const clientOffset = monitor.getClientOffset();
          if (clientOffset) {
            const hoverClientY = clientOffset.y - hoverBoundingRect.top;
            const relativeY = hoverClientY / hoverHeight;

            let newPosition;
            if (relativeY < 0.25) {
              newPosition = "before";
            } else if (relativeY > 0.75) {
              newPosition = "after";
            } else {
              newPosition = "nest";
            }

            if (lastSortPositionRef.current !== newPosition) {
              lastSortPositionRef.current = newPosition;
              setSortPosition(newPosition);
            }
          }
        }

        // Legacy moveItem for simple sortable lists
        if (moveItem && !enableSortPosition) {
          const dragIndex = item.index;
          const hoverIndex = index;
          if (dragIndex === hoverIndex) return;
          moveItem(dragIndex, hoverIndex);
          item.index = hoverIndex;
        }
      },
      collect: (monitor) => ({
        isOver: monitor.isOver({ shallow: true }),
        canDrop: monitor.canDrop(),
      }),
    });

    // Kết hợp cả drag và drop ref - Memoized để tránh re-attach ref làm mất drag state
    const combineRefs = React.useCallback(
      (node) => {
        nodeRef.current = node;
        dragRef(node);
        dropRef(node);
      },
      [dragRef, dropRef],
    );

    // Reset sort position when item leaves
    const isSortableOver = isOver && canDrop && sortPosition !== null;
    React.useEffect(() => {
      if (!isOver) {
        setSortPosition(null);
        lastSortPositionRef.current = null;
      }
    }, [isOver]);

    return (
      <WrappedComponent
        {...restProps}
        dragDropRef={combineRefs}
        previewRef={previewRef}
        isDragging={isDragging}
        isOver={isOver}
        canDrop={canDrop}
        index={index}
        isSortableOver={isSortableOver}
        sortPosition={sortPosition}
      />
    );
  };

  DragDropWrapper.displayName = `withDragDrop(${WrappedComponent.displayName || WrappedComponent.name || "Component"})`;
  return DragDropWrapper;
};

// ==========================================
// HOC: withClickOutside
// Detect clicks outside component (không liên quan đến dnd, nhưng hữu ích)
// ==========================================
export const withClickOutside = (WrappedComponent) => {
  const ClickOutsideWrapper = (props) => {
    const { isOpen, onClose, ...restProps } = props;
    const ref = React.useRef(null);

    React.useEffect(() => {
      const handleClickOutside = (e) => {
        if (ref.current && !ref.current.contains(e.target)) {
          onClose?.();
        }
      };

      if (isOpen) {
        document.addEventListener("mousedown", handleClickOutside);
      }
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen, onClose]);

    return (
      <WrappedComponent
        {...restProps}
        containerRef={ref}
        isOpen={isOpen}
        onClose={onClose}
      />
    );
  };

  ClickOutsideWrapper.displayName = `withClickOutside(${WrappedComponent.displayName || WrappedComponent.name || "Component"})`;
  return ClickOutsideWrapper;
};

// ==========================================
// SortableList HOC - Cho việc sắp xếp danh sách
// ==========================================
export const withSortableItem = (
  WrappedComponent,
  itemType = ItemTypes.MEDIA,
) => {
  return withDragDrop(WrappedComponent, itemType);
};

// Re-export các utilities cần thiết
export { HTML5Backend };
export { ItemTypes } from "./dndConstants";
