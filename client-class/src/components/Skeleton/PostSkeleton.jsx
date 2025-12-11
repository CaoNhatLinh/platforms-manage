import React from 'react';

const PostListSkeleton = ({ count = 5 }) => {
    return (
        <div className="space-y-2">
            {Array.from({ length: count }).map((_, index) => (
                <div
                    key={index}
                    className="flex items-center gap-4 p-4 bg-white rounded-lg border border-slate-200 animate-pulse"
                >
                    <div className="w-16 h-16 bg-slate-200 rounded-lg flex-shrink-0"></div>
                    <div className="flex-1 space-y-2">
                        <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                        <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                        <div className="flex items-center gap-4">
                            <div className="h-3 bg-slate-200 rounded w-20"></div>
                            <div className="h-3 bg-slate-200 rounded w-20"></div>
                            <div className="h-3 bg-slate-200 rounded w-20"></div>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <div className="h-8 w-20 bg-slate-200 rounded"></div>
                        <div className="h-8 w-20 bg-slate-200 rounded"></div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export const PostGridSkeleton = ({ count = 6 }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: count }).map((_, index) => (
                <div
                    key={index}
                    className="bg-white rounded-lg border border-slate-200 overflow-hidden animate-pulse"
                >
                    <div className="h-48 bg-slate-200"></div>
                    <div className="p-4 space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-200 rounded-full"></div>
                            <div className="flex-1 space-y-2">
                                <div className="h-3 bg-slate-200 rounded w-2/3"></div>
                                <div className="h-2 bg-slate-200 rounded w-1/3"></div>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="h-3 bg-slate-200 rounded w-full"></div>
                            <div className="h-3 bg-slate-200 rounded w-4/5"></div>
                        </div>
                        <div className="flex items-center gap-4 pt-2">
                            <div className="h-3 bg-slate-200 rounded w-16"></div>
                            <div className="h-3 bg-slate-200 rounded w-16"></div>
                            <div className="h-3 bg-slate-200 rounded w-16"></div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export const CalendarCellSkeleton = () => {
    return (
        <div className="border border-slate-200 bg-white p-2 min-h-[120px]">
            <div className="h-4 bg-slate-200 rounded w-8 mb-2 animate-pulse"></div>
            <div className="space-y-1">
                <div className="h-6 bg-slate-100 rounded animate-pulse"></div>
                <div className="h-6 bg-slate-100 rounded animate-pulse"></div>
                <div className="h-6 bg-slate-100 rounded animate-pulse"></div>
            </div>
        </div>
    );
};

export const PostDetailSkeleton = ({ platform = 'instagram' }) => {
    const isFacebook = platform === 'facebook';
    const gridCols = isFacebook ? 'grid-cols-4' : 'grid-cols-2';

    return (
        <div className="w-[65%] h-full p-6 overflow-y-auto bg-white scrollbar-thin animate-pulse">
            {/* Title */}
            <div className="h-7 w-32 bg-slate-200 rounded mb-6"></div>

            {/* Metric Cards Grid */}
            <div className={`grid ${gridCols} gap-4 mb-6`}>
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex flex-col">
                        <div className="flex items-center gap-1 mb-1">
                            <div className="h-3 w-16 bg-slate-200 rounded"></div>
                            <div className="w-3 h-3 rounded bg-slate-200"></div>
                        </div>
                        <div className="h-8 w-16 bg-slate-200 rounded"></div>
                    </div>
                ))}
            </div>

            {/* Interactions Card */}
            <div className="bg-white rounded-lg p-6 border border-slate-200 mb-6">
                <div className="flex items-center gap-1 mb-4">
                    <div className="h-4 w-24 bg-slate-200 rounded"></div>
                    <div className="w-3 h-3 rounded bg-slate-200"></div>
                </div>
                <div className="h-8 w-16 bg-slate-200 rounded mb-6"></div>
                <div className={`grid ${gridCols} gap-4`}>
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i}>
                            <div className="flex items-center gap-1 mb-1">
                                <div className="h-3 w-20 bg-slate-200 rounded"></div>
                                <div className="w-2 h-2 rounded bg-slate-200"></div>
                            </div>
                            <div className="h-6 w-12 bg-slate-200 rounded"></div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Additional sections for Instagram */}
            {!isFacebook && (
                <>
                    <div className="mb-6">
                        <div className="h-5 w-24 bg-slate-200 rounded mb-4"></div>
                        <div className="h-6 w-32 bg-slate-200 rounded mb-4"></div>
                        <div className="h-48 bg-slate-100 rounded w-full"></div>
                    </div>
                    <div className="mb-6">
                        <div className="h-5 w-24 bg-slate-200 rounded mb-4"></div>
                        <div className="h-32 bg-slate-100 rounded w-full"></div>
                    </div>
                </>
            )}
        </div>
    );
};

export const PostHoverSkeleton = () => {
    return (
        <div className="animate-pulse">
            <div className="h-6 w-8 bg-slate-200 rounded mx-auto mb-1"></div>
            <div className="h-3 w-12 bg-slate-100 rounded mx-auto"></div>
        </div>
    );
};

export default PostListSkeleton;
