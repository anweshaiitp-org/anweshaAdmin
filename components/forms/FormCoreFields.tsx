import React from 'react';
import type { Event } from '@/types/events';
import type { FormDraft, FormDraftErrors } from './formDraft';
import { area } from '@/components/ui/styles';
import { formError, formHint, formInput, formLabel } from './formStyles';
import Select from '@/components/ui/Select';
import DateField from '@/components/ui/DateField';

interface FormCoreFieldsProps {
  draft: FormDraft;
  errors: FormDraftErrors;
  dark?: boolean;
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
      <label className={`${formLabel} ${draft.form_type === 'EVENT' ? 'needed' : ''}`}>{draft.form_type === 'GROUP' ? 'Event (optional)' : 'Event'}</label>
      <Select aria-required={draft.form_type === 'EVENT'} value={draft.event_id} onChange={(event) => choose(event.target.value)} className="w-full" invalid={Boolean(errors.event_id)}>
        <option value="">{eventsLoading ? 'Loading events' : 'Choose an event'}</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.name} (₹{event.registration_fee || 0})
          </option>
        ))}
      </Select>
      {errors.event_id ? (
        <p className={formError}>{errors.event_id}</p>
      ) : (
        <p className={formHint(dark)}>
          {draft.form_type === 'GROUP'
            ? 'For a team event, everyone who fills in this form is one team. Leave empty if they only need passes.'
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
        <label className={`${formLabel} ${mode === 'edit' ? 'needed' : ''}`}>Title</label>
        <input aria-required={mode === 'edit'}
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
          className={`${area} w-full`}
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
          <label className={`${formLabel} needed`}>{type === 'EVENT' ? 'Max capacity' : 'Max members'}</label>
          <input aria-required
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
            <label className={`${formLabel} needed`}>{feeLabel}</label>
            <input aria-required
              type="number"
              min={0}
              value={draft.total_amount}
              onChange={(event) => onPatch({ total_amount: event.target.value })}
              className={formInput(dark, Boolean(errors.total_amount))}
            />
            {errors.total_amount ? <p className={formError}>{errors.total_amount}</p> : <p className={formHint(dark)}>{feeHint}</p>}
          </div>
        ) : (
          <div className="rounded-lg bg-surface-2/60 p-3 text-xs text-ink-2">
            {type === 'GROUP'
              ? 'Each member picks a pass, and a stay if you allow it, at the normal prices.'
              : 'Contingents pay only for passes and beds. Event registrations are free and the leader can enter members into any event.'}
          </div>
        )}
        <div>
          <label className={formLabel}>Expires at (IST)</label>
          <DateField
            time defaultTime="23:59"
            value={draft.expires_at}
            onChange={(event) => onPatch({ expires_at: event.target.value })}
            invalid={Boolean(errors.expires_at)}
          />
          {errors.expires_at ? (
            <p className={formError}>{errors.expires_at}</p>
          ) : (
            <p className={formHint(dark)}>
              Optional auto-close.
              {draft.expires_at && (
                <button type="button" onClick={() => onPatch({ expires_at: '' })} className="ml-2 font-semibold text-accent-ink hover:underline">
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
