import React from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/70 backdrop-blur-sm transition-opacity duration-300">
      {/* Glassmorphic Modal Card Container */}
      <div className="w-full max-w-lg bg-white/90 dark:bg-[#0d0d10]/80 backdrop-blur-2xl border border-neutral-250/60 dark:border-white/[0.08] rounded-3xl shadow-[0_32px_100px_rgba(0,0,0,0.08)] dark:shadow-[0_32px_100px_rgba(0,0,0,0.55)] overflow-hidden transform transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200/60 dark:border-white/[0.06]">
          <h3 className="text-base font-bold text-neutral-850 dark:text-neutral-100 tracking-tight">{title}</h3>
          <button
            onClick={onClose}
            className="text-neutral-450 dark:text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-250 hover:bg-neutral-100/50 dark:hover:bg-white/[0.06] p-1.5 rounded-xl transition-all"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {/* Body */}
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
