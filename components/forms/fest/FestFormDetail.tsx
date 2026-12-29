'use client';

import React, { useCallback, useMemo } from 'react';
import type { Event } from '@/types/events';
import type { AdminFestFormDetail, AdminFestOrder } from '@/types/fest';
import type { CustomFormDetail } from '@/types/forms';
import { useAccess } from '@/context/AccessContext';
import { useFestResource } from '@/hooks/useFestResource';
import { useUrlState } from '@/hooks/useUrlState';
import { fetchAllEvents } from '@/lib/eventService';
import { fetchFestFormDetail } from '@/lib/festService';
import OrderDetailDrawer from '@/components/fest/OrderDetailDrawer';
import { ErrorState, NoAccess, TableSkeleton } from '@/components/ui/States';
import Tabs, { type TabItem } from '@/components/ui/Tabs';
import FormHeader from '../FormHeader';
import FormSettings from '../FormSettings';
import CouponsTab from './CouponsTab';
import FestFormSummary from './FestFormSummary';
import FestMembersTab from './FestMembersTab';
import FestOrdersTab, { type OrderFilter } from './FestOrdersTab';
import FestRegistrationsTab from './FestRegistrationsTab';

interface Props { form: CustomFormDetail; event: Event | null; onFormChange: (form: CustomFormDetail) => void; onRefresh: () => void; refreshing: boolean }

/** A group or contingent form: its members, their orders and event entries. */
export default function FestFormDetail({ form, event, onFormChange, onRefresh, refreshing }: Props) {
  const { can } = useAccess();
  const mayView = can('fest:*');
  const mayManage = can('fest:manage');
  const [tab, setTab] = useUrlState('tab', 'overview');
  const [filter, setFilter] = useUrlState('orders', 'ALL');
  const [openOrder, setOpenOrder] = useUrlState('order', '');

  const load = useCallback(() => fetchFestFormDetail(form.form_id), [form.form_id]);
  const { data, error, loading, reload, setData } = useFestResource<AdminFestFormDetail>(load, mayView, 'The members and orders could not be loaded.');
  const events = useFestResource<Event[]>(fetchAllEvents, mayView && tab === 'events' && can('events:*'), 'The events could not be loaded.');
  const closeOrder = useCallback(() => setOpenOrder(''), [setOpenOrder]);
  const onOrderUpdated = useCallback((order: AdminFestOrder) => {
    setData((current) => (current ? { ...current, orders: current.orders.map((item) => (item.order_id === order.order_id ? order : item)) } : current));
    reload();
  }, [reload, setData]);

  const members = useMemo(() => (data?.members || []).filter((member) => member.status !== 'CANCELLED').length, [data]);
  const tabs: TabItem<string>[] = [
    { value: 'overview', label: 'Overview' },
    { value: 'members', label: 'Members', count: data?.members.length },
    { value: 'orders', label: 'Orders', count: data?.orders.length },
    { value: 'events', label: 'Events', count: data ? data.registrations.solo.length + data.registrations.teams.length : undefined },
    ...(form.form_type === 'GROUP' && mayManage ? [{ value: 'coupons', label: 'Coupons' }] : []),
    ...(can('forms:manage') ? [{ value: 'settings', label: 'Settings' }] : []),
  ];

  const body = () => {
    if (tab === 'settings') return <FormSettings form={form} event={event} members={members} onSaved={(saved) => { onFormChange(saved); if (mayView) reload(); }} />;
    if (!mayView) return <NoAccess permission="fest:read" />;
    if (tab === 'coupons') return <CouponsTab formId={form.form_id} canManage={mayManage} />;
    if (!data) return error ? <ErrorState message={error} onRetry={reload} /> : <TableSkeleton />;
    if (tab === 'members') return <FestMembersTab formId={form.form_id} members={data.members} onOpenOrder={setOpenOrder} />;
    if (tab === 'orders') {
      return (
        <FestOrdersTab
          formId={form.form_id} orders={data.orders} paymentDueAt={data.form.payment_due_at} filter={filter as OrderFilter} canManage={mayManage}
          onFilter={setFilter} onOpen={(order) => setOpenOrder(order.order_id)} onUpdated={onOrderUpdated}
        />
      );
    }
    if (tab === 'events') return <FestRegistrationsTab formId={form.form_id} detail={data} events={events.data || []} />;
    return <FestFormSummary detail={data} onShowOverdue={() => { setFilter('OVERDUE'); setTab('orders'); }} />;
  };

  return (
    <div className="space-y-5">
      <FormHeader form={form} event={event} onChange={onFormChange} onRefresh={() => { onRefresh(); if (mayView) reload(); }} refreshing={refreshing || (mayView && loading)} />
      <Tabs label="Parts of this form" value={tab} onChange={setTab} items={tabs} />
      {body()}
      <OrderDetailDrawer orderId={openOrder || null} dark={false} canManage={mayManage} onClose={closeOrder} onUpdated={onOrderUpdated} paymentDueAt={data?.form.payment_due_at} />
    </div>
  );
}
