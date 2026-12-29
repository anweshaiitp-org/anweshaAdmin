'use client';

import { useEffect, useState } from 'react';
import { useAccess } from '@/context/AccessContext';
import { fetchRoles } from '@/lib/roleService';
import { STAFF_ROLES } from '@/lib/roleNames';

export interface RoleOption { value: string; label: string; desc: string }

/** What an Admin may hand out. Everything above, and roles made in this portal, is for Super Admins. */
const ADMIN_MAY_GIVE = ['MODERATOR', 'ACCOMMODATION_ADMIN', 'JUNIOR_ADMIN', 'VOLUNTEER'];

/** The roles this person may give to someone else, with the ones made in this portal. */
export function useRoles(): RoleOption[] {
  const { isSuperAdmin } = useAccess();
  const [custom, setCustom] = useState<RoleOption[]>([]);
  useEffect(() => {
    if (!isSuperAdmin) return;
    let active = true;
    fetchRoles()
      .then((roles) => {
        if (active) setCustom(roles.filter((role) => role.role_id !== 'USER' && !STAFF_ROLES.some((item) => item.value === role.role_id)).map((role) => ({ value: role.role_id, label: role.name, desc: role.description })));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [isSuperAdmin]);
  return [...STAFF_ROLES.filter((role) => isSuperAdmin || ADMIN_MAY_GIVE.includes(role.value)), ...custom];
}
