import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { SaleListingDetails } from "../../lib/saleListingShared";
import { SaleListingInquiryPanel } from "./SaleListingInquiryPanel";

export type InquiryOverlayModalProps = {
  open: boolean;
  onClose: () => void;
  listing: SaleListingDetails | null;
  isLoading: boolean;
};

export function InquiryOverlayModal({ open, onClose, listing, isLoading }: InquiryOverlayModalProps) {
  const [animIn, setAnimIn] = useState(false);

  const requestClose = useCallback(() => {
    setAnimIn(false);
    window.setTimeout(() => onClose(), 220);
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      setAnimIn(false);
      return;
    }
    setAnimIn(false);
    const id = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setAnimIn(true));
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, requestClose]);

  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-overlay-title"
      className={`fixed inset-0 z-[120] flex items-end justify-center p-0 transition-opacity duration-200 ease-out sm:items-center sm:p-4 ${
        animIn ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
      onClick={requestClose}
    >
      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" aria-hidden />
      <div
        className={`relative z-[1] flex max-h-[min(88dvh,640px)] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl transition-all duration-200 ease-out sm:max-h-[85dvh] sm:rounded-2xl ${
          animIn ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0 sm:translate-y-4 sm:scale-[0.98]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <h2 id="inquiry-overlay-title" className="text-base font-bold text-slate-900">
            Send inquiry
          </h2>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close inquiry form"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-xl leading-none text-slate-600 transition hover:bg-slate-50"
          >
            ×
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 [-webkit-overflow-scrolling:touch]">
          <SaleListingInquiryPanel listing={listing} isLoading={isLoading} compact inModal />
        </div>
      </div>
    </div>,
    document.body,
  );
}
