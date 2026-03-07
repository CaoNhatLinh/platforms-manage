import ModalWrapper, { MODAL_Z } from "../ui/ModalWrapper";
import { HiExclamationTriangle } from "react-icons/hi2";

const DiscardConfirmModal = ({ isOpen, onContinue, onDiscard }) => {
  if (!isOpen) return null;

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onContinue}
      zIndex={MODAL_Z.HIGH}
      size="sm"
      backdrop="blur"
      title="Unsaved Changes"
      closeOnBackdrop
    >
      <div className="px-6 py-10">
        <span className="text-sm font-semibold text-amber-600 block mb-2 flex items-center gap-2">
          <HiExclamationTriangle className="w-6 h-6 text-amber-500" />
          <span>Warning</span>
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
    </ModalWrapper>
  );
};

export default DiscardConfirmModal;
