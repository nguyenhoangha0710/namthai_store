import { type ReactNode, useEffect, useId, useRef } from 'react';

type DialogProps = {
  readonly title: string;
  readonly onClose: () => void;
  /** While true the dialog cannot be closed, for example during a write. */
  readonly busy?: boolean;
  /** Rises from the bottom edge and also closes by a tap above it. */
  readonly sheet?: boolean;
  readonly children: ReactNode;
};

/** A modal built on <dialog>, which keeps focus inside and gives it back on closing. */
export function Dialog({ title, onClose, busy = false, sheet = false, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={sheet ? 'dialog sheet' : 'dialog'}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={({ clientY, currentTarget }) => {
        const above = clientY > 0 && clientY < currentTarget.getBoundingClientRect().top;
        if (sheet && above && !busy) onClose();
      }}
    >
      <h2 id={titleId} tabIndex={-1} autoFocus>
        {title}
      </h2>
      {children}
    </dialog>
  );
}
