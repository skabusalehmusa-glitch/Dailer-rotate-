import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  MoreVertical,
  Phone,
  Plus,
  Search,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { RINGTONES, formatIndianPhone, normalizeIndianKey } from '../data/seed';
import { rotaryAudio } from '../audio/rotaryAudio';
import { Contact, RingtoneId } from '../types';

interface ContactsViewProps {
  contacts: Contact[];
  ringingVolume: number;
  blockedKeys: Set<string>;
  onOpenMenu: () => void;
  onCall: (phone: string, name?: string, ringtone?: RingtoneId) => void;
  onAddContact: (c: Omit<Contact, 'id'>) => void;
  onUpdateContact: (c: Contact) => void;
  onDeleteContact: (id: string) => void;
  onToggleBlock: (phone: string) => void;
}

export const ContactsView: React.FC<ContactsViewProps> = ({
  contacts,
  ringingVolume,
  blockedKeys,
  onOpenMenu,
  onCall,
  onAddContact,
  onUpdateContact,
  onDeleteContact,
  onToggleBlock,
}) => {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'allowlist'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Contact | 'new' | null>(null);

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('+91 ');
  const [formCity, setFormCity] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formRingtone, setFormRingtone] = useState<RingtoneId>('double-brass-bell');
  const [formAllowlist, setFormAllowlist] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...contacts]
      .filter((c) => (filterMode === 'allowlist' ? Boolean(c.allowlisted) : true))
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.city && c.city.toLowerCase().includes(q))
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, filterMode, query]);

  const allowlistCount = useMemo(() => contacts.filter((c) => c.allowlisted).length, [contacts]);
  const selected = contacts.find((c) => c.id === selectedId) || null;

  const openNew = () => {
    setFormName('');
    setFormPhone('+91 ');
    setFormCity('');
    setFormNotes('');
    setFormRingtone('double-brass-bell');
    setFormAllowlist(false);
    setEditing('new');
  };

  const openEdit = (c: Contact) => {
    setFormName(c.name);
    setFormPhone(c.phone);
    setFormCity(c.city || '');
    setFormNotes(c.notes || '');
    setFormRingtone(c.ringtone);
    setFormAllowlist(Boolean(c.allowlisted));
    setEditing(c);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) return;
    const formatted = formatIndianPhone(formPhone);
    if (editing === 'new') {
      onAddContact({
        name: formName.trim(),
        phone: formatted,
        city: formCity.trim() || undefined,
        notes: formNotes.trim() || undefined,
        ringtone: formRingtone,
        allowlisted: formAllowlist,
      });
    } else if (editing) {
      onUpdateContact({
        ...editing,
        name: formName.trim(),
        phone: formatted,
        city: formCity.trim() || undefined,
        notes: formNotes.trim() || undefined,
        ringtone: formRingtone,
        allowlisted: formAllowlist,
      });
      setSelectedId(editing.id);
    }
    setEditing(null);
  };

  if (editing) {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-[var(--line-subtle)]">
          <h2 className="font-display text-2xl font-bold text-[var(--ink-ivory)]">
            {editing === 'new' ? 'New Contact' : 'Edit Contact'}
          </h2>
          <button
            onClick={() => setEditing(null)}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-lg text-[var(--ink-ivory)] cursor-pointer"
            aria-label="Close form"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSave} className="vintage-scroll flex-1 overflow-y-auto px-4 py-4 pb-24 space-y-4">
          <div className="glass-panel rounded-2xl p-4 space-y-4">
            <div>
              <label className="block text-xs text-[var(--ink-sand)] mb-1">Full Name</label>
              <input
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., Rohan Kulkarni"
                className="w-full rounded-lg border border-[var(--line-subtle)] bg-black/25 px-3.5 py-2.5 text-sm text-[var(--ink-ivory)] outline-none focus:border-[var(--ink-brass)]"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--ink-sand)] mb-1">Mobile Number (+91)</label>
              <input
                required
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="+91 98201 00000"
                className="font-mono-tech w-full rounded-lg border border-[var(--line-subtle)] bg-black/25 px-3.5 py-2.5 text-sm text-[var(--ink-ivory)] outline-none focus:border-[var(--ink-brass)]"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--ink-sand)] mb-1">City</label>
              <input
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                placeholder="Mumbai, Delhi, Bengaluru…"
                className="w-full rounded-lg border border-[var(--line-subtle)] bg-black/25 px-3.5 py-2.5 text-sm text-[var(--ink-ivory)] outline-none focus:border-[var(--ink-brass)]"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--ink-sand)] mb-1">Custom Ringtone</label>
              <div className="flex gap-2">
                <select
                  value={formRingtone}
                  onChange={(e) => setFormRingtone(e.target.value as RingtoneId)}
                  className="flex-1 rounded-lg border border-[var(--line-subtle)] bg-[#141418] px-3 py-2.5 text-sm text-[var(--ink-ivory)] outline-none"
                >
                  {RINGTONES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => rotaryAudio.previewRingtone(formRingtone, ringingVolume)}
                  className="glass-btn flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-brass)] cursor-pointer"
                  aria-label="Preview ringtone"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[var(--ink-sand)] mb-1">Notes</label>
              <textarea
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Optional note"
                className="w-full rounded-lg border border-[var(--line-subtle)] bg-black/25 px-3.5 py-2 text-sm text-[var(--ink-ivory)] outline-none resize-none"
              />
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-[var(--line-subtle)] bg-black/20 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formAllowlist}
                onChange={(e) => setFormAllowlist(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-amber-500"
              />
              <div>
                <div className="text-sm font-medium text-[var(--ink-ivory)]">
                  Add to Allowlist
                </div>
                <div className="text-xs text-[var(--ink-sand)]">
                  Always rings through even during Block Unknown or DND hours
                </div>
              </div>
            </label>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="brass-call-btn min-h-[46px] flex-1 rounded-xl text-sm font-medium text-amber-50 cursor-pointer"
            >
              Save Contact
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="glass-btn min-h-[46px] rounded-xl px-5 text-sm text-[var(--ink-sand)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (selected) {
    const isBlocked = blockedKeys.has(normalizeIndianKey(selected.phone));
    const toneName = RINGTONES.find((r) => r.id === selected.ringtone)?.name || 'Double Brass Bell';

    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-[var(--line-subtle)]">
          <button
            onClick={() => setSelectedId(null)}
            className="flex min-h-[40px] items-center gap-1.5 text-sm text-[var(--ink-brass)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Contacts
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openEdit(selected)}
              className="glass-btn flex h-10 w-10 items-center justify-center rounded-lg text-[var(--ink-ivory)] cursor-pointer"
              aria-label="Edit contact"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                onDeleteContact(selected.id);
                setSelectedId(null);
              }}
              className="glass-btn flex h-10 w-10 items-center justify-center rounded-lg text-red-300 cursor-pointer"
              aria-label="Delete contact"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="vintage-scroll flex-1 overflow-y-auto px-4 py-5 pb-24 space-y-4">
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--glass-rim-bright)] bg-black/30 font-display text-2xl font-bold text-[var(--ink-brass)]">
                {selected.name
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-3xl font-bold leading-tight text-[var(--ink-ivory)] truncate">
                  {selected.name}
                </h2>
                <p className="text-xs text-[var(--ink-sand)]">
                  {selected.city || 'India'}
                  {selected.allowlisted ? ' · Allowlisted' : ''}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--line-subtle)] pt-4">
              <span className="font-mono-tech text-base text-[var(--ink-ivory)]">
                {formatIndianPhone(selected.phone)}
              </span>
              <button
                onClick={() => onCall(selected.phone, selected.name, selected.ringtone)}
                className="brass-call-btn flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-medium text-amber-50 cursor-pointer"
              >
                <Phone className="h-4 w-4" />
                Call
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-2xl divide-y divide-[var(--line-subtle)] px-4">
            <div className="flex items-center justify-between py-3.5 text-sm">
              <span className="text-[var(--ink-sand)]">Ringtone</span>
              <button
                onClick={() => rotaryAudio.previewRingtone(selected.ringtone, ringingVolume)}
                className="flex items-center gap-2 text-[var(--ink-ivory)] cursor-pointer"
              >
                {toneName}
                <Volume2 className="h-4 w-4 text-[var(--ink-brass)]" />
              </button>
            </div>

            <div className="flex items-center justify-between py-3.5 text-sm">
              <span className="text-[var(--ink-sand)]">Allowlist (bypass DND)</span>
              <button
                onClick={() => onUpdateContact({ ...selected, allowlisted: !selected.allowlisted })}
                className={`glass-btn flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs cursor-pointer ${
                  selected.allowlisted ? 'text-emerald-300 border-emerald-400/50' : 'text-[var(--ink-ivory)]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {selected.allowlisted ? 'Active' : 'Add'}
              </button>
            </div>

            <div className="flex items-center justify-between py-3.5 text-sm">
              <span className="text-[var(--ink-sand)]">Call Blocking</span>
              <button
                onClick={() => onToggleBlock(selected.phone)}
                className={`glass-btn flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs cursor-pointer ${
                  isBlocked ? 'text-red-300 border-red-400/50' : 'text-[var(--ink-ivory)]'
                }`}
              >
                <ShieldBan className="h-3.5 w-3.5" />
                {isBlocked ? 'Unblock' : 'Block'}
              </button>
            </div>

            {selected.notes && (
              <div className="py-3.5 text-sm">
                <span className="block text-xs text-[var(--ink-sand)] mb-1">Notes</span>
                <p className="text-[var(--ink-ivory)]">{selected.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header with Add & 3-dot overflow menu */}
      <header className="flex items-center justify-between px-5 pt-5 pb-3">
        <div>
          <h1 className="font-display text-[32px] font-semibold leading-none tracking-tight text-[var(--ink-ivory)]">
            Contacts
          </h1>
          <p className="mt-1.5 text-xs text-[var(--ink-sand)] tabular-nums">
            {contacts.length} saved · {allowlistCount} allowlisted
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={openNew}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-ivory)] cursor-pointer"
            aria-label="Add contact"
          >
            <Plus className="h-5 w-5" />
          </button>
          <button
            onClick={onOpenMenu}
            className="glass-btn flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-brass)] cursor-pointer"
            aria-label="More options"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Search & Allowlist filter */}
      <div className="px-5 py-2.5 space-y-2.5 border-b border-[var(--line-subtle)]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-sand)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, +91 number, or city"
            className="w-full rounded-full border border-[var(--glass-rim)] bg-white/[0.045] py-2.5 pl-10 pr-4 text-sm text-[var(--ink-ivory)] placeholder:text-[var(--ink-sand)]/65 outline-none focus:border-[var(--ink-brass)]/50"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilterMode('all')}
            className={`min-h-[34px] rounded-full px-3.5 text-xs font-medium cursor-pointer transition-colors ${
              filterMode === 'all' ? 'champagne-pill-active' : 'glass-btn text-[var(--ink-sand)]'
            }`}
          >
            All ({contacts.length})
          </button>
          <button
            onClick={() => setFilterMode('allowlist')}
            className={`min-h-[34px] rounded-full px-3.5 text-xs font-medium cursor-pointer transition-colors ${
              filterMode === 'allowlist' ? 'champagne-pill-active' : 'glass-btn text-[var(--ink-sand)]'
            }`}
          >
            Allowlist ({allowlistCount})
          </button>
        </div>
      </div>

      <div className="vintage-scroll flex-1 overflow-y-auto px-4 py-1 pb-24 divide-y divide-[var(--line-subtle)]">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-[var(--ink-sand)]">
            No matching contacts.
          </div>
        ) : (
          filtered.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-2.5 px-1 py-3 transition-colors hover:bg-white/[0.025]"
            >
              <button
                onClick={() => setSelectedId(c.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.055] text-sm font-semibold text-[var(--ink-brass)]">
                  {c.name
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[15px] font-semibold tracking-tight text-[var(--ink-ivory)] truncate">
                      {c.name}
                    </span>
                    {c.allowlisted && (
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-label="Allowlisted" />
                    )}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--ink-sand)] truncate">
                    {formatIndianPhone(c.phone)}
                    {c.city ? ` · ${c.city}` : ''}
                  </div>
                </div>
              </button>
              <button
                onClick={() => onCall(c.phone, c.name, c.ringtone)}
                className="brass-call-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white cursor-pointer"
                aria-label={`Call ${c.name}`}
              >
                <Phone className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
