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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Choose SIM carrier"
      onClick={onClose}
    >
      <div
        className="leather-surface w-full max-w-xs rounded-[24px] border border-[var(--glass-rim-bright)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--line-subtle)] pb-3">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold text-[var(--ink-ivory)] leading-none">
              Select SIM
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-sand)] truncate tabular-nums">
              {contactName ? `${contactName} · ${formatIndianPhone(phone)}` : formatIndianPhone(phone)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="glass-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ink-ivory)] cursor-pointer"
            aria-label="Cancel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {options.map((o) => (
            <button
              key={o.id}
              onClick={() => onSelect(o.id, o.carrier)}
              className="glass-btn flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--glass-rim-bright)] bg-black/30 font-display text-base font-bold text-[var(--ink-brass)]">
                  {o.id === 'sim1' ? 'I' : 'II'}
                </span>
                <div>
                  <div className="font-display text-xl font-bold leading-none text-[var(--ink-ivory)]">
                    {o.carrier}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ink-sand)]">
                    {o.slot} · India (+91)
                  </div>
                </div>
              </div>
              <Phone className="h-4 w-4 text-[var(--ink-brass)] shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
