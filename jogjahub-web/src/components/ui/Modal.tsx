import type { ReactNode } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  title?: string;
  children: ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4">
      <div className="w-full max-w-lg border border-[#E2BFB0] bg-[#FFFCF8] p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#E2BFB0] pb-3">
          {title ? <h3 className="font-display text-lg font-bold text-[#121C2A]">{title}</h3> : <div />}
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 border border-[#8E7164] bg-[#FFF8F2] px-3 text-sm font-semibold text-[#121C2A] hover:bg-[#FFF0E5]"
            >
              Tutup
            </button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
}
