import React from "react";

import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";

import { ITEM_TYPES } from "../constants/dndConstants";

const SORT_THRESHOLD_BEFORE = 0.25;
const SORT_THRESHOLD_AFTER = 0.75;
const DEFAULT_SORT_ACTION = "nest";

const getWrappedName = (hocName, WrappedComponent) =>
  `${hocName}(${WrappedComponent.displayName || WrappedComponent.name || "Component"})`;

class DndProviderWrapper extends React.Component {
  render() {
    return (
      <DndProvider backend={HTML5Backend}>{this.props.children}</DndProvider>
    );
  }
}

const withDrag = (WrappedComponent, itemType = ITEM_TYPES.POST) => {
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

  DragWrapper.displayName = getWrappedName("withDrag", WrappedComponent);
  return DragWrapper;
};

const withDrop = (WrappedComponent, acceptTypes = [ITEM_TYPES.POST]) => {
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

  DropWrapper.displayName = getWrappedName("withDrop", WrappedComponent);
  return DropWrapper;
};

const calculateSortPosition = (clientOffset, boundingRect) => {
  const hoverHeight = boundingRect.bottom - boundingRect.top;
  const hoverClientY = clientOffset.y - boundingRect.top;
  const relativeY = hoverClientY / hoverHeight;

  if (relativeY < SORT_THRESHOLD_BEFORE) return "before";
  if (relativeY > SORT_THRESHOLD_AFTER) return "after";
  return DEFAULT_SORT_ACTION;
};

const withDragDrop = (WrappedComponent, itemType = ITEM_TYPES.POST) => {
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
        if (monitor.didDrop()) return;

        if (onDropItem) {
          const action = lastSortPositionRef.current || DEFAULT_SORT_ACTION;
          onDropItem(item, monitor, action);
        }

        setSortPosition(null);
        lastSortPositionRef.current = null;
        return { dropped: true };
      },
      canDrop: (item, monitor) => {
        if (item.id === dragId) return false;
        if (canDropItem) return canDropItem(item, monitor);
        return true;
      },
      hover: (item, monitor) => {
        if (item.id === dragId) {
          if (sortPosition !== null) {
            setSortPosition(null);
            lastSortPositionRef.current = null;
          }
          return;
        }

        if (enableSortPosition && nodeRef.current) {
          const hoverBoundingRect = nodeRef.current.getBoundingClientRect();
          const clientOffset = monitor.getClientOffset();
          if (clientOffset) {
            const newPosition = calculateSortPosition(clientOffset, hoverBoundingRect);
            if (lastSortPositionRef.current !== newPosition) {
              lastSortPositionRef.current = newPosition;
              setSortPosition(newPosition);
            }
          }
        }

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

    const combineRefs = React.useCallback(
      (node) => {
        nodeRef.current = node;
        dragRef(node);
        dropRef(node);
      },
      [dragRef, dropRef],
    );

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

  DragDropWrapper.displayName = getWrappedName("withDragDrop", WrappedComponent);
  return DragDropWrapper;
};

const withClickOutside = (WrappedComponent) => {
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

  ClickOutsideWrapper.displayName = getWrappedName("withClickOutside", WrappedComponent);
  return ClickOutsideWrapper;
};

const withSortableItem = (WrappedComponent, itemType = ITEM_TYPES.MEDIA) =>
  withDragDrop(WrappedComponent, itemType);

export {
  DndProviderWrapper,
  withDrag,
  withDrop,
  withDragDrop,
  withClickOutside,
  withSortableItem,
  HTML5Backend,
  ITEM_TYPES,
};
