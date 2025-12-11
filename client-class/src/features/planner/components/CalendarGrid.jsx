import React, { Component } from 'react';
import {
    format,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isSameMonth,
    isSameDay,
    addMonths,
    subMonths,
    addWeeks,
    subWeeks,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Loader2, Plus, X, FileText, CircleDashed, Film } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { DndContext, useDraggable, useDroppable, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import CalendarPostCard from './CalendarPostCard';
import PostDetailModal from './PostDetailModal';
import PostHoverPreview from './PostHoverPreview';
import { postsService } from '@/common/services/postsService';
import { calendarService } from '@/common/services/calendarService';
import { postsQueueManager } from '@/common/services/postsQueueManager';
import { CalendarCellSkeleton } from '@/components/Skeleton/PostSkeleton';
const DndContextWrapper = ({ children, onDragStart, onDragEnd }) => {
    const mouseSensor = useSensor(MouseSensor, {
        activationConstraint: {
            distance: 10,
        },
    });
    const touchSensor = useSensor(TouchSensor, {
        activationConstraint: {
            delay: 250,
            tolerance: 5,
        },
    });
    const sensors = useSensors(mouseSensor, touchSensor);
    return (
        <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
            {children}
        </DndContext>
    );
};
const DraggablePost = ({ post, onClick, onHover }) => {
    const isDraggable = !post.status || post.status === 'scheduled';
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: post.id,
        data: post,
        disabled: !isDraggable
    });
    const style = {
        opacity: isDragging ? 0.5 : 1,
        touchAction: 'none'
    };
    return (
        <div
            ref={setNodeRef}
            style={style}
            {...(isDraggable ? listeners : {})}
            {...attributes}
        >
            <CalendarPostCard
                post={post}
                onClick={onClick}
                onHover={onHover}
            />
        </div>
    );
};
const QuickScheduleDropdown = ({ isOpen, onClose, onSelect }) => {
    const dropdownRef = React.useRef(null);
    React.useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                onClose();
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, onClose]);
    if (!isOpen) return null;
    const menuItems = [
        { id: 'post', label: 'Schedule post', Icon: FileText },
        { id: 'story', label: 'Schedule story', Icon: CircleDashed },
        { id: 'reel', label: 'Create reel', Icon: Film },
    ];
    return (
        <div
            ref={dropdownRef}
            className="absolute top-full right-0 mt-1 bg-white rounded-lg shadow-xl border border-slate-200 py-1 z-50 min-w-[160px]"
            onClick={(e) => e.stopPropagation()}
        >
            {menuItems.map((item) => (
                <button
                    key={item.id}
                    onClick={() => {
                        onSelect(item.id);
                        onClose();
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors"
                >
                    <item.Icon className="w-4 h-4 text-slate-500" />
                    {item.label}
                </button>
            ))}
        </div>
    );
};
const DroppableDay = ({ day, children, isCurrentMonth, isFutureDay, onQuickSchedule }) => {
    const { setNodeRef, isOver } = useDroppable({
        id: day.toISOString(),
        data: { date: day }
    });
    const [isHovered, setIsHovered] = React.useState(false);
    const [showDropdown, setShowDropdown] = React.useState(false);
    const handleOverlayClick = (e) => {
        e.stopPropagation();
        onQuickSchedule && onQuickSchedule(day, 'post');
    };
    const handlePlusClick = (e) => {
        e.stopPropagation();
        setShowDropdown(!showDropdown);
    };
    const handleSelectType = (type) => {
        onQuickSchedule && onQuickSchedule(day, type);
        setShowDropdown(false);
    };
    const style = {
        backgroundColor: isOver ? '#E3F2FD' : undefined,
    };
    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`bg-white p-2 flex flex-col transition-colors relative ${!isCurrentMonth ? 'bg-slate-50/50' : ''}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => { setIsHovered(false); setShowDropdown(false); }}
        >
            {isFutureDay && isHovered && (
                <div
                    className="absolute inset-0 bg-blue-50/60 cursor-pointer z-0 transition-all"
                    onClick={handleOverlayClick}
                />
            )}
            <div className="relative z-10">
                {typeof children === 'function'
                    ? children({
                        isHovered,
                        isFutureDay,
                        showDropdown,
                        onPlusClick: handlePlusClick,
                        onSelectType: handleSelectType,
                        onCloseDropdown: () => setShowDropdown(false)
                    })
                    : children}
            </div>
        </div>
    );
};
class CalendarGrid extends Component {
    constructor(props) {
        super(props);
        this.state = {
            currentDate: new Date(),
            selectedPost: null,
            posts: [],
            viewMoreDate: null,
            hoveredPost: null,
            hoverPosition: { x: 0, y: 0 },
            postDetailsCache: {},
            loadingPostDetails: false,
            activeDragPost: null,
            viewMode: 'month',
            loadedPeriods: new Set(),
            isLoadingPeriod: false
        };
        this.hoverTimeout = null;
    }
    componentDidMount() {
        this.loadPostsForCurrentPeriod();
    }
    fetchPosts = () => {
        const periodKey = this.getPeriodKey(this.state.currentDate);
        this.setState(prevState => ({
            loadedPeriods: new Set([...prevState.loadedPeriods].filter(m => m !== periodKey))
        }), () => {
            this.loadPostsForCurrentPeriod();
        });
    };
    getPeriodKey = (date) => {
        const { viewMode } = this.state;
        if (viewMode === 'week') {
            const weekStart = startOfWeek(date);
            return `week-${format(weekStart, 'yyyy-MM-dd')}`;
        }
        return `month-${format(date, 'yyyy-MM')}`;
    };
    setViewMode = (mode) => {
        this.setState({ viewMode: mode }, () => {
            this.loadPostsForCurrentPeriod();
        });
    };
    loadPostsForCurrentPeriod = async () => {
        const { viewMode } = this.state;
        if (viewMode === 'week') {
            await this.loadPostsForCurrentWeek();
        } else {
            await this.loadPostsForCurrentMonth();
        }
    };
    getMonthKey = (date) => {
        return format(date, 'yyyy-MM');
    };
    getWeekKey = (date) => {
        const weekStart = startOfWeek(date);
        return format(weekStart, 'yyyy-MM-dd');
    };
    loadPostsForCurrentWeek = async () => {
        const { currentDate, loadedPeriods, isLoadingPeriod } = this.state;
        const weekKey = `week-${this.getWeekKey(currentDate)}`;
        if (loadedPeriods.has(weekKey) || isLoadingPeriod) {
            return;
        }
        this.setState(prevState => ({
            isLoadingPeriod: true,
            loadedPeriods: new Set([...prevState.loadedPeriods, weekKey])
        }));
        try {
            const weekStart = startOfWeek(currentDate);
            const weekEnd = endOfWeek(currentDate);
            const month = currentDate.getMonth() + 1;
            const year = currentDate.getFullYear();


            const { events } = await calendarService.getCalendarEvents(month, year, {
                includePublished: true,
                includeScheduled: true
            });


            const weekEvents = events.filter(event => {
                const eventDate = new Date(event.scheduledTime || event.publishedAt);
                return eventDate >= weekStart && eventDate <= weekEnd;
            });


            const postsFromEvents = weekEvents.map(event => ({
                id: event.id,
                content: event.title || '',
                type: event.type,
                status: event.status,
                platform: event.platform?.[0] || 'facebook',
                platforms: event.platform,
                scheduledTime: event.scheduledTime,
                createdAt: event.publishedAt || event.scheduledTime,
                // Media mới: ưu tiên media array
                media: event.media,
                permalink: event.permalink,
                sharedLink: event.sharedLink,
                // Backward compatible
                thumbnailUrl: event.thumbnailUrl,
                mediaUrl: event.thumbnailUrl,
                mediaUrls: event.mediaUrls || [],
                mediaType: event.mediaType,
                isReel: event.type === 'reel',
                isStory: event.type === 'story'
            }));

            this.setState(prevState => {
                const postsOutsideRange = prevState.posts.filter(p => {
                    const postDate = new Date(p.scheduledTime || p.createdAt);
                    return postDate < weekStart || postDate > weekEnd;
                });
                return {
                    posts: [...postsOutsideRange, ...postsFromEvents],
                    isLoadingPeriod: false
                };
            });
        } catch (error) {
            console.error("Failed to fetch posts for week", error);
            toast.error("Failed to load calendar events");
            this.setState(prevState => ({
                isLoadingPeriod: false,
                loadedPeriods: new Set([...prevState.loadedPeriods].filter(k => k !== weekKey))
            }));
        }
    };
    loadPostsForCurrentMonth = async () => {
        const { currentDate, loadedPeriods, isLoadingPeriod } = this.state;
        const monthKey = `month-${this.getMonthKey(currentDate)}`;
        if (loadedPeriods.has(monthKey) || isLoadingPeriod) {
            return;
        }
        this.setState(prevState => ({
            isLoadingPeriod: true,
            loadedPeriods: new Set([...prevState.loadedPeriods, monthKey])
        }));
        try {
            const monthStart = startOfMonth(currentDate);
            const monthEnd = endOfMonth(currentDate);
            const month = currentDate.getMonth() + 1;
            const year = currentDate.getFullYear();


            const { events } = await calendarService.getCalendarEvents(month, year, {
                includePublished: true,
                includeScheduled: true
            });


            const postsFromEvents = events.map(event => ({
                id: event.id,
                content: event.title || '',
                type: event.type,
                status: event.status,
                platform: event.platform?.[0] || 'facebook',
                platforms: event.platform,
                scheduledTime: event.scheduledTime,
                createdAt: event.publishedAt || event.scheduledTime,
                // Media mới: ưu tiên media array
                media: event.media,
                permalink: event.permalink,
                sharedLink: event.sharedLink,
                // Backward compatible
                thumbnailUrl: event.thumbnailUrl,
                mediaUrl: event.thumbnailUrl,
                mediaUrls: event.mediaUrls || [],
                mediaType: event.mediaType,
                isReel: event.type === 'reel',
                isStory: event.type === 'story',
                account: event.account,
                accountName: event.accountName || event.account?.name
            }));

            this.setState(prevState => {

                const postsOutsideRange = prevState.posts.filter(p => {
                    const postDate = new Date(p.scheduledTime || p.createdAt);
                    return postDate < monthStart || postDate > monthEnd;
                });
                return {
                    posts: [...postsOutsideRange, ...postsFromEvents],
                    isLoadingPeriod: false
                };
            });
        } catch (error) {
            console.error("Failed to fetch posts for month", error);
            toast.error("Failed to load calendar events");
            this.setState(prevState => ({
                isLoadingPeriod: false,
                loadedPeriods: new Set([...prevState.loadedPeriods].filter(k => k !== monthKey))
            }));
        }
    };
    next = () => {
        const { viewMode } = this.state;
        if (viewMode === 'week') {
            this.setState(
                prevState => ({ currentDate: addWeeks(prevState.currentDate, 1) }),
                () => this.loadPostsForCurrentPeriod()
            );
        } else {
            this.setState(
                prevState => ({ currentDate: addMonths(prevState.currentDate, 1) }),
                () => this.loadPostsForCurrentPeriod()
            );
        }
    };
    prev = () => {
        const { viewMode } = this.state;
        if (viewMode === 'week') {
            this.setState(
                prevState => ({ currentDate: subWeeks(prevState.currentDate, 1) }),
                () => this.loadPostsForCurrentPeriod()
            );
        } else {
            this.setState(
                prevState => ({ currentDate: subMonths(prevState.currentDate, 1) }),
                () => this.loadPostsForCurrentPeriod()
            );
        }
    };
    goToToday = () => {
        this.setState(
            { currentDate: new Date() },
            () => this.loadPostsForCurrentPeriod()
        );
    };
    getPostsForDay = (day) => {
        return this.state.posts.filter(post => {
            const postDate = new Date(post.scheduledTime || post.createdAt);
            return postDate && isSameDay(postDate, day);
        });
    };
    handleDeletePost = async (postId, post) => {

        const isScheduled = post?.status === 'scheduled' || post?.status === 'SCHEDULED';
        if (!isScheduled) {
            toast.error('Cannot delete published posts. Please delete directly on the platform.');
            return;
        }
        if (window.confirm('Are you sure you want to delete this scheduled post?')) {
            try {
                await postsService.deleteScheduledPost(postId);
                toast.success('Post deleted successfully');

                this.setState(
                    prev => ({ loadedPeriods: new Set([...prev.loadedPeriods].filter(m => m !== this.getPeriodKey(this.state.currentDate))) }),
                    () => this.loadPostsForCurrentPeriod()
                );
            } catch (error) {
                console.error("Failed to delete post", error);
                toast.error("Failed to delete post");
            }
        }
    };
    setSelectedPost = (post) => {
        this.setState({ selectedPost: post });
    };
    setViewMoreDate = (date) => {
        this.setState({ viewMoreDate: date });
    };
    handlePostHover = async (post, event) => {
        if (this.hoverTimeout) {
            clearTimeout(this.hoverTimeout);
        }
        if (!post) {
            this.setState({ hoveredPost: null });
            return;
        }
        const rect = event?.currentTarget?.getBoundingClientRect();
        if (rect) {
            this.setState({
                hoverPosition: { x: rect.right, y: rect.top }
            });
        }
        this.hoverTimeout = setTimeout(async () => {
            if (this.state.postDetailsCache[post.id]) {
                this.setState({
                    hoveredPost: post,
                    loadingPostDetails: false
                });
                return;
            }
            this.setState({
                hoveredPost: post,
                loadingPostDetails: true
            });
            try {
                const engagement = await postsService.getPostEngagement(post.id);
                this.setState(prevState => ({
                    postDetailsCache: {
                        ...prevState.postDetailsCache,
                        [post.id]: { ...post, engagement }
                    },
                    loadingPostDetails: false
                }));
            } catch (error) {
                console.error('Failed to fetch post engagement:', error);
                this.setState({ loadingPostDetails: false });
            }
        }, 1500);
    };
    handlePostClick = (post) => {
        this.setState({ hoveredPost: null });
        if (this.hoverTimeout) {
            clearTimeout(this.hoverTimeout);
        }
        this.setSelectedPost(post);
    };
    componentWillUnmount() {
        if (this.hoverTimeout) {
            clearTimeout(this.hoverTimeout);
        }
    }
    handleDragStart = (event) => {
        const { active } = event;
        this.setState({ activeDragPost: active.data.current });
    };
    handleDragEnd = async (event) => {
        const { active, over } = event;
        this.setState({ activeDragPost: null });
        if (!over) return;
        const post = active.data.current;
        const targetDate = new Date(over.id);
        const originalDate = new Date(post.scheduledTime || post.createdAt);
        const newScheduledTime = new Date(targetDate);
        newScheduledTime.setHours(originalDate.getHours(), originalDate.getMinutes(), 0, 0);
        const now = new Date();
        const minTime = new Date(now.getTime() + 10 * 60 * 1000);
        if (newScheduledTime < minTime) {
            toast.error('Scheduled time must be at least 10 minutes from now');
            return;
        }
        const oldPosts = [...this.state.posts];
        const updatedPost = { ...post, scheduledTime: newScheduledTime.toISOString() };
        this.setState(prevState => ({
            posts: prevState.posts.map(p => p.id === post.id ? updatedPost : p)
        }));
        try {
            await postsService.updatePostSchedule(post.id, newScheduledTime.toISOString());
            toast.success(`Rescheduled to ${format(newScheduledTime, 'MMM d, h:mm a')}`);
        } catch (error) {
            console.error('Reschedule failed:', error);
            toast.error(error.response?.data?.message || 'Failed to reschedule post');
            this.setState({ posts: oldPosts });
        }
    };
    render() {
        const { currentDate, selectedPost, viewMoreDate, hoveredPost, hoverPosition, postDetailsCache, loadingPostDetails, activeDragPost, viewMode, isLoadingPeriod } = this.state;
        const monthStart = startOfMonth(currentDate);
        const monthEnd = endOfMonth(monthStart);
        let calendarDays;
        if (viewMode === 'week') {
            const weekStart = startOfWeek(currentDate);
            const weekEnd = endOfWeek(currentDate);
            calendarDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
        } else {
            const startDate = startOfWeek(monthStart);
            const endDate = endOfWeek(monthEnd);
            calendarDays = eachDayOfInterval({ start: startDate, end: endDate });
        }
        const headerText = viewMode === 'week'
            ? `${format(startOfWeek(currentDate), 'MMM d')} - ${format(endOfWeek(currentDate), 'MMM d, yyyy')}`
            : format(currentDate, 'MMMM yyyy');
        return (
            <DndContextWrapper
                onDragStart={this.handleDragStart}
                onDragEnd={this.handleDragEnd}
            >
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-140px)]">
                    <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-white">
                        <div className="flex items-center gap-4">
                            <h2 className="text-xl font-bold text-slate-800 min-w-[200px]">
                                {headerText}
                            </h2>
                            <div className="flex items-center bg-slate-100 rounded-lg p-1">
                                <button onClick={this.prev} className="p-1 hover:bg-white rounded-md shadow-sm transition-all text-slate-600">
                                    <ChevronLeft size={20} />
                                </button>
                                <button onClick={this.goToToday} className="px-3 py-1 text-sm font-medium text-slate-600 hover:text-slate-900">
                                    Today
                                </button>
                                <button onClick={this.next} className="p-1 hover:bg-white rounded-md shadow-sm transition-all text-slate-600">
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>
                        <div className="flex items-center bg-slate-100 rounded-lg p-1">
                            <button
                                onClick={() => this.setViewMode('month')}
                                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${viewMode === 'month'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                Month
                            </button>
                            <button
                                onClick={() => this.setViewMode('week')}
                                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${viewMode === 'week'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                Week
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                            <div key={day} className="py-3 text-center text-sm font-semibold text-slate-500 uppercase tracking-wider">
                                {day}
                            </div>
                        ))}
                    </div>
                    <div className="flex-1 bg-slate-100 overflow-y-auto">
                        <div
                            className="grid grid-cols-7 gap-px"
                            style={{
                                display: 'grid',
                                gridAutoRows: viewMode === 'week' ? '1fr' : 'minmax(120px, auto)',
                                minHeight: viewMode === 'week' ? '100%' : 'auto'
                            }}
                        >
                            {isLoadingPeriod ? (
                                calendarDays.map((day) => (
                                    <CalendarCellSkeleton key={day.toString()} />
                                ))
                            ) : (
                                calendarDays.map((day) => {
                                    const dayPosts = this.getPostsForDay(day);
                                    const isCurrentMonth = isSameMonth(day, monthStart);
                                    const isToday = isSameDay(day, new Date());
                                    const visiblePosts = dayPosts.slice(0, 3);
                                    const remainingCount = dayPosts.length - 3;
                                    const today = new Date();
                                    today.setHours(0, 0, 0, 0);
                                    const isFutureDay = day >= today;
                                    return (
                                        <DroppableDay
                                            key={day.toString()}
                                            day={day}
                                            isCurrentMonth={isCurrentMonth}
                                            isFutureDay={isFutureDay}
                                            onQuickSchedule={this.props.onQuickSchedule}
                                        >
                                            {({ isHovered, isFutureDay: isFuture, showDropdown, onPlusClick, onSelectType, onCloseDropdown }) => (
                                                <>
                                                    <div className="flex items-center justify-between mb-2 flex-shrink-0">
                                                        <span
                                                            className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${isToday
                                                                ? 'bg-blue-600 text-white'
                                                                : isCurrentMonth ? 'text-slate-700' : 'text-slate-400'
                                                                }`}
                                                        >
                                                            {format(day, 'd')}
                                                        </span>
                                                        {isFuture && isHovered ? (
                                                            <div className="relative">
                                                                <button
                                                                    onClick={onPlusClick}
                                                                    className="w-6 h-6 rounded bg-slate-100 border border-slate-300 text-slate-600 flex items-center justify-center hover:bg-slate-200 hover:border-slate-400 transition-all"
                                                                >
                                                                    <Plus size={14} />
                                                                </button>
                                                                <QuickScheduleDropdown
                                                                    isOpen={showDropdown}
                                                                    onClose={onCloseDropdown}
                                                                    onSelect={onSelectType}
                                                                />
                                                            </div>
                                                        ) : dayPosts.length > 0 ? (
                                                            <span className="text-xs text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-full">
                                                                {dayPosts.length}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                    <div className="flex-1 flex flex-col gap-1">
                                                        {visiblePosts.map(post => (
                                                            <DraggablePost
                                                                key={post.id}
                                                                post={post}
                                                                onClick={this.handlePostClick}
                                                                onHover={this.handlePostHover}
                                                            />
                                                        ))}
                                                        {remainingCount > 0 && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    this.setViewMoreDate(day);
                                                                }}
                                                                className="w-full text-left text-xs text-blue-600 hover:text-blue-700 font-semibold py-1.5 px-2 hover:bg-blue-50 rounded transition-colors mt-auto"
                                                            >
                                                                +{remainingCount} more
                                                            </button>
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                        </DroppableDay>
                                    );
                                })
                            )}
                        </div>
                    </div>
                    <PostDetailModal
                        post={selectedPost}
                        isOpen={!!selectedPost}
                        onClose={() => this.setSelectedPost(null)}
                        onEdit={(post) => {
                            this.setSelectedPost(null);
                            this.props.onEditPost && this.props.onEditPost(post);
                        }}
                        onDuplicate={(post) => {
                            this.setSelectedPost(null);
                            const duplicatedPost = { ...post, id: undefined, status: undefined };
                            this.props.onEditPost && this.props.onEditPost(duplicatedPost);
                        }}
                        onDelete={async (post) => {
                            const isScheduled = post?.status === 'scheduled' || post?.status === 'SCHEDULED';
                            if (!isScheduled) {
                                toast.error('Cannot delete published posts. Please delete directly on the platform.');
                                return;
                            }

                            this.setState({ selectedPost: null });

                            const postTitle = post.content?.substring(0, 30) || 'Scheduled post';
                            postsQueueManager.addDeleteToQueue(post.id, postTitle);

                            this.setState(prev => ({
                                posts: prev.posts.filter(p => p.id !== post.id)
                            }));
                        }}
                    />
                    {viewMoreDate && (
                        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => this.setViewMoreDate(null)}>
                            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                                    <h3 className="text-lg font-bold text-slate-900">
                                        {format(viewMoreDate, 'MMMM d, yyyy')} - {this.getPostsForDay(viewMoreDate).length} Posts
                                    </h3>
                                    <button
                                        onClick={() => this.setViewMoreDate(null)}
                                        className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>
                                <div className="p-4 overflow-y-auto flex-1 space-y-2">
                                    {this.getPostsForDay(viewMoreDate).map(post => (
                                        <div key={post.id} className="border border-slate-200 rounded-lg hover:border-blue-300 transition-colors">
                                            <CalendarPostCard
                                                post={post}
                                                onClick={(p) => {
                                                    this.setViewMoreDate(null);
                                                    this.handlePostClick(p);
                                                }}
                                                onHover={this.handlePostHover}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                    {hoveredPost && !activeDragPost && (
                        <PostHoverPreview
                            post={hoveredPost}
                            details={postDetailsCache[hoveredPost.id]}
                            isLoading={loadingPostDetails}
                            position={hoverPosition}
                        />
                    )}
                    <DragOverlay>
                        {activeDragPost ? (
                            <div className="opacity-80 rotate-2 scale-105">
                                <CalendarPostCard post={activeDragPost} />
                            </div>
                        ) : null}
                    </DragOverlay>
                </div>
            </DndContextWrapper>
        );
    }
}
export default CalendarGrid;