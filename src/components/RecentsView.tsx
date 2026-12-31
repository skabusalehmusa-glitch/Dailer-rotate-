import React, { useMemo, useState } from 'react';
import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, ShieldBan, UserPlus } from 'lucide-react';
import { formatDuration, formatPhoneDisplay, formatTimestamp } from '../data/seed';
import { CallDirection, CallRecord } from '../types';

interface RecentsViewProps {
  recents: CallRecord[];
  blockedNumbers: string[];
  onCall: (phone: string, name?: string) => void;
  onToggleBlock: (phone: string) => void;
  onSaveUnknown: (phone: string) => void;
  onClearRecents: () => void;
}

export const RecentsView: React.FC<RecentsViewProps> = ({
  recents,
  blockedNumbers,
  onCall,
  onToggleBlock,
  onSaveUnknown,
  onClearRecents,
}) => {
  const [filter, setFilter] = useState<'all' | CallDirection>('all');

  const filtered = useMemo(() => {
    const sorted = [...recents].sort((a, b) => b.timestamp - a.timestamp);
    if (filter === 'all') return sorted;
    return sorted.filter((r) => r.direction === filter);
  }, [recents, filter]);

  const counts = useMemo(
    () => ({
      all: recents.length,
      incoming: recents.filter((r) => r.direction === 'incoming').length,
      outgoing: recents.filter((r) => r.direction === 'outgoing').length,
      missed: recents.filter((r) => r.direction === 'missed').length,
    }),
    [recents]
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--line-hairline)] px-4 py-3.5">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[var(--ink-primary)] leading-none">
            Recents
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)] tabular-nums">
            {recents.length} logged · {counts.missed} missed
          </p>
        </div>
        {recents.length > 0 && (
          <button
            onClick={onClearRecents}
            className="min-h-[38px] rounded-lg border border-[var(--line-hairline)] px-3 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer whitespace-nowrap shrink-0"
          >
            Clear Log
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 border-b border-[var(--line-hairline)] px-4 py-2.5 overflow-x-auto">
        {(
          [
            { id: 'all', label: `All (${counts.all})` },
            { id: 'incoming', label: 'Incoming' },
            { id: 'outgoing', label: 'Outgoing' },
            { id: 'missed', label: 'Missed' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`min-h-[34px] rounded-md px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-[var(--ink-brass)] text-[#16100a]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-ledger-alt)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="vintage-scroll flex-1 divide-y divide-[var(--line-hairline)] overflow-y-auto px-2">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--ink-secondary)]">
            No call entries under this filter.
          </div>
        ) : (
          filtered.map((item) => {
            const isBlocked = blockedNumbers.includes(item.phone);
            const DirIcon =
              item.direction === 'incoming'
                ? PhoneIncoming
                : item.direction === 'outgoing'
                  ? PhoneOutgoing
                  : PhoneMissed;

            return (
              <div
                key={item.id}
                className="flex min-h-[70px] items-center justify-between gap-2 px-2 py-2.5 hover:bg-[var(--surface-ledger-alt)]/70"
              >
                <div className="flex flex-1 min-w-0 items-start gap-3">
                  <span
                    className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--line-hairline)] ${
                      item.direction === 'missed'
                        ? 'text-red-700 dark:text-red-400'
                        : item.direction === 'incoming'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-[var(--ink-brass)]'
                    }`}
                  >
                    <DirIcon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-display text-lg font-semibold leading-tight truncate ${
                          item.direction === 'missed'
                            ? 'text-red-800 dark:text-red-300'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {item.name || formatPhoneDisplay(item.phone)}
                      </span>
                      {isBlocked && (
                        <span className="text-[11px] text-red-700 dark:text-red-400">Blocked</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--ink-secondary)] tabular-nums truncate">
                      <span>{item.direction === 'missed' ? 'Missed' : item.direction === 'incoming' ? 'Incoming' : 'Outgoing'}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.simSlot === 'sim1' ? 'SIM 1' : 'SIM 2'}</span>
                      {item.durationSec > 0 && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{formatDuration(item.durationSec)}</span>
                        </>
                      )}
                      <span aria-hidden="true"> · </span>
                      <span>{formatTimestamp(item.timestamp)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!item.name && (
                    <button
                      onClick={() => onSaveUnknown(item.phone)}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                      aria-label={`Add ${item.phone} to contacts`}
                      title="Add to contacts"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => onToggleBlock(item.phone)}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border cursor-pointer ${
                      isBlocked
                        ? 'border-red-700/50 text-red-700 dark:text-red-300'
                        : 'border-[var(--line-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                    aria-label={isBlocked ? `Unblock ${item.phone}` : `Block ${item.phone}`}
                    title={isBlocked ? 'Unblock number' : 'Block number'}
                  >
                    <ShieldBan className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onCall(item.phone, item.name)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line-hairline)] text-[var(--ink-brass)] hover:border-[var(--line-brass)] hover:bg-amber-600/10 cursor-pointer"
                    aria-label={`Call back ${item.name || item.phone}`}
                    title="Call back"
                  >
                    <Phone className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
