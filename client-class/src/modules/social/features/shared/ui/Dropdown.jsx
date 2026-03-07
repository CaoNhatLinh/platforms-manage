import React from "react";

class Dropdown extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      internalIsOpen: false,
    };
  }

  handleClose = () => {
    const { isOpen: controlledIsOpen, onClose: controlledOnClose } = this.props;
    const isControlled = controlledIsOpen !== undefined;

    if (isControlled) {
      controlledOnClose?.();
    } else {
      this.setState({ internalIsOpen: false });
    }
  };

  handleToggle = (e) => {
    e.stopPropagation();
    const { isOpen: controlledIsOpen, onOpen } = this.props;
    const isControlled = controlledIsOpen !== undefined;

    if (isControlled) {
      onOpen?.();
    } else {
      this.setState((prev) => ({ internalIsOpen: !prev.internalIsOpen }));
    }
  };

  handleItemClick = (e) => {
    const index = Number(e.currentTarget.dataset.index);
    const { items } = this.props;
    const item = items[index];
    if (!item || item.disabled) return;
    item.onClick?.(e);
    this.handleClose();
  };

  render() {
    const {
      trigger,
      items = [],
      isOpen: controlledIsOpen,
      align = "right",
      className = "",
      width = "w-64",
      position = "bottom",
    } = this.props;

    if (!Array.isArray(items)) {
      console.warn('Dropdown received non-array `items` prop', items);
    }

    const { internalIsOpen } = this.state;
    const isControlled = controlledIsOpen !== undefined;
    const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

    const alignClasses = {
      left: "left-0",
      right: "right-0",
    };

    const positionClasses = {
      top: "bottom-full mb-1",
      bottom: "top-full mt-1",
    };

    return (
      <div className={`relative ${className}`}>
        <div
          className="inline-block cursor-pointer"
          onClick={this.handleToggle}
        >
          {trigger}
        </div>

        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={this.handleClose} />
            <div
              className={`
                            absolute ${alignClasses[align]} ${positionClasses[position]} ${width} bg-[var(--color-surface)] rounded-[var(--radius-lg)]
                            shadow-md border border-[var(--color-border)] z-[100] overflow-hidden
                            animate-in fade-in zoom-in-95 duration-200
                        `}
            >
              <div className="p-1">
                {items.map((item, index) => (
                  <React.Fragment key={index}>
                    {item.divider ? (
                      <div className="h-px bg-[var(--color-border-subtle)] my-1.5 mx-2" />
                    ) : (
                      <button
                        data-index={index}
                        onClick={this.handleItemClick}
                        disabled={item.disabled}
                        className={`
                                                    w-full text-left px-3 py-2 rounded-[var(--radius-md)]
                                                    flex items-center gap-2.5 transition-all group
                                                    ${
                                                      item.disabled
                                                        ? "opacity-50 cursor-not-allowed"
                                                        : "hover:bg-[var(--color-secondary)]"
                                                    }
                                                    ${item.active ? "bg-[var(--color-secondary)] font-semibold" : ""}
                                                `}
                      >
                        {item.icon && (
                          <div
                            className={`
                                                        w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center flex-shrink-0
                                                        ${item.iconBg || "bg-[var(--color-secondary)]"}
                                                        ${item.iconColor || "text-[var(--color-text-secondary)]"}
                                                        ${!item.disabled && "group-hover:text-[var(--color-text-main)]"}
                                                        transition-colors duration-200 border border-[var(--color-border-subtle)]
                                                    `}
                          >
                            {item.icon}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p
                              className={`text-xs ${item.disabled ? "text-[var(--color-text-muted)]" : "text-[var(--color-text-main)]"} ${item.active ? "font-semibold" : "font-medium"}`}
                            >
                              {item.label}
                            </p>
                            {!item.disabled && item.active && (
                              <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
                            )}
                          </div>
                          {item.description && (
                            <p className="text-[10px] text-[var(--color-text-muted)] mt-0.5 truncate">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </button>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }
}

export default Dropdown;
