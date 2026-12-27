import React from 'react';
import type { Event } from '@/types/events';
import type { TicketSendMode, TicketSendRequest, TicketTarget } from '@/types/tickets';
import { FEST_DAYS, PASS_TIER_LABELS, PASS_TIERS } from '@/lib/festConstants';
import { TICKET_SOURCES } from '@/lib/ticketService';
import { festCard, festChip, festInput, festLabel, festMuted } from '../fest/styles';

const TARGETS: { value: TicketTarget; label: string }[] = [
  { value: 'ALL', label: 'Everyone' },
  { value: 'EVENT', label: 'One event' },
  { value: 'PASS', label: 'Fest passes' },
  { value: 'DAY', label: 'Valid on a day' }
];

const MODES: { value: TicketSendMode; label: string; hint: string }[] = [
  { value: 'PENDING', label: 'Not received yet', hint: 'People who never got the ticket, and people whose email failed.' },
  { value: 'FAILED', label: 'Only failed', hint: 'Only people whose email failed.' },
  { value: 'FORCE', label: 'Send to all again', hint: 'Also people who already received it. Their old QR keeps working.' }
];

export const toggled = <T,>(list: T[], item: T): T[] => (list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item]);

interface TicketFiltersFormProps {
  value: TicketSendRequest;
  events: Event[];
  dark: boolean;
  disabled: boolean;
  onChange: (value: TicketSendRequest) => void;
}

export default function TicketFiltersForm({ value, events, dark, disabled, onChange }: TicketFiltersFormProps) {
  const patch = (update: Partial<TicketSendRequest>) => onChange({ ...value, ...update });
  const chip = (key: string, label: string, active: boolean, onClick: () => void) => (
    <button key={key} type="button" aria-pressed={active} disabled={disabled} onClick={onClick} className={`${festChip(active, dark)} disabled:opacity-50`}>
      {label}
    </button>
  );

  return (
    <section className={`p-5 md:p-6 space-y-5 ${festCard(dark)}`}>
      <div>
        <p className={festLabel}>Who</p>
        <div className="flex flex-wrap gap-2">{TARGETS.map(({ value: target, label }) => chip(target, label, value.target === target, () => patch({ target })))}</div>
        {value.target === 'EVENT' && (
          <select
            aria-label="Event"
            value={value.event_id || ''}
            disabled={disabled}
            onChange={(event) => patch({ event_id: event.target.value })}
            className={`mt-3 max-w-md ${festInput(dark)}`}
          >
            <option value="">Choose an event</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
                {event.fest_day ? ` (Day ${event.fest_day})` : ''}
              </option>
            ))}
          </select>
        )}
        {value.target === 'PASS' && (
          <div className="flex flex-wrap gap-2 mt-3">
            {PASS_TIERS.map((tier) => chip(tier, PASS_TIER_LABELS[tier], Boolean(value.pass_tiers?.includes(tier)), () => patch({ pass_tiers: toggled(value.pass_tiers || [], tier) })))}
          </div>
        )}
        {value.target === 'DAY' && (
          <div className="flex flex-wrap gap-2 mt-3">
            {FEST_DAYS.map((day) => chip(`day-${day}`, `Day ${day}`, Boolean(value.days?.includes(day)), () => patch({ days: toggled(value.days || [], day) })))}
          </div>
        )}
      </div>

      <div>
        <p className={festLabel}>Registered from</p>
        <div className="flex flex-wrap gap-2">
          {chip('any', 'Anywhere', value.sources.length === 0, () => patch({ sources: [] }))}
          {TICKET_SOURCES.map((source) => chip(source.value, source.label, value.sources.includes(source.value), () => patch({ sources: toggled(value.sources, source.value) })))}
        </div>
      </div>

      <div>
        <p className={festLabel}>Send to</p>
        <div role="radiogroup" aria-label="Send to" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {MODES.map((mode) => {
            const active = value.mode === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => patch({ mode: mode.value })}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer disabled:opacity-50 ${
                  active ? 'border-violet-500 bg-violet-500/10' : dark ? 'border-gray-700 hover:border-gray-600' : 'border-gray-200 hover:border-gray-400'
                }`}
              >
                <span className="block text-sm font-bold">{mode.label}</span>
                <span className={`block text-[11px] mt-0.5 ${festMuted(dark)}`}>{mode.hint}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
