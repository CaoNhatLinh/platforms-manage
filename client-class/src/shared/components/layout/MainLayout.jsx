import React, { Component } from "react";
import { NavLink } from "react-router-dom";
import {
  HiUsers,
  HiCalendarDays,
  HiArrowRightOnRectangle,
  HiChartBar,
  HiOutlineCog6Tooth,
  HiDocumentText,
  HiFolder,
  HiSparkles,
  HiRectangleStack,
} from "react-icons/hi2";
import PostsQueueNotification from "@/shared/components/feedback/PostsQueueNotification";

class MainLayout extends Component {
  render() {
    const { onLogout, user, children, noPadding } = this.props;

    const navItems = [
      { path: "/posts", icon: HiRectangleStack, label: "Posts" },
      { path: "/calendar", icon: HiCalendarDays, label: "Calendar" },
      { path: "/accounts", icon: HiUsers, label: "Accounts" },
      { path: "/library", icon: HiFolder, label: "Library" },
      { path: "/insights", icon: HiChartBar, label: "Insights" },
      { path: "/settings", icon: HiOutlineCog6Tooth, label: "Settings" },
    ];

    return (
      <div className="flex flex-col min-h-screen font-sans text-slate-900 bg-gray-50">
        {/* Fixed Top Header */}
        <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-gray-200 h-16 transition-all duration-200">
          <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
            {/* Left: Brand & Navigation */}
            <div className="flex items-center gap-8">
              <NavLink
                to="/"
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded-lg shadow-sm">
                  <HiSparkles className="w-4 h-4" />
                </div>
                <span className="hidden sm:block text-sm font-bold text-slate-900 tracking-tight">
                  SocialHub
                </span>
              </NavLink>

              {/* Desktop Navigation */}
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                        isActive
                          ? "bg-gray-100/80 text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-900 hover:bg-gray-50"
                      }`
                    }
                  >
                    <item.icon
                      className={`w-4 h-4 ${({ isActive }) => (isActive ? "text-slate-900" : "text-slate-400")}`}
                    />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Right: Actions & User */}
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-3 border-r border-gray-200 pr-4">
                <PostsQueueNotification />
              </div>

              <div className="flex items-center gap-3 pl-2">
                <div className="hidden lg:flex flex-col items-end">
                  <span className="text-sm font-medium text-slate-900 leading-none">
                    {user?.displayName || "Operator"}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 mt-1 tracking-wide">
                    administrator
                  </span>
                </div>

                <button className="relative group">
                  <div className="w-9 h-9 rounded-full bg-gray-100 overflow-hidden ring-2 ring-transparent group-hover:ring-slate-100 transition-all">
                    <img
                      src={
                        user?.photoURL ||
                        `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.displayName}`
                      }
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></div>
                </button>

                <button
                  onClick={onLogout}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                  title="Logout"
                >
                  <HiArrowRightOnRectangle className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main
          className={`flex-1 flex flex-col ${noPadding ? "" : "p-4 sm:p-6 lg:p-8"}`}
        >
          <div
            className={`flex-1 mx-auto w-full ${noPadding ? "" : "max-w-7xl animate-in fade-in duration-500 slide-in-from-bottom-2"}`}
          >
            {children}
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-200 flex items-center justify-around px-2 z-50 pb-safe">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${
                  isActive
                    ? "text-slate-900"
                    : "text-slate-400 hover:text-slate-600"
                }`
              }
            >
              <item.icon className="w-6 h-6 mb-1" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    );
  }
}

export default MainLayout;
