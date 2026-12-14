import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Dialog({ title, onClose, children, className = 'max-w-lg' }: DialogProps) {
  const element = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = element.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={element}
      aria-labelledby={titleId}
      className={`max-h-[90dvh] w-[calc(100%-2rem)] ${className}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b bg-panel pl-5 pr-2 py-2 print:hidden">
        <h2 id={titleId} className="break-words">{title}</h2>
        <button className="btn-icon" onClick={onClose} aria-label="Tutup">
          <X size={20} />
        </button>
      </div>
      <div>{children}</div>
    </dialog>
  );
}
