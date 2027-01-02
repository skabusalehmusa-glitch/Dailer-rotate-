import React from 'react';
import { ClipboardPaste, Phone, X } from 'lucide-react';
import { digitsOnly, formatIndianPhone } from '../data/seed';

interface ClipboardNumberModalProps {
  phone: string;
  contactName?: string;
  onCallNow: () => void;
  onPaste: () => void;
  onDismiss: () => void;
}

export const ClipboardNumberModal: React.FC<ClipboardNumberModalProps> = ({
  phone,
  contactName,
  onCallNow,
  onPaste,
  onDismiss,
}) => {
  const formatted = formatIndianPhone(phone);
  const digitCount = digitsOnly(phone).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Dial copied number"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-[350px] rounded-[26px] border border-[var(--accent-champagne-border)] bg-[#13131a] p-5 shadow-2xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono-tech text-[11px] tracking-[0.12em] text-[var(--ink-brass)]">
              COPIED NUMBER
            </div>
            <h2 className="mt-0.5 font-display text-[21px] font-semibold tracking-tight text-[var(--ink-ivory)] leading-tight">
              Dial copied number?
            </h2>
          </div>
          <button
            onClick={onDismiss}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#1f1f29] text-[var(--ink-ivory)] cursor-pointer hover:bg-[#2a2a36]"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-[18px] border border-white/18 bg-[#1f1f29] px-4 py-3.5 text-center">
          <div
            className={`text-xs font-medium truncate ${
              contactName ? 'text-[var(--ink-brass)]' : 'text-[var(--ink-sand)]'
            }`}
          >
            {contactName || `${digitCount} digits ready to dial`}
          </div>
          <div
            className={`mt-1.5 overflow-x-auto whitespace-nowrap font-display font-semibold tracking-[0.03em] text-[var(--ink-ivory)] tabular-nums ${
              formatted.length <= 16 ? 'text-[22px]' : 'text-[18px]'
            }`}
          >
            {formatted}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <button
            onClick={onPaste}
            className="champagne-pill-active flex items-center justify-center gap-1.5 rounded-full py-3 text-[13.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
          >
            <ClipboardPaste className="h-4 w-4" />
            Paste
          </button>
          <button
            onClick={onCallNow}
            className="brass-call-btn flex items-center justify-center gap-1.5 rounded-full py-3 text-[13.5px] font-semibold text-white cursor-pointer"
          >
            <Phone className="h-4 w-4" />
            Call
          </button>
        </div>

        <button
          onClick={onDismiss}
          className="w-full rounded-full border border-white/12 bg-[#1a1a23] py-2.5 text-[12.5px] font-medium text-[var(--ink-sand)] hover:text-white cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};
