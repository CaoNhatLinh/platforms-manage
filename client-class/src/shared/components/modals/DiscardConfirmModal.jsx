import React from "react";
import { HiXMark } from "react-icons/hi2";

/**
 * DiscardConfirmModal - Modal xác nhận khi người dùng muốn thoát khi đang soạn thảo
 * Thiết kế theo phong cách tối giản, sang trọng với tông màu đen chủ đạo.
 */
const DiscardConfirmModal = ({ isOpen, onContinue, onDiscard }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
      {/* Backdrop với hiệu ứng blur hiện đại */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-md animate-in fade-in duration-300"
        onClick={onContinue}
      />

      {/* Modal Card */}
      <div className="relative bg-white w-full max-w-[400px] overflow-hidden shadow-lg animate-in zoom-in-95 duration-200 border border-gray-200 rounded-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-slate-100 bg-slate-50/50">
          <h3 className="text-sm font-semibold text-slate-900">
            Unsaved Changes
          </h3>
          <button
            onClick={onContinue}
            className="text-slate-400 hover:text-black transition-colors"
          >
            <HiXMark size={20} />
          </button>
        </div>

        <div className="px-6 py-10">
          <span className="text-xs font-medium text-slate-400 block mb-2">
            Warning
          </span>
          <p className="text-sm text-slate-600 leading-relaxed">
            You have unsaved changes. Leaving now will discard your work. Are
            you sure?
          </p>
        </div>

        <div className="flex items-center justify-end gap-5 px-6 py-4 bg-slate-50/50 border-t-2 border-slate-100">
          <button
            onClick={onContinue}
            className="text-sm font-medium text-slate-400 hover:text-black transition-colors"
          >
            Continue Editing
          </button>
          <button
            onClick={onDiscard}
            className="px-6 py-3 bg-rose-600 text-white text-sm font-medium rounded-lg hover:bg-rose-700 transition-all shadow-sm"
          >
            Discard Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default DiscardConfirmModal;
