import React from 'react';
import ToggleSwitch from '@/components/forms/ToggleSwitch';
import type { FormDraft, FormDraftErrors } from './formDraft';
import PassTierPicker from './PassTierPicker';
import { formError, formHint, formInput, formLabel } from './formStyles';

interface FestOptionsFieldsProps {
  draft: FormDraft;
  errors: FormDraftErrors;
  dark: boolean;
  onPatch: (patch: Partial<FormDraft>) => void;
}

export default function FestOptionsFields({ draft, errors, dark, onPatch }: FestOptionsFieldsProps) {
  const contingent = draft.form_type === 'CONTINGENT';
  return (
    <div className="space-y-4">
      <div>
        <label className={formLabel}>Leader name{contingent ? '' : ' *'}</label>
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

      {contingent ? (
        <p className={formHint(dark)}>
          Every contingent member gets the 3-day pass with accommodation, and the contingent pays later. Their passes work at the gate before payment.
        </p>
      ) : (
      <div>
        <label className={formLabel}>Allowed pass types</label>
        <PassTierPicker value={draft.allowed_pass_tiers} dark={dark} onChange={(tiers) => onPatch({ allowed_pass_tiers: tiers })} />
      </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ToggleSwitch
          label="Require Aadhaar"
          description="Every member needs Aadhaar before checkout."
          isDark={dark}
          size="sm"
          checked={draft.require_aadhar}
          onChange={(checked) => onPatch({ require_aadhar: checked })}
        />
        {!contingent && (
        <ToggleSwitch
          label="Allow accommodation"
          description="Leader can add beds for members."
          isDark={dark}
          size="sm"
          checked={draft.allow_accommodation}
          onChange={(checked) => onPatch({ allow_accommodation: checked })}
        />
        )}
      </div>

      {contingent && (
            <div className="max-w-sm">
              <label className={formLabel}>Payment due by (IST)</label>
              <input
                type="datetime-local"
                value={draft.payment_due_at}
                onChange={(event) => onPatch({ payment_due_at: event.target.value })}
                className={formInput(dark, Boolean(errors.payment_due_at))}
              />
              {errors.payment_due_at ? (
                <p className={formError}>{errors.payment_due_at}</p>
              ) : (
                <p className={formHint(dark)}>Pay-later orders still unpaid after this are shown as overdue.</p>
              )}
            </div>
      )}
    </div>
  );
}
