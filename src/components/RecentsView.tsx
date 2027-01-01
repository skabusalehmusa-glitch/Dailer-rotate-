import React, { useMemo, useState } from 'react';
import {
  MoreVertical,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  ShieldBan,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { formatIndianPhone, formatDuration, formatTimestamp } from '../data/seed';
import { CallDirection, CallRecord } from '../types';

interface RecentsViewProps {
  recents: CallRecord[];
  missedCount: number;
  allowlistKeys: Set<string>;
  blockedKeys: Set<string>;
  onOpenMenu: () => void;
  onMissedOpened: () => void;
  onCall: (phone: string, name?: string) => void;
  onToggleBlock: (phone: string) => void;
  onToggleAllowlist: (phone: string, name?: string) => void;
  onSaveUnknown: (phone: string) => void;
  onClearRecents: () => void;
}

export const RecentsView: React.FC<RecentsViewProps> = ({
  recents,
  missedCount,
  allowlistKeys,
  blockedKeys,
  onOpenMenu,
  onMissedOpened,
  onCall,
  onToggleBlock,
  onToggleAllowlist,
  onSaveUnknown,
  onClearRecents,
}) => {
  const [filter, setFilter] = useState<'all' | CallDirection>('all');

  const filtered = useMemo(() => {
    const sorted = [...recents].sort((a, b) => b.timestamp - a.timestamp);
    if (filter === 'all') return sorted;
    return sorted.filter((r) => r.direction === filter);
  }, [recents, filter]);

  const totalMissedRecords = useMemo(
    () => recents.filter((r) => r.direction === 'missed').length,
    [recents]
  );

  const handleTab = (next: 'all' | CallDirection) => {
    setFilter(next);
    if (next === 'missed') {
      onMissedOpened();
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header with 3-dot overflow menu (no Settings icon or label) */}
      <header className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-[var(--line-subtle)]">
        <div>
          <h1 className="font-display text-3xl font-bold leading-none text-[var(--ink-ivory)]">
            Recents
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-sand)] tabular-nums">
            {recents.length} calls · {totalMissedRecords} missed
          </p>
        </div>
        <div className="flex items-center gap-2">
          {recents.length > 0 && (
            <button
              onClick={onClearRecents}
              className="glass-btn min-h-[38px] rounded-lg px-3 text-xs text-[var(--ink-ivory)] cursor-pointer whitespace-nowrap"
            >
              Clear
            </button>
          )}
          <button
            onClick={onOpenMenu}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-lg text-[var(--ink-brass)] cursor-pointer"
            aria-label="More options"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Filter Bar — Missed ALWAYS displays count (0 when empty/cleared) */}
      <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-[var(--line-subtle)] overflow-x-auto">
        <button
          onClick={() => handleTab('all')}
          className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
            filter === 'all'
              ? 'bg-white text-zinc-950'
              : 'glass-btn text-[var(--ink-sand)]'
          }`}
        >
          All
        </button>

        <button
          onClick={() => handleTab('missed')}
          className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap tabular-nums cursor-pointer transition-colors ${
            filter === 'missed'
              ? 'bg-white text-zinc-950'
              : 'glass-btn text-[var(--ink-ivory)]'
          }`}
        >
          Missed ({missedCount})
        </button>

        <button
          onClick={() => handleTab('incoming')}
          className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
            filter === 'incoming'
              ? 'bg-white text-zinc-950'
              : 'glass-btn text-[var(--ink-sand)]'
          }`}
        >
          Incoming
        </button>

        <button
          onClick={() => handleTab('outgoing')}
          className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
            filter === 'outgoing'
              ? 'bg-white text-zinc-950'
              : 'glass-btn text-[var(--ink-sand)]'
          }`}
        >
          Outgoing
        </button>
      </div>

      {/* Frosted Leather Call History List */}
      <div className="vintage-scroll flex-1 overflow-y-auto px-3 py-3 space-y-2 pb-24">
        {filtered.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[var(--ink-sand)]">
            {filter === 'missed'
              ? 'No missed calls (0).'
              : 'No call records in this view.'}
          </div>
        ) : (
          filtered.map((item) => {
            const key = item.phone.replace(/[^0-9]/g, '').slice(-10);
            const isBlocked = blockedKeys.has(key);
            const isAllowed = allowlistKeys.has(key);
            const DirIcon =
              item.direction === 'incoming'
                ? PhoneIncoming
                : item.direction === 'outgoing'
                  ? PhoneOutgoing
                  : PhoneMissed;

            return (
              <div
                key={item.id}
                className="glass-panel flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-3"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line-subtle)] bg-black/25 ${
                      item.direction === 'missed'
                        ? 'text-red-300'
                        : item.direction === 'incoming'
                          ? 'text-emerald-300'
                          : 'text-[var(--ink-brass)]'
                    }`}
                  >
                    <DirIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-display text-lg font-bold leading-tight truncate ${
                          item.direction === 'missed' ? 'text-red-200' : 'text-[var(--ink-ivory)]'
                        }`}
                      >
                        {item.name || formatIndianPhone(item.phone)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--ink-sand)] tabular-nums truncate">
                      <span>{item.simSlot === 'sim1' ? 'SIM 1' : 'SIM 2'}</span>
                      {item.durationSec > 0 && (
                        <>
                          <span> · </span>
                          <span>{formatDuration(item.durationSec)}</span>
                        </>
                      )}
                      <span> · </span>
                      <span>{formatTimestamp(item.timestamp)}</span>
                    </div>
                    {(item.blockedReason || item.spamFlag || isAllowed || isBlocked) && (
                      <div className="mt-0.5 text-[11px] text-[var(--ink-brass)]">
                        {item.blockedReason
                          ? item.blockedReason
                          : isAllowed
                            ? 'Allowlisted'
                            : isBlocked
                              ? 'Blocked'
                              : item.spamFlag
                                ? 'Possible Spam (140/160)'
                                : ''}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!item.name && (
                    <button
                      onClick={() => onSaveUnknown(item.phone)}
                      className="glass-btn flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-sand)] cursor-pointer"
                      aria-label="Save number to contacts"
                      title="Save contact"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => onToggleAllowlist(item.phone, item.name)}
                    className={`glass-btn flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer ${
                      isAllowed ? 'text-emerald-300 border-emerald-400/50' : 'text-[var(--ink-sand)]'
                    }`}
                    aria-label={isAllowed ? 'Remove from Allowlist' : 'Add to Allowlist'}
                    title={isAllowed ? 'In Allowlist' : 'Add to Allowlist'}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onToggleBlock(item.phone)}
                    className={`glass-btn flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer ${
                      isBlocked ? 'text-red-300 border-red-400/50' : 'text-[var(--ink-sand)]'
                    }`}
                    aria-label={isBlocked ? 'Unblock number' : 'Block number'}
                    title={isBlocked ? 'Unblock' : 'Block'}
                  >
                    <ShieldBan className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onCall(item.phone, item.name)}
                    className="brass-call-btn flex h-10 w-10 items-center justify-center rounded-full text-amber-50 cursor-pointer"
                    aria-label={`Call ${item.name || item.phone}`}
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
