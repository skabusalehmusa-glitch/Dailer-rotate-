import React, { useMemo, useState } from 'react';
import { Phone, Plus, Search, Trash2, Edit3, Volume2, ArrowLeft, X } from 'lucide-react';
import { RINGTONES, formatPhoneDisplay } from '../data/seed';
import { rotaryAudio } from '../audio/rotaryAudio';
import { Contact, RingtoneId } from '../types';

interface ContactsViewProps {
  contacts: Contact[];
  ringingVolume: number;
  onCall: (phone: string, name?: string, ringtone?: RingtoneId) => void;
  onAddContact: (contact: Omit<Contact, 'id'>) => void;
  onUpdateContact: (contact: Contact) => void;
  onDeleteContact: (id: string) => void;
  blockedNumbers: string[];
  onToggleBlock: (phone: string) => void;
}

export const ContactsView: React.FC<ContactsViewProps> = ({
  contacts,
  ringingVolume,
  onCall,
  onAddContact,
  onUpdateContact,
  onDeleteContact,
  blockedNumbers,
  onToggleBlock,
}) => {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Contact | 'new' | null>(null);

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formRingtone, setFormRingtone] = useState<RingtoneId>('double-brass-bell');
  const [formFavorite, setFormFavorite] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...contacts].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.city && c.city.toLowerCase().includes(q)) ||
        (c.role && c.role.toLowerCase().includes(q))
    );
  }, [contacts, query]);

  const selected = contacts.find((c) => c.id === selectedId) || null;

  const openNew = () => {
    setFormName('');
    setFormPhone('');
    setFormRole('');
    setFormCity('');
    setFormNotes('');
    setFormRingtone('double-brass-bell');
    setFormFavorite(false);
    setEditing('new');
  };

  const openEdit = (c: Contact) => {
    setFormName(c.name);
    setFormPhone(c.phone);
    setFormRole(c.role || '');
    setFormCity(c.city || '');
    setFormNotes(c.notes || '');
    setFormRingtone(c.ringtone);
    setFormFavorite(Boolean(c.favorite));
    setEditing(c);
  };

  const submitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) return;
    if (editing === 'new') {
      onAddContact({
        name: formName.trim(),
        phone: formPhone.trim(),
        role: formRole.trim() || undefined,
        city: formCity.trim() || undefined,
        notes: formNotes.trim() || undefined,
        ringtone: formRingtone,
        favorite: formFavorite,
      });
    } else if (editing) {
      onUpdateContact({
        ...editing,
        name: formName.trim(),
        phone: formPhone.trim(),
        role: formRole.trim() || undefined,
        city: formCity.trim() || undefined,
        notes: formNotes.trim() || undefined,
        ringtone: formRingtone,
        favorite: formFavorite,
      });
      setSelectedId(editing.id);
    }
    setEditing(null);
  };

  if (editing) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[var(--line-hairline)] px-4 py-3">
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[var(--ink-primary)]">
            {editing === 'new' ? 'New Entry' : 'Edit Entry'}
          </h2>
          <button
            onClick={() => setEditing(null)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            aria-label="Close form"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submitForm} className="vintage-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <div>
            <label className="block text-xs text-[var(--ink-secondary)] mb-1">Full Name</label>
            <input
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g., Thomas Whitaker"
              className="w-full rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--ink-brass)]"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--ink-secondary)] mb-1">Telephone Number</label>
            <input
              required
              value={formPhone}
              onChange={(e) => setFormPhone(e.target.value)}
              placeholder="+1 415 555 0100"
              className="font-mono-tech w-full rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--ink-brass)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--ink-secondary)] mb-1">Occupation / Title</label>
              <input
                value={formRole}
                onChange={(e) => setFormRole(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--ink-brass)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--ink-secondary)] mb-1">City / Exchange</label>
              <input
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--ink-brass)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--ink-secondary)] mb-1">Custom Ringtone</label>
            <div className="flex gap-2">
              <select
                value={formRingtone}
                onChange={(e) => setFormRingtone(e.target.value as RingtoneId)}
                className="flex-1 rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)] px-3 py-2.5 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--ink-brass)]"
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
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--line-brass)] text-[var(--ink-brass)] hover:bg-amber-600/10 cursor-pointer"
                aria-label="Preview ringtone"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--ink-secondary)] mb-1">Directory Notes</label>
            <textarea
              rows={2}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              placeholder="Preferred call hours or desk extension"
              className="w-full rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)] px-3.5 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--ink-brass)] resize-none"
            />
          </div>

          <label className="flex items-center gap-2.5 py-1 text-sm text-[var(--ink-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={formFavorite}
              onChange={(e) => setFormFavorite(e.target.checked)}
              className="h-4 w-4 accent-amber-600"
            />
            Pin to quick-dial favorites
          </label>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="handset-call-btn flex-1 min-h-[44px] rounded-lg px-4 text-sm font-medium text-amber-50 cursor-pointer"
            >
              Save Contact
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[44px] rounded-lg border border-[var(--line-hairline)] px-4 text-sm text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (selected) {
    const isBlocked = blockedNumbers.includes(selected.phone);
    const toneName = RINGTONES.find((r) => r.id === selected.ringtone)?.name || 'Double Brass Bell';

    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[var(--line-hairline)] px-4 py-3">
          <button
            onClick={() => setSelectedId(null)}
            className="flex min-h-[40px] items-center gap-1.5 text-sm text-[var(--ink-brass)] hover:opacity-80 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Directory
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openEdit(selected)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
              aria-label="Edit contact"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                onDeleteContact(selected.id);
                setSelectedId(null);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line-hairline)] text-red-700 dark:text-red-400 hover:bg-red-950/20 cursor-pointer"
              aria-label="Delete contact"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="vintage-scroll flex-1 overflow-y-auto px-5 py-6">
          <div className="border-b border-[var(--line-hairline)] pb-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--line-brass)] bg-[var(--surface-ledger-alt)] font-display text-2xl font-bold text-[var(--ink-brass)]">
                {selected.name
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-3xl font-semibold leading-tight text-[var(--ink-primary)] truncate">
                  {selected.name}
                </h3>
                {(selected.role || selected.city) && (
                  <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                    {[selected.role, selected.city].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--ink-secondary)]">Telephone Number</div>
                <div className="font-mono-tech mt-0.5 text-lg text-[var(--ink-primary)]">
                  {formatPhoneDisplay(selected.phone)}
                </div>
              </div>
              <button
                onClick={() => onCall(selected.phone, selected.name, selected.ringtone)}
                className="handset-call-btn flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-medium text-amber-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Phone className="h-4 w-4" />
                Place Call
              </button>
            </div>
          </div>

          <dl className="divide-y divide-[var(--line-hairline)] text-sm">
            <div className="flex items-center justify-between py-3.5 gap-4">
              <dt className="text-[var(--ink-secondary)]">Assigned Ringtone</dt>
              <dd className="flex items-center gap-2 text-[var(--ink-primary)]">
                <span>{toneName}</span>
                <button
                  onClick={() => rotaryAudio.previewRingtone(selected.ringtone, ringingVolume)}
                  className="flex h-8 w-8 items-center justify-center rounded border border-[var(--line-hairline)] text-[var(--ink-brass)] hover:border-[var(--line-brass)] cursor-pointer"
                  aria-label="Play assigned ringtone"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </dd>
            </div>

            <div className="flex items-center justify-between py-3.5 gap-4">
              <dt className="text-[var(--ink-secondary)]">Quick Dial</dt>
              <dd className="text-[var(--ink-primary)]">{selected.favorite ? 'Pinned' : 'Standard'}</dd>
            </div>

            <div className="flex items-center justify-between py-3.5 gap-4">
              <dt className="text-[var(--ink-secondary)]">Call Screening</dt>
              <dd>
                <button
                  onClick={() => onToggleBlock(selected.phone)}
                  className={`min-h-[34px] rounded border px-3 text-xs cursor-pointer ${
                    isBlocked
                      ? 'border-red-700/50 text-red-700 dark:text-red-300'
                      : 'border-[var(--line-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {isBlocked ? 'Unblock Number' : 'Block Number'}
                </button>
              </dd>
            </div>

            {selected.notes && (
              <div className="py-3.5">
                <dt className="text-[var(--ink-secondary)] mb-1">Notes</dt>
                <dd className="leading-relaxed text-[var(--ink-primary)]">{selected.notes}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--line-hairline)] px-4 py-3.5">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[var(--ink-primary)] leading-none">
            Contacts
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)] tabular-nums">
            {contacts.length} entries · local directory
          </p>
        </div>
        <button
          onClick={openNew}
          className="copper-control flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium text-amber-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Contact
        </button>
      </div>

      <div className="px-4 py-3 border-b border-[var(--line-hairline)]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-secondary)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, number, or city"
            className="w-full rounded-lg border border-[var(--line-hairline)] bg-[var(--surface-ledger-alt)] py-2.5 pl-9 pr-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/70 outline-none focus:border-[var(--ink-brass)]"
          />
        </div>
      </div>

      <div className="vintage-scroll flex-1 divide-y divide-[var(--line-hairline)] overflow-y-auto px-2">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--ink-secondary)]">
            No matching directory entries.
          </div>
        ) : (
          filtered.map((contact) => {
            const isBlocked = blockedNumbers.includes(contact.phone);
            return (
              <div
                key={contact.id}
                className="flex min-h-[64px] items-center justify-between gap-2 px-2 py-2.5 transition-colors hover:bg-[var(--surface-ledger-alt)]/70"
              >
                <button
                  onClick={() => setSelectedId(contact.id)}
                  className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--line-brass)]/65 bg-[var(--surface-ledger-alt)] font-display text-base font-bold text-[var(--ink-brass)]">
                    {contact.name
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-lg font-semibold leading-tight text-[var(--ink-primary)] truncate">
                        {contact.name}
                      </span>
                      {isBlocked && (
                        <span className="text-[11px] text-red-700 dark:text-red-400">Blocked</span>
                      )}
                    </div>
                    <div className="font-mono-tech mt-0.5 text-xs text-[var(--ink-secondary)] truncate">
                      {formatPhoneDisplay(contact.phone)}
                      {contact.city ? ` · ${contact.city}` : ''}
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => onCall(contact.phone, contact.name, contact.ringtone)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--line-hairline)] text-[var(--ink-brass)] hover:border-[var(--line-brass)] hover:bg-amber-600/10 cursor-pointer"
                  aria-label={`Call ${contact.name}`}
                >
                  <Phone className="h-4 w-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
