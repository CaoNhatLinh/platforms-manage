import React, { Component } from "react";
import {
  HiSparkles,
  HiChevronRight,
  HiLanguage,
  HiMiniBars3BottomLeft,
  HiMiniBars3CenterLeft,
  HiArrowsRightLeft, // Rephrase
  HiOutlineHashtag,
} from "react-icons/hi2";

class FloatingAIMenu extends Component {
  constructor(props) {
    super(props);
    this.state = {
      activeSubmenu: null,
    };

    this.menuItems = [
      {
        id: "rephrase",
        label: "Rephrase",
        icon: HiArrowsRightLeft,
        action: () => this.props.onAction("rephrase"),
      },
      {
        id: "tone",
        label: "Change Tone",
        icon: HiSparkles,
        hasSubmenu: true,
        items: [
          { label: "Professional", value: "professional" },
          { label: "Friendly", value: "friendly" },
          { label: "Persuasive", value: "persuasive" },
          { label: "Witty", value: "witty" },
          { label: "Formal", value: "formal" },
          { label: "Casual", value: "casual" },
        ],
      },
      {
        id: "shorten",
        label: "Shorten",
        icon: HiMiniBars3CenterLeft,
        action: () => this.props.onAction("shorten"),
      },
      {
        id: "expand",
        label: "Expand",
        icon: HiMiniBars3BottomLeft,
        action: () => this.props.onAction("expand"),
      },
      {
        id: "translate",
        label: "Translate",
        icon: HiLanguage,
        hasSubmenu: true,
        items: [
          { label: "English", value: "English" },
          { label: "Vietnamese", value: "Vietnamese" },
          { label: "Spanish", value: "Spanish" },
          { label: "Korean", value: "Korean" },
          { label: "Japanese", value: "Japanese" },
          { label: "Chinese", value: "Chinese" },
          { label: "French", value: "French" },
        ],
      },
      {
        id: "hashtag",
        label: "Generate Hashtag",
        icon: HiOutlineHashtag,
        action: () => this.props.onAction("hashtag"),
      },
    ];
  }

  setActiveSubmenu = (menuId) => {
    this.setState({ activeSubmenu: menuId });
  };

  render() {
    const { position, onAction } = this.props;
    const { activeSubmenu } = this.state;

    if (!position) return null;

    return (
      <div
        className="fixed z-50 bg-white rounded-md shadow-xl border border-slate-100 py-1 min-w-[200px] animate-in fade-in zoom-in-95 duration-150"
        style={{
          top: position.y,
          left: position.x,
          transform: "translate(0, 10px)",
        }}
        onMouseLeave={() => this.setActiveSubmenu(null)}
      >
        {this.menuItems.map((item) => (
          <div
            key={item.id}
            className="relative group"
            onMouseEnter={() =>
              this.setActiveSubmenu(item.hasSubmenu ? item.id : null)
            }
          >
            <button
              onClick={item.action}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-indigo-600 flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-2">
                {item.icon && (
                  <item.icon className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" />
                )}
                <span>{item.label}</span>
              </div>
              {item.hasSubmenu && (
                <HiChevronRight className="w-3 h-3 text-slate-400" />
              )}
            </button>

            {/* Submenu */}
            {item.hasSubmenu && activeSubmenu === item.id && (
              <div className="absolute left-full top-0 ml-1 bg-white rounded-md shadow-xl border border-slate-100 py-1 min-w-[160px] animate-in fade-in slide-in-from-left-2 duration-150">
                {item.items.map((subItem) => (
                  <button
                    key={subItem.value}
                    onClick={() => onAction(item.id, subItem.value)}
                    className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
                  >
                    {subItem.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }
}

export default FloatingAIMenu;
