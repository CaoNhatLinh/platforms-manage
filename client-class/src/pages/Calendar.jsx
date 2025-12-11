import React, { Component } from 'react';
import CalendarGrid from '@/features/planner/components/CalendarGrid';
import { Plus, ChevronDown, Film, Layers, Circle } from 'lucide-react';
import Composer from '@/features/posts/components/Composer';
import { getConnectedAccounts } from '@/features/accounts/services/accountService';
import { withUser } from '@/common/utils/hocs';
class Calendar extends Component {
    constructor(props) {
        super(props);
        this.state = {
            isCreatePostModalOpen: false,
            isStoryComposerOpen: false,
            socialAccounts: [],
            isDropdownOpen: false,
            initialIsReel: false,
            initialIsStory: false,
            initialPost: null,
            initialScheduleDate: null
        };
        this.calendarRef = React.createRef();
        this.dropdownRef = React.createRef();
    }
    componentDidMount() {
        this.fetchPages();
        document.addEventListener('mousedown', this.handleClickOutside);
    }
    componentWillUnmount() {
        document.removeEventListener('mousedown', this.handleClickOutside);
    }
    componentDidUpdate(prevProps) {
        if (prevProps.user !== this.props.user) {
            this.fetchPages();
        }
    }
    handleClickOutside = (event) => {
        if (this.dropdownRef.current && !this.dropdownRef.current.contains(event.target)) {
            this.setState({ isDropdownOpen: false });
        }
    };
    fetchPages = async () => {
        const { user } = this.props;
        if (user) {
            try {
                const socialAccounts = await getConnectedAccounts();
                this.setState({ socialAccounts });
            } catch (error) {
                console.error("Failed to fetch social accounts for composer", error);
            }
        }
    };
    toggleCreatePostModal = (isOpen, isReel = false, scheduleDate = null) => {
        this.setState({
            isCreatePostModalOpen: isOpen,
            initialIsReel: isReel,
            isDropdownOpen: false,
            initialPost: isOpen ? this.state.initialPost : null,
            initialScheduleDate: scheduleDate
        });
        if (!isOpen) {
            this.setState({ initialPost: null, initialScheduleDate: null });
        }
    };
    toggleStoryComposer = (isOpen) => {
        this.setState({
            isStoryComposerOpen: isOpen,
            isDropdownOpen: false
        });
    };
    handleEditPost = (post) => {
        
        const initialPost = {
            ...post,
            socialAccountIds: post.socialAccountIds || (post.account ? [post.account.id] : []),
        };
        this.setState({
            initialPost,
            isCreatePostModalOpen: true,
            initialIsReel: post.isReel || post.type === 'reel' || false
        });
    };
    handlePostCreated = () => {
        this.toggleCreatePostModal(false);
        if (this.calendarRef.current) {
            this.calendarRef.current.fetchPosts();
        }
    };
    handleQuickSchedule = (date, type = 'post') => {
        const scheduleDate = new Date(date);
        scheduleDate.setHours(9, 0, 0, 0);
        const now = new Date();
        if (scheduleDate <= now) {
            scheduleDate.setTime(now.getTime() + 15 * 60 * 1000);
        }
        if (type === 'story') {
            this.setState({
                isStoryComposerOpen: true,
                initialScheduleDate: scheduleDate
            });
        } else if (type === 'reel') {
            this.toggleCreatePostModal(true, true, scheduleDate);
        } else {
            this.toggleCreatePostModal(true, false, scheduleDate);
        }
    };
    render() {
        const { isCreatePostModalOpen, isStoryComposerOpen, socialAccounts, isDropdownOpen, initialIsReel, initialPost, initialScheduleDate } = this.state;
        return (
            <div className="p-6 h-full flex flex-col">
                <div className="mb-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Content Calendar</h1>
                        <p className="text-slate-500">Schedule and manage your social media posts.</p>
                    </div>
                    <div className="relative" ref={this.dropdownRef}>
                        <div className="flex bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm">
                            <button
                                onClick={() => this.toggleCreatePostModal(true)}
                                className="px-4 py-2 text-white flex items-center space-x-2 border-r border-blue-500 font-medium"
                            >
                                <Plus size={20} />
                                <span>Create Post</span>
                            </button>
                            <button
                                onClick={() => this.setState({ isDropdownOpen: !isDropdownOpen })}
                                className="px-2 py-2 text-white hover:bg-blue-800 rounded-r-lg transition-colors"
                            >
                                <ChevronDown size={20} />
                            </button>
                        </div>
                        {isDropdownOpen && (
                            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-slate-100 z-50 py-1 animate-in fade-in zoom-in duration-200">
                                <button
                                    onClick={() => this.toggleCreatePostModal(true)}
                                    className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                                >
                                    <div className="bg-slate-100 p-2 rounded-md text-slate-600">
                                        <Plus size={18} />
                                    </div>
                                    <span className="font-medium">Create post</span>
                                </button>
                                <button
                                    onClick={() => this.toggleStoryComposer(true)}
                                    className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                                >
                                    <div className="bg-slate-100 p-2 rounded-md text-slate-600">
                                        <Circle size={18} />
                                    </div>
                                    <span className="font-medium">Create story</span>
                                </button>
                                <button
                                    onClick={() => this.toggleCreatePostModal(true, true)}
                                    className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                                >
                                    <div className="bg-slate-100 p-2 rounded-md text-slate-600">
                                        <Film size={18} />
                                    </div>
                                    <span className="font-medium">Create reel</span>
                                </button>
                                <div className="border-t border-slate-100 my-1"></div>
                                <button
                                    disabled
                                    className="w-full text-left px-4 py-3 text-sm text-slate-400 hover:bg-slate-50 flex items-center gap-3 cursor-not-allowed transition-colors"
                                >
                                    <div className="bg-slate-100 p-2 rounded-md text-slate-400">
                                        <Layers size={18} />
                                    </div>
                                    <span className="font-medium">Bulk upload reels</span>
                                </button>
                                <button
                                    disabled
                                    className="w-full text-left px-4 py-3 text-sm text-slate-400 hover:bg-slate-50 flex items-center gap-3 cursor-not-allowed transition-colors"
                                >
                                    <div className="bg-slate-100 p-2 rounded-md text-slate-400">
                                        <Film size={18} />
                                    </div>
                                    <span className="font-medium">Post reel across pages</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex-1">
                    <CalendarGrid
                        ref={this.calendarRef}
                        onEditPost={this.handleEditPost}
                        onQuickSchedule={this.handleQuickSchedule}
                    />
                </div>
                {isCreatePostModalOpen && (
                    <Composer
                        socialAccounts={socialAccounts || []}
                        onClose={() => this.toggleCreatePostModal(false)}
                        onPostCreated={this.handlePostCreated}
                        initialIsReel={initialIsReel}
                        initialPost={initialPost}
                        initialScheduleDate={initialScheduleDate}
                    />
                )}
                {isStoryComposerOpen && (
                    <Composer
                        socialAccounts={socialAccounts || []}
                        onClose={() => this.toggleStoryComposer(false)}
                        onPostCreated={this.handlePostCreated}
                        initialIsStory={true}
                        initialScheduleDate={initialScheduleDate}
                    />
                )}

            </div>
        );
    }
}
const EnhancedCalendar = withUser(Calendar);
export default EnhancedCalendar;