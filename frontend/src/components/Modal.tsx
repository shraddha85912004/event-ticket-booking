import { ReactNode, useEffect } from 'react';

interface ModalProps {
  title: string;
  titleId: string;
  onClose: () => void;
  busy?: boolean;
  maxWidthClass?: string;
  children: ReactNode;
}

/** Accessible centered modal dialog that handles Escape-to-close unless busy. */
export function Modal({
  title,
  titleId,
  onClose,
  busy = false,
  maxWidthClass = 'max-w-md',
  children,
}: ModalProps) {
  useEffect(() => {
    function handleKeyDown(keyEvent: KeyboardEvent) {
      if (keyEvent.key === 'Escape' && !busy) onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [busy, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-900/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${maxWidthClass} rounded-2xl bg-white p-6 shadow-xl`}
      >
        <h2 id={titleId} className="text-xl font-bold text-slate-900">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
