import React from 'react';
import Badge, { type Tone } from '@/components/ui/Badge';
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

const TONES: Record<PillTone, Tone> = { emerald: 'good', amber: 'wait', orange: 'wait', rose: 'bad', sky: 'brand', violet: 'brand', gray: 'neutral' };

export function StatusPill({ tone, label, title }: { tone: PillTone; label: string; title?: string }) {
  return <Badge tone={TONES[tone]} tip={title}>{label}</Badge>;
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
