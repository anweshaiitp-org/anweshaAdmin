'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import type { Event } from '@/types/events';
import type { FormType } from '@/types/fest';
import type { CustomFormDetail } from '@/types/forms';
import { createForm } from '@/lib/formService';
import { errorMessage } from '@/lib/festFormat';
import Dialog from '@/components/ui/Dialog';
import { primary, secondary } from '@/components/ui/styles';
import FestOptionsFields from './FestOptionsFields';
import FormCoreFields from './FormCoreFields';
import FormPaymentFields from './FormPaymentFields';
import FormTypeSelector from './FormTypeSelector';
import { emptyFormDraft, isFestFormType, toCreatePayload, validateFormDraft, type FormDraft } from './formDraft';

interface CreateFormModalProps {
  dark?: boolean;
  events: Event[];
  eventsLoading: boolean;
  initialValues?: Partial<FormDraft>;
  subtitle?: string;
  onClose: () => void;
  onCreated: (form: CustomFormDetail) => void;
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h4 className="border-t border-line pt-4 text-sm font-semibold">{children}</h4>;
}

export default function CreateFormModal({ dark, events, eventsLoading, initialValues, subtitle, onClose, onCreated }: CreateFormModalProps) {
  const [draft, setDraft] = useState<FormDraft>(() => ({ ...emptyFormDraft(initialValues?.form_type), ...initialValues }));
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const selectableEvents = useMemo(() => events.filter((event) => !event.is_parent), [events]);
  const errors = useMemo(() => validateFormDraft(draft, 'create'), [draft]);
  const visibleErrors = showErrors ? errors : {};

  const patch = (update: Partial<FormDraft>) => setDraft((current) => ({ ...current, ...update }));

  const changeType = (type: FormType) =>
    setDraft((current) => ({
      ...current,
      form_type: type,
      allow_accommodation: type === 'CONTINGENT',
      allow_pay_later: type === 'CONTINGENT' ? current.allow_pay_later : false,
      event_id: type === 'CONTINGENT' ? '' : current.event_id
    }));

  const needsRequest = draft.form_type === 'CONTINGENT' && !draft.request_id;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (needsRequest) {
      toast.error('Create contingent forms from the request the college sent on the website');
      return;
    }
    setShowErrors(true);
    if (Object.keys(errors).length) {
      toast.error('Fix the highlighted fields');
      return;
    }
    setSubmitting(true);
    try {
      const { form } = await createForm(toCreatePayload(draft));
      toast.success('Form created');
      onCreated(form);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to create form'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      title="New form"
      description={subtitle}
      onClose={onClose}
      busy={submitting}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} disabled={submitting} className={secondary}>Cancel</button>
          <button type="submit" form="new-form" disabled={submitting || needsRequest} className={primary}>{submitting ? 'Creating' : 'Create form'}</button>
        </>
      }
    >
        <form id="new-form" onSubmit={submit} className="space-y-4">
          <div>
            <FormTypeSelector value={draft.form_type} onChange={changeType} />
            <p className={needsRequest ? 'mt-2 text-sm text-amber-700 dark:text-amber-300' : 'mt-2 text-xs text-ink-3'}>
              {needsRequest ? 'A contingent starts with a request from the website. Open it under Team requests and create the form there.' : 'The type cannot be changed later.'}
            </p>
          </div>

          <Heading>Details</Heading>
          <FormCoreFields
            draft={draft}
            errors={visibleErrors}
            dark={dark}
            mode="create"
            events={selectableEvents}
            eventsLoading={eventsLoading}
            onPatch={patch}
          />

          {isFestFormType(draft.form_type) && (
            <>
              <Heading>{draft.form_type === 'GROUP' ? 'Group options' : 'Contingent options'}</Heading>
              <FestOptionsFields mode="create" draft={draft} errors={visibleErrors} dark={dark} onPatch={patch} />
            </>
          )}

          <Heading>Payment & status</Heading>
          <FormPaymentFields draft={draft} errors={visibleErrors} dark={dark} onPatch={patch} />
        </form>
    </Dialog>
  );
}
