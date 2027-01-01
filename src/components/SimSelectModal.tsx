import React from 'react';
import { Phone, X } from 'lucide-react';
import { formatIndianPhone } from '../data/seed';
import { IndianCarrier, SimSlotId } from '../types';

interface SimSelectModalProps {
  phone: string;
  contactName?: string;
  sim1Carrier: IndianCarrier;
  sim2Carrier: IndianCarrier;
  onSelect: (sim: SimSlotId, carrier: IndianCarrier) => void;
  onClose: () => void;
}

export const SimSelectModal: React.FC<SimSelectModalProps> = ({
  phone,
  contactName,
  sim1Carrier,
  sim2Carrier,
  onSelect,
  onClose,
}) => {
  const options: { id: SimSlotId; slot: string; carrier: IndianCarrier }[] = [
    { id: 'sim1', slot: 'SIM 1', carrier: sim1Carrier },
    { id: 'sim2', slot: 'SIM 2', carrier: sim2Carrier },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Choose SIM"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-[24px] border border-white/28 bg-[#14141b] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono-tech text-[11px] tracking-[0.12em] text-[var(--ink-brass)]">
              SELECT LINE
            </div>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-[var(--ink-ivory)] leading-none">
              Choose SIM
            </h2>
            <p className="mt-1.5 font-mono-tech text-xs text-[#d2d2dc] truncate tabular-nums">
              {contactName ? `${contactName} · ${formatIndianPhone(phone)}` : formatIndianPhone(phone)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#21212b] text-[var(--ink-ivory)] cursor-pointer"
            aria-label="Cancel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {options.map((o, idx) => (
            <button
              key={o.id}
              onClick={() => onSelect(o.id, o.carrier)}
              className="flex w-full items-center justify-between rounded-2xl border border-white/24 bg-[#21212b] px-3.5 py-3.5 text-left transition-colors hover:bg-[#2a2a36] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--ink-brass)]/65 bg-[#14141b] font-mono-tech text-sm font-bold text-[var(--ink-brass)]">
                  {idx + 1}
                </span>
                <div>
                  <div className="text-[15px] font-semibold leading-tight text-[var(--ink-ivory)]">
                    {o.slot}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ink-sand)]">
                    Tap to call on {o.slot}
                  </div>
                </div>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-200/40 bg-gradient-to-b from-[#1f7a58] to-[#0c3425] text-white">
                <Phone className="h-4 w-4" />
              </span>
            </button>
          ))}
        </div>

        <button
          onClick={onClose}
          className="mt-3 w-full rounded-xl border border-white/15 bg-[#1a1a23] py-2.5 text-xs font-medium text-[var(--ink-sand)] hover:text-white cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
