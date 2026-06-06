import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Desktop-only anchored panel (hidden below md). */
export function ListingBrowseDesktopFilterPanel({ open, children }: { open: boolean; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="absolute left-0 top-full z-50 mt-1.5 hidden w-[min(calc(100vw-2rem),360px)] rounded-2xl border border-slate-200 bg-white p-4 shadow-lg ring-1 ring-black/5 md:block">
      {children}
    </div>
  );
}

/** Mobile bottom sheet portaled to body so overflow parents cannot clip it. */
export function ListingBrowseMobileFilterSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia("(max-width: 767px)");
    if (!mq.matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="md:hidden">
      <button
        type="button"
        className="fixed inset-0 z-[100] touch-manipulation bg-slate-900/40"
        aria-label="Close filter"
        onClick={onClose}
      />
      <div
        data-filter-sheet
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-x-0 bottom-0 z-[110] flex max-h-[min(85dvh,560px)] flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3">
          <span className="text-sm font-semibold text-slate-900">{title}</span>
          <button
            type="button"
            onClick={onClose}
            className="touch-manipulation rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 active:bg-slate-200"
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 [-webkit-overflow-scrolling:touch]">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
