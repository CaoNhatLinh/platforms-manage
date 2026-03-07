import React from "react";
import { HiArrowPath } from "react-icons/hi2";
import { DateRangePicker, Button } from "../../../../shared/ui";
import CreatePostButton from "../../create/CreatePostButton";

const PostManagementHeader = ({
  startDate,
  endDate,
  onDateRangeChange,
  onRefresh,
  onCreatePost,
  onCreateStory,
  onCreateReel,
}) => {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight mb-1">
          Posts
        </h1>
        <p className="text-slate-500 text-sm">
          Manage, schedule and review all your social media content.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <DateRangePicker
          startDate={startDate}
          endDate={endDate}
          onChange={onDateRangeChange}
          className="shadow-sm border-gray-200"
        />

        <Button
          variant="secondary"
          size="md"
          onClick={onRefresh}
          className="rounded-md border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-sm"
        >
          <HiArrowPath className="w-4 h-4 mr-1.5" />
          <span className="font-medium">Refresh</span>
        </Button>

        <CreatePostButton
          onCreatePost={onCreatePost}
          onCreateStory={onCreateStory}
          onCreateReel={onCreateReel}
          className="rounded-md shadow-sm bg-slate-900 hover:bg-slate-800 text-white"
        />
      </div>
    </div>
  );
};

export default PostManagementHeader;
