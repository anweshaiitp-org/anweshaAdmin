'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiCheck, FiRefreshCw, FiRotateCcw, FiTrash2, FiUserX } from 'react-icons/fi';
import type { CustomFormDetail } from '@/types/forms';
import type { Event } from '@/types/events';
import { deleteForm, updateForm } from '@/lib/formService';
import { errorMessage } from '@/lib/festFormat';
import ConfirmDialog from '@/components/fest/ConfirmDialog';
import FestOptionsFields from '../FestOptionsFields';
import FormCoreFields from '../FormCoreFields';
import FormPaymentFields from '../FormPaymentFields';
import { draftFromForm, toUpdatePayload, validateFormDraft, type FormDraft } from '../formDraft';
import { formSection } from '../formStyles';

interface FestFormSettingsProps {
  form: CustomFormDetail;
  event: Event | null;
  dark: boolean;
  canManage: boolean;
  memberCount: number;
  onSaved: (form: CustomFormDetail) => void;
}

const UNCLEARABLE: { key: 'leader_email' | 'payment_due_at' | 'transaction_id'; label: string }[] = [
  { key: 'leader_email', label: 'leader email' },
  { key: 'payment_due_at', label: 'payment due date' },
  { key: 'transaction_id', label: 'transaction ID' }
];

function Section({ dark, title, subtitle, children }: { dark: boolean; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className={formSection(dark)}>
      <div>
        <h3 className="text-base font-bold">{title}</h3>
        {subtitle && <p className={`text-xs mt-0.5 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

export default function FestFormSettings({ form, event, dark, canManage, memberCount, onSaved }: FestFormSettingsProps) {
  const router = useRouter();
  const original = useMemo(() => draftFromForm(form), [form]);
  const [draft, setDraft] = useState<FormDraft>(original);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [dialog, setDialog] = useState<'reset' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);

  const errors = useMemo(() => validateFormDraft(draft, 'edit', form.current_uses), [draft, form.current_uses]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(original), [draft, original]);
  const cleared = UNCLEARABLE.filter(({ key }) => original[key].trim() && !draft[key].trim() && (key !== 'payment_due_at' || draft.allow_pay_later));
  const leaderEmailChanged = Boolean(form.leader_user_id) && draft.leader_email.trim().toLowerCase() !== (form.leader_email || '').toLowerCase() && Boolean(draft.leader_email.trim());
  const patch = (update: Partial<FormDraft>) => setDraft((current) => ({ ...current, ...update }));
  const seatsUsed = Math.max(memberCount, Number(form.current_uses) || 0);

  if (!canManage) {
    return <div className={`${formSection(dark)} text-sm text-center`}>Only admins can change form settings.</div>;
  }

  const save = async (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    setShowErrors(true);
    if (Object.keys(errors).length) {
      toast.error('Fix the highlighted fields');
      return;
    }
    setSaving(true);
    try {
      const res = await updateForm(form.form_id, toUpdatePayload(draft));
      onSaved(res.form);
      setDraft(draftFromForm(res.form));
      setShowErrors(false);
      toast.success('Form settings saved');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDialog = async () => {
    setBusy(true);
    try {
      if (dialog === 'reset') {
        const res = await updateForm(form.form_id, { reset_leader: true });
        onSaved(res.form);
        toast.success('Leader reset. A new leader can sign up through the link.');
        setDialog(null);
      } else if (dialog === 'delete') {
        await deleteForm(form.form_id);
        toast.success('Form deleted');
        router.push('/admin/forms');
      }
    } catch (error) {
      toast.error(errorMessage(error, dialog === 'delete' ? 'Failed to delete form' : 'Failed to reset leader'));
    } finally {
      setBusy(false);
    }
  };

  const visibleErrors = showErrors ? errors : {};

  return (
    <div className="max-w-4xl space-y-6">
      <form onSubmit={save} className="space-y-6">
        <Section dark={dark} title="Details" subtitle={form.form_type === 'GROUP' ? `Linked event: ${event?.name || form.event_id}. The event and form type cannot be changed.` : 'The form type cannot be changed.'}>
          <FormCoreFields draft={draft} errors={visibleErrors} dark={dark} mode="edit" linkedEventFee={event?.registration_fee} onPatch={patch} />
        </Section>

        <Section dark={dark} title={form.form_type === 'GROUP' ? 'Group options' : 'Contingent options'}>
          <FestOptionsFields draft={draft} errors={visibleErrors} dark={dark} onPatch={patch} />
          {leaderEmailChanged && (
            <p className="flex items-start gap-2 text-xs font-medium text-amber-500">
              <FiAlertTriangle size={13} className="mt-0.5 shrink-0" /> Saving a different leader email removes the current leader&apos;s access. Only the new email can sign up.
            </p>
          )}
        </Section>

        <Section dark={dark} title="Payment & status">
          <FormPaymentFields draft={draft} errors={visibleErrors} dark={dark} onPatch={patch} />
        </Section>

        {cleared.length > 0 && (
          <p className="flex items-start gap-2 text-xs font-medium text-amber-500">
            <FiAlertTriangle size={13} className="mt-0.5 shrink-0" />
            The server keeps the existing {cleared.map(({ label }) => label).join(', ')} when the field is emptied. Enter a new value instead.
          </p>
        )}

        <div className={`sticky bottom-0 z-10 flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl border shadow-lg ${dark ? 'bg-gray-800/95 border-amber-500/30' : 'bg-white/95 border-amber-200'}`}>
          <span className={`text-xs ${dirty ? 'text-amber-500 font-semibold' : dark ? 'text-gray-400' : 'text-gray-500'}`}>{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={() => {
                setDraft(original);
                setShowErrors(false);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 ${dark ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}
            >
              <FiRotateCcw size={14} /> Discard
            </button>
            <button
              type="submit"
              disabled={!dirty || saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 shadow-lg shadow-amber-500/20 cursor-pointer disabled:opacity-50"
            >
              {saving ? <FiRefreshCw className="animate-spin" size={16} /> : <FiCheck size={16} />}
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
      </form>

      <Section dark={dark} title="Leader access" subtitle={form.leader_user_id ? 'A leader has signed up and manages this form from the portal.' : 'No leader has signed up yet.'}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className={`text-xs leading-relaxed ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
            Reset the leader if the wrong person signed up or the leader changed. Members already added stay on the form.
          </p>
          <button
            type="button"
            disabled={!form.leader_user_id}
            onClick={() => setDialog('reset')}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-amber-500/40 text-amber-500 hover:bg-amber-500/10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiUserX size={15} /> Reset leader
          </button>
        </div>
      </Section>

      <section className={`p-5 rounded-2xl border ${dark ? 'bg-rose-950/20 border-rose-900/40' : 'bg-rose-50/60 border-rose-200'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-rose-500">Delete form</h3>
            <p className={`text-xs mt-1 ${dark ? 'text-gray-400' : 'text-gray-600'}`}>
              {seatsUsed > 0 ? `This form has ${seatsUsed} member(s), so it cannot be deleted. Deactivate it instead.` : 'Permanently removes this registration link.'}
            </p>
          </div>
          <button
            type="button"
            disabled={seatsUsed > 0}
            onClick={() => setDialog('delete')}
            className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-600/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiTrash2 size={15} /> Delete form
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={dialog !== null}
        dark={dark}
        tone="danger"
        title={dialog === 'reset' ? 'Reset the leader?' : 'Delete this form?'}
        confirmLabel={dialog === 'reset' ? 'Reset leader' : 'Delete form'}
        busy={busy}
        onConfirm={confirmDialog}
        onCancel={() => !busy && setDialog(null)}
        message={
          dialog === 'reset'
            ? `The current leader loses access to the portal. ${form.leader_email ? `Only ${form.leader_email} can sign up as the new leader.` : 'The next person to sign up through the link becomes the leader.'}`
            : 'The registration link stops working. This cannot be undone.'
        }
      />
    </div>
  );
}
