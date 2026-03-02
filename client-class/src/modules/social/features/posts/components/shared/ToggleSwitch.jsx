import React from "react";

/**
 * ToggleSwitch - Reusable toggle component
 * @param {boolean} checked - Toggle state
 * @param {function} onChange - Handler khi toggle thay đổi
 * @param {string} size - 'sm' | 'md' (default: 'md')
 * @param {string} color - 'pink' | 'blue' | 'green' (default: 'pink')
 */
const ToggleSwitch = ({
  checked = false,
  onChange,
  size = "md",
  color = "pink",
  disabled = false,
}) => {
  const sizeClasses = {
    sm: {
      container: "h-5 w-9",
      slider: "h-3.5 w-3.5",
      translate: checked ? "translate-x-4" : "translate-x-0.5",
    },
    md: {
      container: "h-6 w-11",
      slider: "h-4 w-4",
      translate: checked ? "translate-x-6" : "translate-x-1",
    },
  };

  const colorClasses = {
    pink: checked ? "bg-pink-500" : "bg-slate-300",
    blue: checked ? "bg-blue-500" : "bg-slate-300",
    green: checked ? "bg-green-500" : "bg-slate-300",
  };

  const currentSize = sizeClasses[size];
  const bgColor = colorClasses[color];

  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`
                relative inline-flex items-center rounded-full transition-colors 
                focus:outline-none focus:ring-2 focus:ring-${color}-500 focus:ring-offset-2
                ${currentSize.container} ${bgColor}
                ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
            `}
      role="switch"
      aria-checked={checked}
    >
      <span
        className={`
                    inline-block transform rounded-full bg-white transition-transform shadow-sm
                    ${currentSize.slider} ${currentSize.translate}
                `}
      />
    </button>
  );
};

export default ToggleSwitch;
