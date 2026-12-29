import type { CreateFormPayload, CustomFormDetail, UpdateFormPayload } from '@/types/forms';
import type { FormType } from '@/types/fest';
import { istInputToIso, isoToIstInput } from '@/lib/festFormat';
import { paymentLinkError } from '@/lib/paymentLinks';

export interface FormDraft {
  /** The website request a contingent form is created from. */
  request_id?: string;
  form_type: FormType;
  event_id: string;
  title: string;
  description: string;
  target_college: string;
  max_capacity: string;
  total_amount: string;
  is_prepaid: boolean;
  transaction_id: string;
  expires_at: string;
  is_active: boolean;
  leader_name: string;
  leader_email: string;
  /** What a group has already paid the team. */
  prepaid_amount: string;
  allow_accommodation: boolean;
  allow_pay_later: boolean;
  payment_due_at: string;
  payment_link: string;
}

export type FormDraftErrors = Partial<Record<keyof FormDraft, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isFestFormType = (type?: FormType): type is 'GROUP' | 'CONTINGENT' => type === 'GROUP' || type === 'CONTINGENT';

export const emptyFormDraft = (type: FormType = 'EVENT'): FormDraft => ({
  form_type: type,
  event_id: '',
  title: '',
  description: '',
  target_college: '',
  max_capacity: '50',
  total_amount: '0',
  is_prepaid: false,
  transaction_id: '',
  expires_at: '',
  is_active: true,
  leader_name: '',
  leader_email: '',
  prepaid_amount: '',
  allow_accommodation: type === 'CONTINGENT',
  allow_pay_later: type === 'CONTINGENT',
  payment_due_at: '',
  payment_link: ''
});

export const draftFromForm = (form: CustomFormDetail): FormDraft => {
  const type = form.form_type || 'EVENT';
  return {
    form_type: type,
    event_id: form.event_id || '',
    title: form.title || '',
    description: form.description || '',
    target_college: form.target_college || '',
    max_capacity: String(form.max_capacity ?? 1),
    total_amount: String(form.total_amount ?? 0),
    is_prepaid: Boolean(form.is_prepaid),
    transaction_id: form.transaction_id || '',
    expires_at: isoToIstInput(form.expires_at),
    is_active: Boolean(form.is_active),
    leader_name: form.leader_name || '',
    leader_email: form.leader_email || '',
    prepaid_amount: form.prepaid_amount === undefined ? '' : String(form.prepaid_amount),
    allow_accommodation: type === 'CONTINGENT' || Boolean(form.allow_accommodation),
    allow_pay_later: type === 'CONTINGENT',
    payment_due_at: isoToIstInput(form.payment_due_at),
    payment_link: form.payment_link || ''
  };
};

export const validateFormDraft = (draft: FormDraft, mode: 'create' | 'edit', currentUses = 0): FormDraftErrors => {
  const errors: FormDraftErrors = {};
  if (mode === 'create' && draft.form_type === 'EVENT' && !draft.event_id) errors.event_id = 'Select an event';
  if (mode === 'edit' && !draft.title.trim()) errors.title = 'Enter a title';
  const capacity = Number(draft.max_capacity);
  if (!Number.isInteger(capacity) || capacity < 1) errors.max_capacity = 'Enter a whole number of at least 1';
  else if (capacity < currentUses) errors.max_capacity = `Cannot be below the ${currentUses} seats already used`;
  if (draft.form_type !== 'CONTINGENT') {
    const amount = Number(draft.total_amount);
    if (draft.total_amount.trim() === '' || !Number.isFinite(amount) || amount < 0) errors.total_amount = 'Enter an amount of 0 or more';
  }
  if (draft.form_type === 'CONTINGENT' && draft.leader_email.trim() && !EMAIL_PATTERN.test(draft.leader_email.trim())) {
    errors.leader_email = 'Enter a valid email address';
  }
  if (draft.form_type === 'CONTINGENT') {
    const linkError = paymentLinkError(draft.payment_link);
    if (linkError) errors.payment_link = linkError;
  }
  if (draft.form_type === 'GROUP' && draft.is_active && !(Number(draft.prepaid_amount) > 0)) {
    errors.prepaid_amount = 'Enter the amount they have paid';
  }
  if (draft.expires_at && !istInputToIso(draft.expires_at)) errors.expires_at = 'Enter a valid date';
  if (draft.form_type === 'CONTINGENT' && draft.payment_due_at && !istInputToIso(draft.payment_due_at)) {
    errors.payment_due_at = 'Enter a valid date';
  }
  return errors;
};

const festOptions = (draft: FormDraft) => {
  if (draft.form_type === 'GROUP') {
    return { allow_accommodation: draft.allow_accommodation, prepaid_amount: Number(draft.prepaid_amount) || null };
  }
  if (draft.form_type !== 'CONTINGENT') return {};
  return {
    leader_name: draft.leader_name.trim(),
    leader_email: draft.leader_email.trim().toLowerCase(),
    allow_accommodation: draft.allow_accommodation,
    payment_link: draft.payment_link.trim(),
    allow_pay_later: draft.allow_pay_later,
    payment_due_at: draft.allow_pay_later ? istInputToIso(draft.payment_due_at) : ''
  };
};

const commonFields = (draft: FormDraft) => ({
  title: draft.title.trim(),
  description: draft.description.trim(),
  target_college: draft.target_college.trim(),
  max_capacity: Number(draft.max_capacity),
  is_prepaid: draft.form_type === 'GROUP' || (draft.form_type === 'EVENT' && draft.is_prepaid),
  transaction_id: draft.transaction_id.trim(),
  expires_at: istInputToIso(draft.expires_at),
  is_active: draft.is_active
});

export const toCreatePayload = (draft: FormDraft): CreateFormPayload => ({
  form_type: draft.form_type,
  ...(draft.form_type === 'CONTINGENT' && draft.request_id ? { request_id: draft.request_id } : {}),
  ...(draft.form_type === 'CONTINGENT' ? {} : { event_id: draft.event_id || undefined, total_amount: Number(draft.total_amount) }),
  ...commonFields(draft),
  ...festOptions(draft)
});

export const toUpdatePayload = (draft: FormDraft): UpdateFormPayload => ({
  ...commonFields(draft),
  ...(draft.form_type === 'CONTINGENT' ? {} : { total_amount: Number(draft.total_amount) }),
  ...festOptions(draft)
});
