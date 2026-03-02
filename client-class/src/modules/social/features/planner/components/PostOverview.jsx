import React from "react";
import {
  HiEye,
  HiCursorArrowRays,
  HiLink,
  HiUserPlus,
  HiShare,
  HiChartBar,
  HiInformationCircle,
  HiFaceSmile,
  HiEllipsisHorizontal,
  HiArrowPath,
} from "react-icons/hi2";
import { PostDetailSkeleton } from "@/shared/components/Skeleton/PostSkeleton";
import { MetricCard } from "@/shared/components/ui";

export class PostOverview extends React.PureComponent {
  render() {
    const { fullPost, loading, platform } = this.props;

    if (loading && !fullPost) {
      return <PostDetailSkeleton platform={platform} />;
    }

    // Standardize metrics from backend DTO
    const engagement = fullPost?.engagement || {};

    const views = engagement.views || 0;
    const reach = engagement.reach || 0;
    const likes = engagement.likes || 0;
    const comments = engagement.comments || 0;
    const shares = engagement.shares || 0;
    const clicks = engagement.clicks || 0;
    const saves = engagement.saves || 0;
    const follows = fullPost?.insights?.follows || 0;

    const totalInteractions =
      engagement.totalInteractions ||
      likes + comments + shares + saves + clicks;

    const metrics = {
      views: {
        label: "Views",
        value: views,
        icon: <HiEye size={20} />,
        hidden: false,
      },
      reach: {
        label: "Reach",
        value: reach || "--",
        icon: <HiChartBar size={20} />,
        hidden: platform === "tiktok",
      },
      interactions: {
        label: "Interactions",
        value: totalInteractions,
        icon: <HiCursorArrowRays size={20} />,
        hidden: false,
      },
      follows: {
        label: "Follows",
        value: follows,
        icon: <HiUserPlus size={20} />,
        hidden: false,
      },
      clicks: {
        label: "Link clicks",
        value: clicks,
        icon: <HiLink size={20} />,
        hidden: platform !== "facebook",
      },
      shares: {
        label: "Shares",
        value: shares,
        icon: <HiShare size={20} />,
        hidden: platform !== "tiktok",
      },
    };

    // Select top 4 relevant metrics
    const activeMetrics = [
      "views",
      "reach",
      "interactions",
      "shares",
      "clicks",
      "follows",
    ].reduce((acc, key) => {
      if (acc.length < 4 && !metrics[key].hidden) {
        acc.push({ ...metrics[key], key });
      }
      return acc;
    }, []);

    return (
      <div className="w-full lg:w-[65%] h-full p-4 sm:p-6 overflow-y-auto bg-white scrollbar-thin">
        <h4 className="text-lg font-bold text-slate-900 mb-6">Overview</h4>
        {(!loading || fullPost) && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {activeMetrics.map((m) => (
                <MetricCard
                  key={m.key}
                  icon={m.icon}
                  label={m.label}
                  value={m.value}
                  infoIcon
                />
              ))}
            </div>

            <div className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <HiCursorArrowRays size={100} />
              </div>
              <h5 className="text-base font-bold text-slate-800 mb-6 flex items-center gap-2">
                {platform === "facebook"
                  ? "Total Interactions"
                  : "Engagement Breakdown"}
                <HiInformationCircle size={16} className="text-slate-400" />
              </h5>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-1">
                  <div className="text-sm text-slate-500 font-medium">
                    {platform === "facebook"
                      ? "Aggregate Count"
                      : "Total Engagement"}
                  </div>
                  <div className="text-4xl font-bold text-slate-900 tracking-tight">
                    {totalInteractions}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <MetricBreakdownItem
                    icon={<HiFaceSmile size={14} />}
                    label="Likes"
                    value={likes}
                  />
                  <MetricBreakdownItem
                    icon={<HiEllipsisHorizontal size={14} />}
                    label="Comments"
                    value={comments}
                  />
                  <MetricBreakdownItem
                    icon={<HiShare size={14} />}
                    label="Shares"
                    value={shares}
                  />
                  {platform === "instagram" && (
                    <MetricBreakdownItem
                      icon={<HiArrowPath size={14} />}
                      label="Saves"
                      value={saves}
                    />
                  )}
                  {platform === "facebook" && (
                    <MetricBreakdownItem
                      icon={<HiLink size={14} />}
                      label="Clicks"
                      value={clicks}
                    />
                  )}
                  {platform === "tiktok" && (
                    <MetricBreakdownItem
                      icon={<HiEye size={14} />}
                      label="Views"
                      value={views}
                    />
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }
}

const MetricBreakdownItem = ({ icon, label, value }) => (
  <div className="text-center p-4 bg-slate-50 rounded-xl border border-slate-100">
    <div className="flex items-center justify-center gap-1.5 text-slate-500 mb-1">
      {icon}
      <span className="text-xs font-semibold">{label}</span>
    </div>
    <p className="text-xl font-bold text-slate-800">{value}</p>
  </div>
);
