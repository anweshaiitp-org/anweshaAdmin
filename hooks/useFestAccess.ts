import { useAuth } from '@/context/AuthContext';
import { FEST_ADMIN_ROLES, FEST_VIEW_ROLES } from '@/lib/festConstants';

export function useFestAccess() {
  const { user, isLoading } = useAuth();
  const role = user?.role || '';
  return {
    isLoading,
    canView: FEST_VIEW_ROLES.includes(role),
    canManage: FEST_ADMIN_ROLES.includes(role)
  };
}
