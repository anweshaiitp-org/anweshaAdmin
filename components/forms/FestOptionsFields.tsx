import React from 'react';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import type { FormDraft, FormDraftErrors } from './formDraft';
import { formError, formHint, formInput, formLabel } from './formStyles';
import DateField from '@/components/ui/DateField';

interface FestOptionsFieldsProps {
  draft: FormDraft;
  errors: FormDraftErrors;
  dark?: boolean;
  onPatch: (patch: Partial<FormDraft>) => void;
}

export default function FestOptionsFields({ draft, errors, dark, onPatch }: FestOptionsFieldsProps) {
  if (draft.form_type === 'GROUP') {
    return (
      <ToggleSwitch
        label="Allow accommodation"
        description="Members can add a bed to their pass."
        isDark={dark}
        size="sm"
        checked={draft.allow_accommodation}
        onChange={(checked) => onPatch({ allow_accommodation: checked })}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <label className={formLabel}>Leader name</label>
        <input
          value={draft.leader_name}
          onChange={(event) => onPatch({ leader_name: event.target.value })}
          className={formInput(dark, Boolean(errors.leader_name))}
        />
        {errors.leader_name && <p className={formError}>{errors.leader_name}</p>}
      </div>

      <div>
        <label className={formLabel}>Leader email (optional)</label>
        <input
          type="email"
          value={draft.leader_email}
          onChange={(event) => onPatch({ leader_email: event.target.value })}
          placeholder="Only this email can sign up as the leader"
          className={formInput(dark, Boolean(errors.leader_email))}
        />
        {errors.leader_email ? (
          <p className={formError}>{errors.leader_email}</p>
        ) : (
          <p className={formHint(dark)}>Leave empty to let the first person who opens the link become the leader.</p>
        )}
      </div>

      <p className={formHint(dark)}>
        The leader is also the first member. Everyone gets the 3-day pass with accommodation, and the contingent pays later. Their passes work at the gate before payment.
      </p>

      <div className="max-w-sm">
        <label className={formLabel}>Payment due by (IST)</label>
        <DateField
          time defaultTime="23:59"
          value={draft.payment_due_at}
          onChange={(event) => onPatch({ payment_due_at: event.target.value })}
          invalid={Boolean(errors.payment_due_at)}
        />
        {errors.payment_due_at ? (
          <p className={formError}>{errors.payment_due_at}</p>
        ) : (
          <p className={formHint(dark)}>Pay-later orders still unpaid after this are shown as overdue.</p>
        )}
      </div>
    </div>
  );
}
