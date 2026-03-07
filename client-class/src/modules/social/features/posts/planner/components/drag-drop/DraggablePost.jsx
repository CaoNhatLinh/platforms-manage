import { Component, PureComponent } from "react";

import { ITEM_TYPES } from "../../../../../constants/dndConstants";
import { withDrag } from "../../../../../hoc/dndHoc";

import CalendarPostCard from "../calendar/CalendarPostCard";

class DraggablePostBase extends Component {
  render() {
    const { post, onClick, onHover, dragRef, isDragging, compact, accountMap } =
      this.props;

    const style = {
      opacity: isDragging ? 0.5 : 1,
      cursor: "grab",
    };

    return (
      <div ref={dragRef} style={style}>
        <CalendarPostCard
          post={post}
          onClick={onClick}
          onHover={onHover}
          compact={compact}
          accountMap={accountMap}
        />
      </div>
    );
  }
}

const DraggablePost = withDrag(DraggablePostBase, ITEM_TYPES.CALENDAR_POST);

export class DraggablePostWrapper extends PureComponent {
  render() {
    const { post, onClick, onHover, compact, accountMap } = this.props;
    const canDrag =
      !post.status ||
      post.status === "scheduled" ||
      post.status === "SCHEDULED";
    return (
      <DraggablePost
        post={post}
        onClick={onClick}
        onHover={onHover}
        dragId={post.id}
        dragData={post}
        canDrag={canDrag}
        compact={compact}
        accountMap={accountMap}
      />
    );
  }
}

export default DraggablePost;
