import { useAccess } from '@/context/AccessContext';

export function useFestAccess() {
  const { can } = useAccess();
  return { isLoading: false, canView: can('fest:read'), canManage: can('fest:manage') };
}
