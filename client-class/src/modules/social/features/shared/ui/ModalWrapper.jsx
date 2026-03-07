import React from 'react';

import { HiXMark } from 'react-icons/hi2';

import { cn } from '../../../utils/uiUtils';

/**
 * Z-index tiers for consistent modal stacking.
 * Use these instead of arbitrary z-index values.
 */
export const MODAL_Z = {
  /** Standard modals, dialogs */
  DEFAULT: 'z-50',
  /** Modals above other modals (e.g. confirm over edit) */
  HIGH: 'z-[200]',
  /** Topmost layer (e.g. lightbox, fullscreen editors) */
  TOP: 'z-[2000]',
  /** Absolute top (e.g. caption template portaled to body) */
  OVERLAY: 'z-[9999]',
};

/**
 * Shared modal wrapper providing consistent backdrop, centering, animation,
 * close-on-backdrop, and Escape key handling.
 *
 * Props:
 * - isOpen: boolean
 * - onClose: () => void
 * - children: modal content
 * - zIndex: one of MODAL_Z keys or custom className (default: MODAL_Z.DEFAULT)
 * - size: 'sm' | 'md' | 'lg' | 'xl' | 'full' (default: 'md')
 * - backdrop: 'dark' | 'blur' | 'none' (default: 'dark')
 * - showCloseButton: boolean (default: true)
 * - title: optional header title string
 * - className: extra classes on the card
 * - closeOnBackdrop: boolean (default: true)
 */
class ModalWrapper extends React.PureComponent {
  componentDidMount() {
    document.addEventListener('keydown', this.handleKeyDown);
  }

  componentWillUnmount() {
    document.removeEventListener('keydown', this.handleKeyDown);
  }

  handleKeyDown = (e) => {
    if (e.key === 'Escape' && this.props.isOpen && this.props.onClose) {
      this.props.onClose();
    }
  };

  handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      const { closeOnBackdrop = true, onClose } = this.props;
      if (closeOnBackdrop && onClose) onClose();
    }
  };

  render() {
    const {
      isOpen,
      onClose,
      children,
      zIndex = MODAL_Z.DEFAULT,
      size = 'md',
      backdrop = 'dark',
      showCloseButton = true,
      title,
      className,
    } = this.props;

    if (!isOpen) return null;

    const sizeClasses = {
      sm: 'max-w-sm',
      md: 'max-w-lg',
      lg: 'max-w-2xl',
      xl: 'max-w-4xl',
      full: 'max-w-[95vw] max-h-[95vh]',
    };

    const backdropClasses = {
      dark: 'bg-black/50',
      blur: 'bg-black/40 backdrop-blur-sm',
      none: '',
    };

    return (
      <div
        className={cn(
          'fixed inset-0 flex items-center justify-center',
          zIndex,
          backdropClasses[backdrop] || backdropClasses.dark,
          'animate-in fade-in duration-200',
        )}
        onClick={this.handleBackdropClick}
      >
        <div
          className={cn(
            'bg-white rounded-xl shadow-lg w-full mx-4 animate-in zoom-in-95 duration-300 border border-slate-200 overflow-hidden',
            sizeClasses[size] || sizeClasses.md,
            className,
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {(title || showCloseButton) && (
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              {title && (
                <h2 className="text-sm font-semibold text-slate-900">
                  {title}
                </h2>
              )}
              {!title && <div />}
              {showCloseButton && onClose && (
                <button
                  onClick={onClose}
                  className="p-1 text-slate-400 hover:text-slate-900 transition-colors rounded-md hover:bg-slate-100"
                >
                  <HiXMark className="w-5 h-5" />
                </button>
              )}
            </div>
          )}
          {children}
        </div>
      </div>
    );
  }
}

export default ModalWrapper;
