'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFestAccess } from '@/hooks/useFestAccess';
import TeamRequestsView from '@/components/fest/requests/TeamRequestsView';
import PageHeader from '@/components/ui/PageHeader';

export default function TeamRequestsPage() {
  const { isDarkMode: dark } = useAuth();
  const { canManage } = useFestAccess();
  return (
    <div className="space-y-5">
      <PageHeader title="Team requests" description="Colleges that want to register as a group or a contingent." />
      <TeamRequestsView dark={dark} canManage={canManage} />
    </div>
  );
}
