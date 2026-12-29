'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiTrash2, FiUserX } from 'react-icons/fi';
import type { Event } from '@/types/events';
import type { CustomFormDetail } from '@/types/forms';
import { useAccess } from '@/context/AccessContext';
import { useKeptState } from '@/hooks/useKeptState';
import { errorText, plural } from '@/lib/format';
import { deleteForm, updateForm } from '@/lib/formService';
import SaveBar from '@/components/ui/SaveBar';
import Section from '@/components/ui/Section';
import { NoAccess } from '@/components/ui/States';
import { button } from '@/components/ui/styles';
import { useConfirm } from '@/components/ui/useConfirm';
import FestOptionsFields from './FestOptionsFields';
import FormCoreFields from './FormCoreFields';
import FormPaymentFields from './FormPaymentFields';
import { draftFromForm, isFestFormType, toUpdatePayload, validateFormDraft, type FormDraft } from './formDraft';

interface Props {
  form: CustomFormDetail;
  event: Event | null;
  /** People on the form, when that is known better than its seat count. */
  members?: number;
  onSaved: (form: CustomFormDetail) => void;
}

const danger = `${button} shrink-0 border border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-500/10`;

export default function FormSettings({ form, event, members = 0, onSaved }: Props) {
  const router = useRouter();
  const { can } = useAccess();
  const [confirm, dialog] = useConfirm();
  const original = useMemo(() => draftFromForm(form), [form]);
  // Edits that are not saved yet survive a look at another page
  const [edits, setEdits] = useKeptState<Partial<FormDraft>>(`form-edits-${form.form_id}`, {});
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const draft = useMemo(() => ({ ...original, ...edits }), [original, edits]);
  const errors = useMemo(() => validateFormDraft(draft, 'edit', form.current_uses), [draft, form.current_uses]);

  if (!can('forms:manage')) return <NoAccess permission="forms:manage" />;

  const group = isFestFormType(form.form_type);
  const shownErrors = checked ? errors : {};
  const dirty = JSON.stringify(draft) !== JSON.stringify(original);
  const contingent = form.form_type === 'CONTINGENT';
  const leaderChanges = contingent && Boolean(form.leader_user_id) && draft.leader_email.trim().toLowerCase() !== (form.leader_email || '').toLowerCase();
  const people = Math.max(members, Number(form.current_uses) || 0);
  const patch = (update: Partial<FormDraft>) => setEdits({ ...edits, ...update });

  const run = async (work: () => Promise<void>, failed: string) => {
    setBusy(true);
    try { await work(); } catch (error) { toast.error(errorText(error, failed)); } finally { setBusy(false); }
  };

  const save = (submit: React.FormEvent) => {
    submit.preventDefault();
    setChecked(true);
    if (Object.keys(errors).length) { toast.error('Correct the marked fields.'); return; }
    void run(async () => {
      const { form: saved } = await updateForm(form.form_id, toUpdatePayload(draft));
      setEdits({});
      setChecked(false);
      onSaved(saved);
      toast.success('Settings saved.');
    }, 'The settings could not be saved.');
  };

  const resetLeader = async () => {
    const next = form.leader_email ? `Only ${form.leader_email} can sign up as the new leader.` : 'The next person who signs up through the link becomes the leader.';
    if (!(await confirm({ title: 'Remove the leader?', body: `The leader loses access to this form. Members stay. ${next}`, action: 'Remove leader' }))) return;
    await run(async () => {
      const { form: saved } = await updateForm(form.form_id, { reset_leader: true });
      onSaved(saved);
      toast.success('Leader removed.');
    }, 'The leader could not be removed.');
  };

  const remove = async () => {
    const stay = !group && people > 0 ? ` The ${plural(people, 'registration')} made with it stay.` : '';
    if (!(await confirm({ title: 'Delete this form?', body: `The link stops working. This cannot be undone.${stay}`, action: 'Delete form' }))) return;
    await run(async () => {
      await deleteForm(form.form_id);
      toast.success('Form deleted.');
      router.replace('/admin/forms');
    }, 'The form could not be deleted.');
  };

  const warning = 'text-sm text-amber-700 dark:text-amber-300';
  return (
    <div className="max-w-4xl space-y-5">
      <form onSubmit={save} className="space-y-5">
        <Section title="Details"><FormCoreFields draft={draft} errors={shownErrors} mode="edit" linkedEventFee={event?.registration_fee} onPatch={patch} /></Section>
        {group && (
          <Section title={contingent ? 'Contingent' : 'Group'}>
            <FestOptionsFields draft={draft} errors={shownErrors} onPatch={patch} />
            {leaderChanges && <p className={`mt-3 ${warning}`}>A new leader email removes the current leader from this form.</p>}
          </Section>
        )}
        <Section title="Payment and state"><FormPaymentFields draft={draft} errors={shownErrors} onPatch={patch} /></Section>
        <SaveBar kept shown={dirty} busy={busy} onDiscard={() => { setEdits({}); setChecked(false); }} />
      </form>

      <Section title="Careful">
        <div className="divide-y divide-line">
          {contingent && (
            <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink-2">{form.leader_user_id ? 'Remove the leader if the wrong person signed up. Members stay on the form.' : 'No leader has signed up yet.'}</p>
              <button type="button" disabled={busy || !form.leader_user_id} onClick={() => void resetLeader()} className={danger}><FiUserX size={15} /> Remove leader</button>
            </div>
          )}
          <div className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${contingent ? 'pt-4' : ''}`}>
            <p className="text-sm text-ink-2">{group && people > 0 ? `This form has ${plural(people, 'member')}, so it can only be closed.` : 'Delete the form and its link.'}</p>
            <button type="button" disabled={busy || (group && people > 0)} onClick={() => void remove()} className={danger}><FiTrash2 size={15} /> Delete form</button>
          </div>
        </div>
      </Section>
      {dialog}
    </div>
  );
}
