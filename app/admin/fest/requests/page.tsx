'use client';

import React, { use } from 'react';
import { useRouter } from 'next/navigation';
import { FiFileText, FiInbox, FiShoppingBag } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import Unauthorized from '@/app/unauthorised/page';
import { useFestAccess } from '@/hooks/useFestAccess';
import FestPageHeader from '@/components/fest/FestPageHeader';
import LoadingBlock from '@/components/fest/LoadingBlock';
import TeamRequestsView, { TEAM_REQUEST_VIEWS, type TeamRequestView } from '@/components/fest/requests/TeamRequestsView';

type SearchParams = { [key: string]: string | string[] | undefined };

const resolveView = (params: SearchParams): TeamRequestView => {
  const status = typeof params.status === 'string' ? params.status.toUpperCase() : '';
  return TEAM_REQUEST_VIEWS.includes(status as TeamRequestView) ? (status as TeamRequestView) : 'NEW';
};

export default function TeamRequestsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = use(searchParams);
  const router = useRouter();
  const { isDarkMode: dark } = useAuth();
  const { canView, canManage, isLoading } = useFestAccess();

  if (isLoading) return <LoadingBlock label="Checking access…" dark={dark} />;
  if (!canView) return <Unauthorized />;

  const changeView = (view: TeamRequestView) =>
    router.replace(`/admin/fest/requests?status=${view.toLowerCase()}`, { scroll: false });

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-12">
      <FestPageHeader
        icon={FiInbox}
        title="Team Requests"
        subtitle="Contingent and group registration requests from colleges. Contact the leader, create their registration form and record the outcome."
        links={[
          { href: '/admin/forms', label: 'Forms', icon: FiFileText },
          { href: '/admin/fest/orders', label: 'Fest orders', icon: FiShoppingBag }
        ]}
      />
      <TeamRequestsView dark={dark} canManage={canManage} initialView={resolveView(params)} onViewChange={changeView} />
    </div>
  );
}
