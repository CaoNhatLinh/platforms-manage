import React, { Component } from 'react';
import { NavLink } from 'react-router-dom';
import { Users, Calendar, LogOut, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
class Sidebar extends Component {
    constructor(props) {
        super(props);
        this.state = {
            isCollapsed: false,
        };
    }
    toggleCollapse = () => {
        this.setState({ isCollapsed: !this.state.isCollapsed });
    };
    render() {
        const { onLogout } = this.props;
        const { isCollapsed } = this.state;
        const navItems = [
            { path: '/accounts', icon: Users, label: 'Accounts' },
            { path: '/calendar', icon: Calendar, label: 'Calendar' },
            { path: '/ai-settings', icon: Sparkles, label: 'AI Settings' },
        ];
        return (
            <div className={`h-screen ${isCollapsed ? 'w-16' : 'w-64'} bg-white text-gray-800 flex flex-col fixed left-0 top-0 border-r border-gray-200 transition-all duration-300 shadow-lg`}>
                <div className={`p-4 mb-2 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
                    {!isCollapsed && <h1 className="text-2xl font-bold text-blue-600 tracking-tight">Skipli</h1>}
                    <button
                        onClick={this.toggleCollapse}
                        className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                    >
                        {isCollapsed ? <ChevronRight size={20} className="text-gray-600" /> : <ChevronLeft size={20} className="text-gray-600" />}
                    </button>
                </div>
                <nav className="flex-1 px-2 space-y-2">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `flex items-center ${isCollapsed ? 'justify-center' : 'space-x-3'} px-4 py-3 rounded-xl transition-all duration-200 font-medium ${isActive
                                    ? 'bg-blue-500 text-white shadow-md'
                                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                }`
                            }
                            title={isCollapsed ? item.label : ''}
                        >
                            <item.icon size={20} strokeWidth={2} />
                            {!isCollapsed && <span>{item.label}</span>}
                        </NavLink>
                    ))}
                </nav>
                <div className="p-2 border-t border-gray-200">
                    <button
                        onClick={onLogout}
                        className={`flex items-center ${isCollapsed ? 'justify-center' : 'space-x-3'} px-4 py-3 w-full text-gray-600 hover:bg-red-100 hover:text-red-600 rounded-xl transition-colors font-medium`}
                        title={isCollapsed ? 'Logout' : ''}
                    >
                        <LogOut size={20} strokeWidth={2} />
                        {!isCollapsed && <span>Logout</span>}
                    </button>
                </div>
            </div>
        );
    }
}
export default Sidebar;
