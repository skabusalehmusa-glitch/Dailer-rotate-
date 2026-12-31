import React from 'react';
import { Phone, X } from 'lucide-react';
import { SIM_LINES, formatPhoneDisplay } from '../data/seed';
import { SimSlotId } from '../types';

interface SimSelectModalProps {
  phone: string;
  contactName?: string;
  onSelect: (sim: SimSlotId) => void;
  onClose: () => void;
}

export const SimSelectModal: React.FC<SimSelectModalProps> = ({
  phone,
  contactName,
  onSelect,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Choose SIM line for call"
    >
      <div className="w-full max-w-sm rounded-xl border border-amber-500/40 bg-[#1a130e] p-5 text-[#f2e6d0] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-amber-500/20 pb-3.5">
          <div>
            <p className="font-display text-xl font-semibold tracking-wide text-amber-100">
              Select Line
            </p>
            <p className="mt-0.5 text-xs text-amber-200/70 tabular-nums">
              {contactName ? `${contactName} · ${formatPhoneDisplay(phone)}` : formatPhoneDisplay(phone)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/25 text-amber-200/75 hover:border-amber-400/55 hover:text-amber-100 cursor-pointer"
            aria-label="Cancel call"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {SIM_LINES.map((sim) => (
            <button
              key={sim.id}
              onClick={() => onSelect(sim.id)}
              className="copper-control flex w-full items-center justify-between rounded-lg px-4 py-3.5 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-400/40 bg-[#2b1e14] font-display text-base font-bold text-amber-200">
                  {sim.id === 'sim1' ? 'I' : 'II'}
                </span>
                <div>
                  <div className="font-display text-lg font-semibold leading-tight text-amber-50">
                    {sim.slotLabel} · {sim.carrierName}
                  </div>
                  <div className="font-mono-tech text-[11px] text-amber-200/65 mt-0.5">
                    {sim.number}
                  </div>
                </div>
              </div>
              <Phone className="h-4 w-4 text-amber-300/85 shrink-0" />
            </button>
          ))}
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-amber-200/55">
          Preview simulates dual-SIM handoff. On Android, this reads real accounts via TelecomManager.
        </p>
      </div>
    </div>
  );
};
