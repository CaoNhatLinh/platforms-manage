"use client";

import { useEffect, useRef, useState } from "react";

import {
  HiArrowPath,
  HiBolt,
  HiChatBubbleBottomCenterText,
  HiCheckCircle,
  HiChevronRight,
  HiPlus,
  HiXCircle,
} from "react-icons/hi2";

const KEY_ARROW_DOWN = "ArrowDown";
const KEY_ARROW_UP = "ArrowUp";
const KEY_ENTER = "Enter";
const KEY_ESCAPE = "Escape";

const CATEGORY_CONFIG = {
  general: {
    bg: "bg-slate-50",
    color: "text-slate-600",
    icon: HiChatBubbleBottomCenterText,
    label: "General",
  },
  approve: {
    bg: "bg-emerald-50",
    color: "text-emerald-600",
    icon: HiCheckCircle,
    label: "Approve",
  },
  reject: {
    bg: "bg-rose-50",
    color: "text-rose-600",
    icon: HiXCircle,
    label: "Reject",
  },
  revision: {
    bg: "bg-blue-50",
    color: "text-blue-600",
    icon: HiArrowPath,
    label: "Request Revision",
  },
};

const DEFAULT_TEMPLATES = [
  {
    category: "approve",
    emoji: "✅",
    text: "Looks good to me! ✓",
    title: "LGTM",
  },
  {
    category: "approve",
    emoji: "🎉",
    text: "Great work! Content is ready to publish.",
    title: "Great work",
  },
  {
    category: "approve",
    emoji: "👍",
    text: "Approved! Minor suggestion: ",
    title: "Approved",
  },
  {
    category: "reject",
    emoji: "⚠️",
    text: "Does not follow brand guidelines. Please review and resubmit.",
    title: "Brand guideline",
  },
  {
    category: "reject",
    emoji: "❌",
    text: "Content quality does not meet standards. Please improve and resubmit.",
    title: "Quality issue",
  },
  {
    category: "revision",
    emoji: "✏️",
    text: "Please fix the typo in the caption.",
    title: "Fix typo",
  },
  {
    category: "revision",
    emoji: "🖼️",
    text: "Please use a different image that better represents our brand.",
    title: "Change image",
  },
  {
    category: "revision",
    emoji: "#️⃣",
    text: "Please update hashtags to include our campaign tags.",
    title: "Update hashtags",
  },
  {
    category: "revision",
    emoji: "📝",
    text: "Caption is too long. Please shorten.",
    title: "Shorten caption",
  },
  {
    category: "revision",
    emoji: "📣",
    text: "Please add a call-to-action at the end.",
    title: "Add CTA",
  },
  {
    category: "general",
    emoji: "❓",
    text: "Can you clarify: ",
    title: "Question",
  },
  {
    category: "general",
    emoji: "👀",
    text: "I'm reviewing this now.",
    title: "On it",
  },
  {
    category: "general",
    emoji: "⏳",
    text: "I need more time to review this.",
    title: "Need time",
  },
];

const getFilteredTemplates = (category, customTemplates) => {
  const allTemplates = [...DEFAULT_TEMPLATES, ...customTemplates];
  if (!category) return allTemplates;
  return allTemplates.filter((t) => t.category === category);
};

const getCategoryClasses = (isActive, bg, color) => {
  const baseClasses =
    "flex items-center gap-1 px-2 py-1.5 rounded-md text-[10px] font-bold transition-all flex-shrink-0 whitespace-nowrap";
  const activeClasses = `${bg} ${color} ring-1 ring-current/20 shadow-sm`;
  const inactiveClasses =
    "text-slate-500 hover:bg-slate-50 hover:text-slate-600";
  return `${baseClasses} ${isActive ? activeClasses : inactiveClasses}`;
};

const getButtonClasses = (isOpen) => {
  const baseClasses =
    "p-2 rounded-lg transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed";
  const activeClasses = "bg-indigo-100 text-indigo-600";
  const inactiveClasses =
    "text-slate-400 hover:bg-slate-100 hover:text-slate-600";
  return `${baseClasses} ${isOpen ? activeClasses : inactiveClasses}`;
};

const getTemplateItemClasses = (isSelected) => {
  const baseClasses =
    "w-full px-3 py-2.5 flex items-start gap-3 text-left transition-colors";
  return `${baseClasses} ${isSelected ? "bg-indigo-50" : "hover:bg-slate-50"}`;
};

const QuickReplyMenu = ({ disabled = false, onSelect }) => {
  const [activeCategory, setActiveCategory] = useState(null);
  const [customTemplates] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const menuRef = useRef(null);
  const templates = getFilteredTemplates(activeCategory, customTemplates);

  const closeMenu = () => {
    setIsOpen(false);
    setActiveCategory(null);
    setSelectedIndex(-1);
  };

  const handleSelect = (template) => {
    if (onSelect) {
      onSelect(template.text, template);
    }
    closeMenu();
  };

  const handleCategoryClick = (category) => {
    setActiveCategory(activeCategory === category ? null : category);
    setSelectedIndex(-1);
  };

  const handleCategoryClickFromData = (e) => {
    const category = e.currentTarget.dataset.category;
    if (category) handleCategoryClick(category);
  };

  const handleSelectFromData = (e) => {
    const index = Number(e.currentTarget.dataset.index);
    if (!isNaN(index) && templates[index]) {
      handleSelect(templates[index]);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        closeMenu();
      }
    };

    const handleKeyDown = (e) => {
      if (!isOpen) return;

      switch (e.key) {
        case KEY_ARROW_DOWN:
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, templates.length - 1));
          break;
        case KEY_ARROW_UP:
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case KEY_ENTER:
          e.preventDefault();
          if (selectedIndex >= 0 && templates[selectedIndex]) {
            handleSelect(templates[selectedIndex]);
          }
          break;
        case KEY_ESCAPE:
          closeMenu();
          break;
        default:
          break;
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, selectedIndex, templates, onSelect]);

  const toggleMenu = () => setIsOpen(!isOpen);

  return (
    <div className="relative" ref={menuRef}>
      <button
        className={getButtonClasses(isOpen)}
        disabled={disabled}
        onClick={toggleMenu}
        title="Quick replies"
      >
        <HiBolt className="w-5 h-5" />
      </button>

      {isOpen && (
        <div className="absolute bottom-full right-0 mb-2 z-[60] animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-[420px] max-h-[440px] overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-sm font-semibold text-slate-800">
                Quick Replies
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Select a template to insert
              </p>
            </div>

            <div className="flex items-center gap-1 p-1.5 border-b border-slate-100 bg-white overflow-x-auto no-scrollbar flex-nowrap">
              {Object.entries(CATEGORY_CONFIG).map(([key, config]) => {
                const Icon = config.icon;
                const isActive = activeCategory === key;

                return (
                  <button
                    className={getCategoryClasses(
                      isActive,
                      config.bg,
                      config.color,
                    )}
                    key={key}
                    data-category={key}
                    onClick={handleCategoryClickFromData}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{config.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto max-h-[250px] custom-scrollbar">
              {templates.map((template, index) => {
                const categoryConfig = CATEGORY_CONFIG[template.category];
                const isSelected = index === selectedIndex;

                return (
                  <button
                    className={getTemplateItemClasses(isSelected)}
                    key={`${template.category}-${template.title}`}
                    data-index={index}
                    onClick={handleSelectFromData}
                  >
                    <span className="text-lg flex-shrink-0 mt-0.5">
                      {template.emoji}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-800">
                          {template.title}
                        </span>
                        {!activeCategory && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded ${categoryConfig.bg} ${categoryConfig.color}`}
                          >
                            {categoryConfig.label}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {template.text}
                      </p>
                    </div>
                    <HiChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0 mt-1" />
                  </button>
                );
              })}
            </div>

            <div className="px-3 py-2 border-t border-slate-100 bg-slate-50/50">
              <button className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                <HiPlus className="w-3.5 h-3.5" />
                Create custom template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuickReplyMenu;
