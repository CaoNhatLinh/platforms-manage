import React, { Component } from "react";
import { format } from "date-fns";
import { HiCalendarDays, HiUserGroup } from "react-icons/hi2";

import ApprovalMediaGallery from "./ApprovalMediaGallery";
import AccountAvatar from "@/shared/components/ui/AccountAvatar";
import Badge from "@/shared/components/ui/Badge";
import {
  APPROVAL_STATUS_CONFIG,
  resolveApprovalStatus,
} from "@/shared/constants/approvalStatus";

class ApprovalPostPreview extends Component {
  render() {
    const { post, accounts = [] } = this.props;

    if (!post) return null;

    const statusKey = resolveApprovalStatus(post.approvalStatus);
    const config = APPROVAL_STATUS_CONFIG[statusKey];
    const StatusIcon = config.icon;
    const scheduledTime = post.scheduledTime
      ? new Date(post.scheduledTime)
      : null;

    return (
      <div className="flex flex-col h-full bg-slate-50/50">
        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-5 custom-scrollbar">
          {/* Status + Schedule row */}
          <div className="flex items-center justify-between">
            <Badge
              variant={config.variant}
              icon={StatusIcon ? <StatusIcon className="w-3.5 h-3.5" /> : null}
              className="shadow-none"
            >
              {config.label}
            </Badge>
            {scheduledTime && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 bg-white px-2.5 py-1 rounded-full border border-slate-100">
                <HiCalendarDays className="w-3.5 h-3.5 text-slate-400" />
                <span>{format(scheduledTime, "MMM d, yyyy • HH:mm")}</span>
              </div>
            )}
          </div>

          {/* Accounts */}
          {accounts.length > 0 && (
            <div className="flex items-center gap-2.5 py-3 border-y border-slate-100">
              <HiUserGroup className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <div className="flex flex-wrap gap-1.5">
                {accounts.map((acc, i) => (
                  <div
                    key={acc.id || i}
                    className="flex items-center gap-1.5 bg-white pl-1 pr-2.5 py-0.5 rounded-full border border-slate-100"
                  >
                    <AccountAvatar
                      name={acc.name}
                      src={acc.avatar}
                      size="xs"
                      className="w-5 h-5"
                      showBorder={false}
                    />
                    <span className="text-xs font-medium text-slate-700">
                      {acc.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Post Content */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="prose prose-sm max-w-none text-slate-800 whitespace-pre-wrap leading-relaxed">
              {post.content || (
                <span className="text-slate-400 italic">
                  No content text...
                </span>
              )}
            </div>

            <ApprovalMediaGallery mediaUrls={post.mediaUrls} />

            {/* Hashtags */}
            {post.hashtags && post.hashtags.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <div className="flex flex-wrap gap-1.5">
                  {post.hashtags.map((tag, i) => (
                    <span
                      key={i}
                      className="inline-block px-2 py-0.5 text-xs font-medium rounded-md bg-blue-50 text-blue-600 border border-blue-100"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* First Comment */}
          {post.firstComment && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                First Comment
              </h4>
              <div className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                {post.firstComment}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
}

export default ApprovalPostPreview;
