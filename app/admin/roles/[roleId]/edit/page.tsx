'use client';

import { useParams } from 'next/navigation';
import RoleForm from '@/components/roles/RoleForm';

export default function EditRolePage() {
  const { roleId } = useParams<{ roleId: string }>();
  return <RoleForm roleId={decodeURIComponent(roleId)} />;
}
