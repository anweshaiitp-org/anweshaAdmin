'use client';

import React, { useState } from 'react';
import { FiSend } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useRoles } from '@/hooks/useRoles';
import { inviteUser } from '@/lib/userService';
import { errorText } from '@/lib/format';
import BackLink from '@/components/ui/BackLink';
import PageHeader from '@/components/ui/PageHeader';
import { card, control, label, primary } from '@/components/ui/styles';

export default function InvitePage() {
  const roles = useRoles();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState('');

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!role) { toast.error('Choose a role.'); return; }
    setSending(true);
    setSent('');
    try {
      const res = await inviteUser({ email_id: email.trim(), assign_role: role, role });
      if (!res.success) throw new Error(res.message);
      setSent(email.trim());
      setEmail('');
      setRole('');
    } catch (err) {
      toast.error(errorText(err, 'The invitation could not be sent.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Invite staff" description="They get an email with a link that works for 24 hours, and set their own password." actions={<BackLink parent="/admin/users" />} />
      {sent && <p role="status" className="max-w-2xl rounded-lg bg-emerald-100 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200">Invitation sent to <span className="font-medium">{sent}</span>.</p>}
      <form onSubmit={send} className={`${card} max-w-2xl space-y-5 p-5`}>
        <div>
          <label htmlFor="invite-email" className={`${label} needed`}>Email</label>
          <input id="invite-email" type="email" required autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} className={`${control} w-full`} placeholder="name@example.com" />
        </div>
        <fieldset>
          <legend className={`${label} needed`}>Role</legend>
          <div className="divide-y divide-line overflow-hidden rounded-lg border border-line-strong">
            {roles.map((item) => (
              <label key={item.value} className={`flex cursor-pointer items-start gap-3 px-3.5 py-3 text-sm ${role === item.value ? 'bg-accent-soft' : 'hover:bg-surface-2'}`}>
                <input type="radio" name="role" checked={role === item.value} onChange={() => setRole(item.value)} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
                <span><span className="font-medium">{item.label}</span>{item.desc && <span className="block text-xs text-ink-2">{item.desc}</span>}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end"><button type="submit" className={primary} disabled={sending || !email.trim() || !role}><FiSend size={15} /> {sending ? 'Sending' : 'Send invitation'}</button></div>
      </form>
    </div>
  );
}
