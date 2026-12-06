import React from 'react';
import type {
  EntitlementStatus,
  FormMemberStatus,
  FormType,
  FulfillmentState,
  OrderStatus,
  TeamRequestStatus
} from '@/types/fest';
import {
  ENTITLEMENT_STATUS_LABELS,
  FORM_TYPE_LABELS,
  FULFILLMENT_LABELS,
  MEMBER_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  TEAM_REQUEST_STATUS_LABELS
} from '@/lib/festConstants';

export type PillTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'gray' | 'violet' | 'orange';

const TONE_CLASSES: Record<PillTone, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  amber: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  rose: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
  sky: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
  gray: 'bg-gray-500/15 text-gray-400 border-gray-500/30',
  violet: 'bg-violet-500/15 text-violet-500 border-violet-500/30',
  orange: 'bg-orange-500/15 text-orange-500 border-orange-500/30'
};

export function StatusPill({ tone, label, title }: { tone: PillTone; label: string; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold uppercase tracking-wider whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

const ORDER_TONES: Record<OrderStatus, PillTone> = {
  PENDING_PAYMENT: 'amber',
  PAY_LATER: 'sky',
  PAID: 'emerald',
  EXPIRED: 'gray',
  CANCELLED: 'gray',
  REFUND_REQUIRED: 'rose'
};

const MEMBER_TONES: Record<FormMemberStatus, PillTone> = {
  DRAFT: 'gray',
  PENDING: 'amber',
  REGISTERED: 'emerald',
  CANCELLED: 'rose'
};

const ENTITLEMENT_TONES: Record<EntitlementStatus, PillTone> = {
  ACTIVE: 'emerald',
  PAYMENT_DUE: 'amber',
  CANCELLED: 'gray',
  REVOKED: 'rose'
};

const FULFILLMENT_TONES: Record<FulfillmentState, PillTone> = {
  PENDING: 'amber',
  DONE: 'emerald',
  FAILED: 'rose'
};

const TEAM_REQUEST_TONES: Record<TeamRequestStatus, PillTone> = {
  NEW: 'amber',
  CONTACTED: 'sky',
  FORM_CREATED: 'emerald',
  REJECTED: 'gray'
};

const FORM_TYPE_TONES: Record<FormType, PillTone> = {
  EVENT: 'gray',
  GROUP: 'sky',
  CONTINGENT: 'violet'
};

export const OrderStatusPill = ({ status }: { status: OrderStatus }) => (
  <StatusPill tone={ORDER_TONES[status] || 'gray'} label={ORDER_STATUS_LABELS[status] || status} />
);

export const MemberStatusPill = ({ status }: { status: FormMemberStatus }) => (
  <StatusPill tone={MEMBER_TONES[status] || 'gray'} label={MEMBER_STATUS_LABELS[status] || status} />
);

export const EntitlementPill = ({ status }: { status?: EntitlementStatus }) =>
  status ? <StatusPill tone={ENTITLEMENT_TONES[status] || 'gray'} label={ENTITLEMENT_STATUS_LABELS[status] || status} /> : null;

export const FulfillmentPill = ({ state, title }: { state?: FulfillmentState; title?: string }) =>
  state ? <StatusPill tone={FULFILLMENT_TONES[state]} label={FULFILLMENT_LABELS[state]} title={title} /> : null;

export const FormTypePill = ({ type }: { type?: FormType }) => {
  const resolved = type || 'EVENT';
  return <StatusPill tone={FORM_TYPE_TONES[resolved]} label={FORM_TYPE_LABELS[resolved]} />;
};

export const TeamRequestStatusPill = ({ status }: { status: TeamRequestStatus }) => (
  <StatusPill tone={TEAM_REQUEST_TONES[status] || 'gray'} label={TEAM_REQUEST_STATUS_LABELS[status] || status} />
);
