'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import { FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useGoBack } from '@/hooks/useGoBack';
import { createRole, deleteRole, fetchPermissionCatalogue, fetchRole, updateRole, type RoleRecord } from '@/lib/roleService';
import { SUPER_ADMIN, type Permission } from '@/lib/access';
import { errorText, plural } from '@/lib/format';
import BackLink from '@/components/ui/BackLink';
import Field from '@/components/ui/Field';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';
import { ErrorState, PageSkeleton } from '@/components/ui/States';
import { useConfirm } from '@/components/ui/useConfirm';
import { control, primary, secondary } from '@/components/ui/styles';
import PermissionPicker from './PermissionPicker';

const LIST = '/admin/roles';
const EMPTY: RoleRecord = { role_id: '', name: '', description: '', permissions: [] };

/** Creates a role, or edits the one with `roleId`. */
export default function RoleForm({ roleId }: { roleId?: string }) {
  const goBack = useGoBack(LIST);
  const [catalogue, setCatalogue] = useState<Permission[]>([]);
  const [saved, setSaved] = useState<RoleRecord | null>(null);
  const [form, setForm] = useState<RoleRecord>(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const changed = saved !== null && JSON.stringify(form) !== JSON.stringify(saved);
  useUnsaved(changed && !saving);

  const load = useCallback(async () => {
    setError('');
    try {
      const [permissions, role] = await Promise.all([fetchPermissionCatalogue(), roleId ? fetchRole(roleId) : EMPTY]);
      setCatalogue(permissions);
      setSaved(role);
      setForm(role);
    } catch (err) {
      setError(errorText(err, 'The role could not be loaded.'));
    }
  }, [roleId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!saved) return <PageSkeleton />;

  const locked = saved.role_id === SUPER_ADMIN;
  const code = roleId || form.name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !code) { toast.error('Enter a name that has letters or numbers.'); return; }
    if (form.permissions.length === 0) { toast.error('Choose at least one permission.'); return; }
    setSaving(true);
    const role = { name: form.name.trim(), description: form.description.trim(), permissions: form.permissions };
    try {
      if (roleId) await updateRole(roleId, role);
      else await createRole({ role_id: code, ...role });
      toast.success(roleId ? 'Role saved.' : 'Role created.');
      goBack();
    } catch (err) {
      toast.error(errorText(err, 'The role could not be saved.'));
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!roleId) return;
    const yes = await confirm({ title: 'Delete this role?', body: <>People with the role <span className="font-medium text-ink">{saved.name}</span> lose the access it gave them. This cannot be undone.</>, action: 'Delete' });
    if (!yes) return;
    try {
      await deleteRole(roleId);
      toast.success('Role deleted.');
      goBack();
    } catch (err) {
      toast.error(errorText(err, 'The role could not be deleted.'));
    }
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <PageHeader
        title={roleId ? saved.name : 'New role'}
        description={roleId && <span className="font-mono">{roleId}</span>}
        actions={
          <>
            <BackLink parent={LIST} />
            {roleId && !saved.is_system && <IconButton icon={FiTrash2} label="Delete role" tone="danger" onClick={() => void remove()} />}
          </>
        }
      />
      {locked && <p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink-2">A Super Admin can always do everything. This role cannot be changed.</p>}
      <Section title="About the role">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field title="Name" needed hint={!roleId && code ? <>Saved as <span className="font-mono">{code}</span></> : undefined}>
            <input value={form.name} disabled={locked} maxLength={60} onChange={(event) => setForm({ ...form, name: event.target.value })} className={`${control} w-full`} placeholder="For example Finance team" />
          </Field>
          <Field title="What it is for"><input value={form.description} disabled={locked} maxLength={200} onChange={(event) => setForm({ ...form, description: event.target.value })} className={`${control} w-full`} /></Field>
        </div>
      </Section>
      {!locked && <h2 className="needed text-sm font-semibold">Permissions</h2>}
      {!locked && <PermissionPicker catalogue={catalogue} chosen={form.permissions} onChange={(permissions) => setForm((previous) => ({ ...previous, permissions }))} />}
      {!locked && (
        <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-line bg-canvas py-3">
          <span className="text-sm text-ink-2">{plural(form.permissions.length, 'permission')} chosen</span>
          <div className="flex gap-2">
            <button type="button" className={secondary} onClick={goBack} disabled={saving}>Cancel</button>
            <button type="submit" className={primary} disabled={saving || !changed}>{saving ? 'Saving' : roleId ? 'Save' : 'Create role'}</button>
          </div>
        </div>
      )}
      {confirmDialog}
    </form>
  );
}
