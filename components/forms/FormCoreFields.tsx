import React from 'react';
import type { Event } from '@/types/events';
import type { FormDraft, FormDraftErrors } from './formDraft';
import { formError, formHint, formInput, formLabel } from './formStyles';

interface FormCoreFieldsProps {
  draft: FormDraft;
  errors: FormDraftErrors;
  dark: boolean;
  mode: 'create' | 'edit';
  events?: Event[];
  eventsLoading?: boolean;
  linkedEventFee?: number;
  onPatch: (patch: Partial<FormDraft>) => void;
}

function EventPicker({ draft, errors, dark, events = [], eventsLoading, onPatch }: Pick<FormCoreFieldsProps, 'draft' | 'errors' | 'dark' | 'events' | 'eventsLoading' | 'onPatch'>) {
  const choose = (eventId: string) => {
    const event = events.find((entry) => entry.id === eventId);
    onPatch({
      event_id: eventId,
      title: draft.title || event?.name || '',
      total_amount: String(event?.registration_fee ?? 0)
    });
  };
  return (
    <div>
      <label className={formLabel}>{draft.form_type === 'GROUP' ? 'Event (optional)' : 'Event *'}</label>
      <select value={draft.event_id} onChange={(event) => choose(event.target.value)} className={formInput(dark, Boolean(errors.event_id))}>
        <option value="">{eventsLoading ? 'Loading events…' : '-- Choose an event --'}</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.name} ({event.is_special ? 'Special' : 'Regular'} · ₹{event.registration_fee || 0})
          </option>
        ))}
      </select>
      {errors.event_id ? (
        <p className={formError}>{errors.event_id}</p>
      ) : (
        <p className={formHint(dark)}>
          {draft.form_type === 'GROUP'
            ? 'Leave empty to let the leader choose any pass or event for each member.'
            : 'Parent events are hidden. Pick the specific sub-event.'}
        </p>
      )}
    </div>
  );
}

export default function FormCoreFields({ draft, errors, dark, mode, events, eventsLoading, linkedEventFee, onPatch }: FormCoreFieldsProps) {
  const type = draft.form_type;
  const feeLabel = type === 'GROUP' ? 'Event fee per member (₹)' : 'Fee per participant (₹)';
  const feeHint =
    type === 'GROUP'
      ? `Charged per member on top of their pass.${linkedEventFee !== undefined ? ` Standard event fee: ₹${linkedEventFee}.` : ''}`
      : 'Price for everyone using this form. Set 0 for free entry.';

  return (
    <div className="space-y-4">
      {mode === 'create' && type !== 'CONTINGENT' && (
        <EventPicker draft={draft} errors={errors} dark={dark} events={events} eventsLoading={eventsLoading} onPatch={onPatch} />
      )}

      <div>
        <label className={formLabel}>Title{mode === 'edit' ? ' *' : ''}</label>
        <input
          value={draft.title}
          onChange={(event) => onPatch({ title: event.target.value })}
          placeholder={type === 'CONTINGENT' ? 'e.g. NIT Patna Contingent' : 'e.g. IIT Patna Special Batch'}
          className={formInput(dark, Boolean(errors.title))}
        />
        {errors.title && <p className={formError}>{errors.title}</p>}
      </div>

      <div>
        <label className={formLabel}>Description / instructions</label>
        <textarea
          rows={2}
          value={draft.description}
          onChange={(event) => onPatch({ description: event.target.value })}
          placeholder="Shown on the registration page"
          className={formInput(dark)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={formLabel}>Target college</label>
          <input
            value={draft.target_college}
            onChange={(event) => onPatch({ target_college: event.target.value })}
            placeholder="e.g. NIT Patna"
            className={formInput(dark)}
          />
        </div>
        <div>
          <label className={formLabel}>{type === 'EVENT' ? 'Max capacity *' : 'Max members *'}</label>
          <input
            type="number"
            min={1}
            value={draft.max_capacity}
            onChange={(event) => onPatch({ max_capacity: event.target.value })}
            className={formInput(dark, Boolean(errors.max_capacity))}
          />
          {errors.max_capacity && <p className={formError}>{errors.max_capacity}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {type === 'EVENT' || (type === 'GROUP' && draft.event_id) ? (
          <div>
            <label className={formLabel}>{feeLabel}</label>
            <input
              type="number"
              min={0}
              value={draft.total_amount}
              onChange={(event) => onPatch({ total_amount: event.target.value })}
              className={formInput(dark, Boolean(errors.total_amount))}
            />
            {errors.total_amount ? <p className={formError}>{errors.total_amount}</p> : <p className={formHint(dark)}>{feeHint}</p>}
          </div>
        ) : (
          <div className={`p-3 rounded-xl border text-[11px] leading-relaxed ${dark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-500'}`}>
            {type === 'GROUP'
              ? 'The leader picks passes, events and stay for each member and pays the normal prices.'
              : 'Contingents pay only for passes and beds. Event registrations are free and the leader can enter members into any event.'}
          </div>
        )}
        <div>
          <label className={formLabel}>Expires at (IST)</label>
          <input
            type="datetime-local"
            value={draft.expires_at}
            onChange={(event) => onPatch({ expires_at: event.target.value })}
            className={formInput(dark, Boolean(errors.expires_at))}
          />
          {errors.expires_at ? (
            <p className={formError}>{errors.expires_at}</p>
          ) : (
            <p className={formHint(dark)}>
              Optional auto-close.
              {draft.expires_at && (
                <button type="button" onClick={() => onPatch({ expires_at: '' })} className="ml-2 font-semibold text-amber-500 hover:underline cursor-pointer">
                  Clear
                </button>
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
