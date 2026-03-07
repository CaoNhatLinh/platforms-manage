import React from "react";
import { HiInboxStack } from "react-icons/hi2";

import { CalendarGrid } from "../../../planner";
import { Button, PostListSkeleton, Alert } from "../../../../shared/ui";
import { ApprovalTab, PostGroupList } from "../../../post-management";

const PostManagementContent = ({
  activeTab,
  viewMode,
  posts,
  accounts,
  isLoading,
  isRefreshing,
  isLoadingMore,
  error,
  selectedPostIds,
  shouldIncludeStats,
  publishNowLoading,
  postRowHandlers,
  user,
  filterAccountIds,
  filterPlatform,
  searchQuery,
  approvalTabRef,
  onRefresh,
  onOpenGroupEdit,
  onSelectPost,
  onEditPost,
  onDeleteWithConfirm,
  onApprovalSubFilterChange,
  setLoaderRef,
  onCreatePost,
  onOpenDetail,
}) => {
  if (activeTab === "queued" && viewMode === "calendar") {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-[600px] flex flex-col">
        <CalendarGrid
          user={user}
          filterAccountIds={filterAccountIds}
          filterPlatform={filterPlatform}
          searchQuery={searchQuery}
          onEditPost={onOpenDetail}
          className="flex-1"
        />
      </div>
    );
  }

  if (activeTab === "pending_review") {
    return (
      <ApprovalTab
        ref={approvalTabRef}
        posts={posts}
        accounts={accounts}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        error={error}
        selectedPostIds={selectedPostIds}
        user={user}
        onSelectPost={onSelectPost}
        onEditPost={onEditPost}
        onDeleteWithConfirm={onDeleteWithConfirm}
        onRefresh={onRefresh}
        onSubFilterChange={onApprovalSubFilterChange}
        setLoaderRef={setLoaderRef}
        isLoadingMore={isLoadingMore}
      />
    );
  }

  return (
    <div className="min-h-[400px]">
      {isLoading && !isRefreshing ? (
        <div className="space-y-4">
          <PostListSkeleton count={5} />
        </div>
      ) : error ? (
        <div className="py-12">
          <Alert type="error" message={error} />
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-gray-200 border-dashed rounded-xl p-16 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-6">
            <HiInboxStack className="text-slate-400 w-8 h-8" />
          </div>
          <h3 className="text-slate-900 font-bold text-xl mb-2">
            No posts found
          </h3>
          <p className="text-slate-500 max-w-sm mb-8">
            No posts match your filtered criteria. Try adjusting your
            filters or date range.
          </p>
          <Button
            onClick={onCreatePost}
            variant="primary"
            className="rounded-full px-8 py-2.5 font-bold"
          >
            Create Your First Post
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          <PostGroupList
            posts={posts}
            accounts={accounts}
            activeTab={activeTab}
            selectedPostIds={selectedPostIds}
            shouldIncludeStats={shouldIncludeStats}
            publishNowLoading={publishNowLoading}
            postRowHandlers={postRowHandlers}
            onRefresh={onRefresh}
            onOpenGroupEdit={onOpenGroupEdit}
          />
          <div ref={setLoaderRef} className="py-8 w-full">
            {isLoadingMore && (
              <div className="w-full">
                <PostListSkeleton count={1} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PostManagementContent;
