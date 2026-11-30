'use client';

import React, { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { FiActivity, FiAward, FiEdit3, FiRefreshCw, FiShoppingBag, FiTag, FiUsers } from 'react-icons/fi';
import type { CustomFormDetail } from '@/types/forms';
import type { Event } from '@/types/events';
import type { AdminFestFormDetail, AdminFestOrder } from '@/types/fest';
import { useAuth } from '@/context/AuthContext';
import { useFestAccess } from '@/hooks/useFestAccess';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchFestFormDetail } from '@/lib/festService';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { updateForm } from '@/lib/formService';
import { errorMessage } from '@/lib/festFormat';
import ErrorState from '@/components/events/ErrorState';
import LoadingBlock from '@/components/fest/LoadingBlock';
import OrderDetailDrawer from '@/components/fest/OrderDetailDrawer';
import { festGhostButton, festTab } from '@/components/fest/styles';
import ShareFormModal from '@/components/forms/ShareFormModal';
import CouponsTab from './CouponsTab';
import FestFormHeader from './FestFormHeader';
import FestFormSettings from './FestFormSettings';
import FestFormSummary from './FestFormSummary';
import FestMembersTab from './FestMembersTab';
import FestOrdersTab, { type OrderFilter } from './FestOrdersTab';
import FestRegistrationsTab from './FestRegistrationsTab';

type Tab = 'overview' | 'members' | 'orders' | 'events' | 'coupons' | 'settings';

interface FestFormDetailProps {
  form: CustomFormDetail;
  event: Event | null;
  onFormChange: (form: CustomFormDetail) => void;
}

const loadEvents = async () => {
  const [regular, special] = await Promise.allSettled([fetchEvents(), fetchSpecialEvents()]);
  return [
    ...(regular.status === 'fulfilled' ? regular.value.events || [] : []),
    ...(special.status === 'fulfilled' ? special.value.events || [] : [])
  ];
};

export default function FestFormDetail({ form, event, onFormChange }: FestFormDetailProps) {
  const { isDarkMode: dark } = useAuth();
  const { canManage } = useFestAccess();
  const loader = useCallback(() => fetchFestFormDetail(form.form_id), [form.form_id]);
  const detail = useFestResource<AdminFestFormDetail>(loader, true, 'Failed to load registration details');
  const events = useFestResource<Event[]>(loadEvents, true, 'Failed to load events');
  const [tab, setTab] = useState<Tab>('overview');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('ALL');
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const closeOrder = useCallback(() => setOpenOrderId(null), []);
  const reloadDetail = detail.reload;
  const setDetailData = detail.setData;

  const onOrderUpdated = useCallback(
    (order: AdminFestOrder) => {
      setDetailData((current) => (current ? { ...current, orders: current.orders.map((entry) => (entry.order_id === order.order_id ? order : entry)) } : current));
      reloadDetail();
    },
    [reloadDetail, setDetailData]
  );

  const toggleActive = async () => {
    try {
      const res = await updateForm(form.form_id, { is_active: !form.is_active });
      onFormChange(res.form);
      toast.success(`Form marked as ${res.form.is_active ? 'active' : 'inactive'}`);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to update status'));
    }
  };

  const data = detail.data;
  const tabs: { id: Tab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: FiActivity },
    { id: 'members', label: 'Members', icon: FiUsers, count: data?.members.length },
    { id: 'orders', label: 'Orders', icon: FiShoppingBag, count: data?.orders.length },
    { id: 'events', label: 'Event registrations', icon: FiAward, count: data ? data.registrations.solo.length + data.registrations.teams.length : undefined },
    ...(form.form_type === 'GROUP' ? [{ id: 'coupons' as const, label: 'Coupons', icon: FiTag }] : []),
    { id: 'settings', label: 'Settings', icon: FiEdit3 }
  ];

  const renderTab = () => {
    if (tab === 'settings') {
      return (
        <FestFormSettings
          form={form}
          event={event}
          dark={dark}
          canManage={canManage}
          memberCount={data ? data.members.filter((member) => member.status !== 'CANCELLED').length : 0}
          onSaved={(updated) => {
            onFormChange(updated);
            reloadDetail();
          }}
        />
      );
    }
    if (tab === 'coupons') return <CouponsTab formId={form.form_id} dark={dark} canManage={canManage} />;
    if (detail.loading && !data) return <LoadingBlock label="Loading members and orders…" dark={dark} />;
    if (detail.error && !data) return <ErrorState message={detail.error} onRetry={reloadDetail} />;
    if (!data) return null;
    if (tab === 'members') return <FestMembersTab formId={form.form_id} members={data.members} dark={dark} onOpenOrder={setOpenOrderId} />;
    if (tab === 'orders') {
      return (
        <FestOrdersTab
          formId={form.form_id}
          orders={data.orders}
          paymentDueAt={data.form.payment_due_at}
          filter={orderFilter}
          dark={dark}
          canManage={canManage}
          onFilter={setOrderFilter}
          onOpen={(order) => setOpenOrderId(order.order_id)}
          onUpdated={onOrderUpdated}
        />
      );
    }
    if (tab === 'events') return <FestRegistrationsTab formId={form.form_id} detail={data} events={events.data || []} dark={dark} />;
    return (
      <FestFormSummary
        detail={data}
        dark={dark}
        onShowOverdue={() => {
          setOrderFilter('OVERDUE');
          setTab('orders');
        }}
      />
    );
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 space-y-6 ${dark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <FestFormHeader form={form} event={event} dark={dark} canManage={canManage} onToggleActive={toggleActive} onShare={() => setShareOpen(true)} />

      <div className={`flex items-center justify-between gap-2 border-b ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex items-center gap-1 overflow-x-auto">
          {tabs.map(({ id, label, icon: Icon, count }) => (
            <button key={id} type="button" onClick={() => setTab(id)} className={festTab(tab === id, dark)}>
              <Icon size={15} /> {label}
              {count !== undefined && <span className="text-xs opacity-70">({count})</span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={reloadDetail} disabled={detail.loading} className={`${festGhostButton(dark)} mb-2 shrink-0`} title="Refresh members and orders">
          <FiRefreshCw size={14} className={detail.loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {renderTab()}

      <OrderDetailDrawer
        orderId={openOrderId}
        dark={dark}
        canManage={canManage}
        onClose={closeOrder}
        onUpdated={onOrderUpdated}
        paymentDueAt={data?.form.payment_due_at}
      />
      <ShareFormModal isOpen={shareOpen} onClose={() => setShareOpen(false)} form={form} isDark={dark} />
    </div>
  );
}
