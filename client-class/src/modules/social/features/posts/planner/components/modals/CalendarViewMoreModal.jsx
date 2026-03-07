import { PureComponent } from 'react';
import { format } from 'date-fns';
import { DATE_FORMATS } from '../../../../../constants/dateFormats';
import { HiXMark } from 'react-icons/hi2';

import CalendarPostCard from '../calendar/CalendarPostCard';

/**
 * CalendarViewMoreModal — full-screen overlay listing all posts for a
 * specific day when the month-view cell overflows.
 *
 * Props:
 *   date          — Date to display
 *   posts         — Array of post objects for that day
 *   accountMap    — id→account lookup
 *   onClose       — close handler
 *   onPostClick   — (post) => void
 *   onPostHover   — (post, event) => void
 */
export default class CalendarViewMoreModal extends PureComponent {
  handleBackdropClick = () => {
    this.props.onClose();
  };

  handleContentClick = (e) => {
    e.stopPropagation();
  };

  render() {
    var date = this.props.date;
    var posts = this.props.posts;
    var accountMap = this.props.accountMap;

    return (
      <div
        className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
        onClick={this.handleBackdropClick}
      >
        <div
          className="bg-white rounded-lg shadow-2xl max-w-5xl w-full max-h-[85vh] flex flex-col"
          onClick={this.handleContentClick}
        >
          <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 rounded-t-xl">
            <div>
              <h3 className="text-xl font-bold text-slate-800">
                {format(date, DATE_FORMATS.FULL_WEEKDAY_DATE)}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {posts.length} scheduled posts
              </p>
            </div>
            <button
              onClick={this.props.onClose}
              className="p-2 hover:bg-slate-200 rounded-md text-slate-500 hover:text-slate-700 transition-colors"
            >
              <HiXMark size={24} />
            </button>
          </div>
          <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {posts.map(function (post) {
                return (
                  <div key={post.id} className="h-full">
                    <CalendarPostCard
                      post={post}
                      onClick={this.props.onPostClick}
                      onHover={this.props.onPostHover}
                      accountMap={accountMap}
                    />
                  </div>
                );
              }.bind(this))}
            </div>
          </div>
        </div>
      </div>
    );
  }
}
