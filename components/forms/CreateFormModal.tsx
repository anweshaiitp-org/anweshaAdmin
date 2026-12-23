'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiPlus, FiRefreshCw, FiX } from 'react-icons/fi';
import type { Event } from '@/types/events';
import type { FormType } from '@/types/fest';
import type { CustomFormDetail } from '@/types/forms';
import { createForm } from '@/lib/formService';
import { errorMessage } from '@/lib/festFormat';
import FestOptionsFields from './FestOptionsFields';
import FormCoreFields from './FormCoreFields';
import FormPaymentFields from './FormPaymentFields';
import FormTypeSelector from './FormTypeSelector';
import { emptyFormDraft, isFestFormType, toCreatePayload, validateFormDraft, type FormDraft } from './formDraft';

interface CreateFormModalProps {
  dark: boolean;
  events: Event[];
  eventsLoading: boolean;
  initialValues?: Partial<FormDraft>;
  subtitle?: string;
  onClose: () => void;
  onCreated: (form: CustomFormDetail) => void;
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 pt-2">{children}</h4>;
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
    <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className={`w-full max-w-2xl my-8 rounded-2xl border shadow-2xl ${dark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}>
        <div className={`flex items-center justify-between px-6 py-4 border-b ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="min-w-0">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <FiPlus className="text-amber-500" /> Create registration form
            </h3>
            {subtitle && <p className={`text-xs mt-0.5 truncate ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} disabled={submitting} className="text-gray-400 hover:text-gray-200 p-1 cursor-pointer" title="Close">
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <Heading>Form type</Heading>
            <p className={`text-[11px] mb-2 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>The type cannot be changed after the form is created.</p>
            <FormTypeSelector value={draft.form_type} dark={dark} onChange={changeType} />
            {needsRequest && (
              <p className="mt-2 text-xs font-semibold text-amber-500">
                A contingent starts with a request from the website. Open it under Fest → Requests and create the form there.
              </p>
            )}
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
              <FestOptionsFields draft={draft} errors={visibleErrors} dark={dark} onPatch={patch} />
            </>
          )}

          <Heading>Payment & status</Heading>
          <FormPaymentFields draft={draft} errors={visibleErrors} dark={dark} onPatch={patch} />

          <div className={`flex justify-end gap-3 pt-4 border-t ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className={`px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${dark ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || needsRequest}
              className="inline-flex items-center gap-2 px-5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold rounded-xl text-sm shadow cursor-pointer"
            >
              {submitting && <FiRefreshCw className="animate-spin" size={14} />}
              {submitting ? 'Creating…' : 'Create form'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
