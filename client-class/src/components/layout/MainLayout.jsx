import React, { Component } from 'react';
import Sidebar from './Sidebar';
import PostsQueueNotification from '@/components/PostsQueueNotification';
class MainLayout extends Component {
    render() {
        const { onLogout, user, children } = this.props;
        return (
            <div className="flex min-h-screen bg-slate-50">
                <Sidebar onLogout={onLogout} />
                <div className="flex-1 ml-64">
                    <header className="bg-white shadow-sm h-16 flex items-center px-8 justify-between">
                        <h2 className="text-xl font-semibold text-slate-800">Overview</h2>
                        <div className="flex items-center space-x-4">
                            <PostsQueueNotification />
                            <span className="text-sm font-medium text-slate-700">{user?.displayName}</span>
                            {user?.photoURL ? (
                                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-8 h-8 rounded-full" />
                            ) : (
                                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                                    {user?.displayName?.charAt(0).toUpperCase() || 'U'}
                                </div>
                            )}
                        </div>
                    </header>
                    <main className="p-8">
                        {children}
                    </main>
                </div>
            </div>
        );
    }
}
export default MainLayout;
