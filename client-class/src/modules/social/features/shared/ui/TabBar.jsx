import React from 'react';

import { cn } from '../../../utils/uiUtils';

/**
 * Shared TabBar component for consistent tab switching UI.
 *
 * Props:
 * - tabs: Array<{ id: string, label: string, icon?: Component, count?: number }>
 * - activeTab: string (current tab id)
 * - onTabChange: (tabId: string) => void
 * - variant: 'pill' | 'underline' | 'segmented' (default: 'pill')
 * - size: 'sm' | 'md' (default: 'md')
 * - className: extra classes on the wrapper
 * - fullWidth: boolean (default: true) — each tab takes equal width
 */
class TabBar extends React.PureComponent {
  handleClick = (e) => {
    const tabId = e.currentTarget.dataset.tabId;
    if (tabId && this.props.onTabChange) {
      this.props.onTabChange(tabId);
    }
  };

  render() {
    const {
      tabs,
      activeTab,
      variant = 'pill',
      size = 'md',
      className,
      fullWidth = true,
    } = this.props;

    if (!tabs || tabs.length === 0) return null;

    const wrapperVariants = {
      pill: 'bg-slate-50 p-1 rounded-lg border border-gray-200',
      underline: 'border-b border-slate-200',
      segmented: 'bg-slate-100 p-0.5 rounded-lg',
    };

    const sizeClasses = {
      sm: 'py-1 text-xs',
      md: 'py-1.5 text-xs',
    };

    return (
      <div className={cn('flex', wrapperVariants[variant], className)}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          const activeClasses = {
            pill: isActive
              ? 'bg-black text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-900 hover:bg-white',
            underline: isActive
              ? 'text-slate-900 border-b-2 border-slate-900 -mb-px'
              : 'text-slate-400 hover:text-slate-600',
            segmented: isActive
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-500 hover:text-slate-700',
          };

          return (
            <button
              key={tab.id}
              data-tab-id={tab.id}
              onClick={this.handleClick}
              className={cn(
                'font-medium rounded-md transition-all flex items-center justify-center gap-1.5',
                fullWidth && 'flex-1',
                !fullWidth && 'px-3',
                sizeClasses[size],
                activeClasses[variant],
              )}
            >
              {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
              <span>{tab.label}</span>
              {tab.count != null && (
                <span
                  className={cn(
                    'ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none',
                    isActive
                      ? 'bg-white/20 text-current'
                      : 'bg-slate-200 text-slate-500',
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }
}

export default TabBar;
