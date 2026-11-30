import type { AccommodationVariant, AdminFestFormDetail, AdminFestFormMember, BedGender, FormMemberStatus } from '@/types/fest';
import { ACCOMMODATION_VARIANTS, BED_GENDERS, MEMBER_STATUSES } from '@/lib/festConstants';
import { isOrderOverdue } from '@/lib/festFormat';

export interface BedRow {
  variant: AccommodationVariant;
  gender: BedGender;
  booked: number;
  due: number;
  pending: number;
  rooms: string[];
}

export interface AmountSummary {
  paid: number;
  due: number;
  overdue: number;
  inCheckout: number;
  refund: number;
  overdueOrders: number;
}

const asBedGender = (value: string): BedGender | null => (value === 'MALE' || value === 'FEMALE' ? value : null);

export const countMembersByStatus = (members: AdminFestFormMember[]) =>
  MEMBER_STATUSES.reduce(
    (acc, status) => ({ ...acc, [status]: members.filter((member) => member.status === status).length }),
    {} as Record<FormMemberStatus, number>
  );

export const summarizeAmounts = (detail: AdminFestFormDetail): AmountSummary => {
  const summary: AmountSummary = { paid: 0, due: 0, overdue: 0, inCheckout: 0, refund: 0, overdueOrders: 0 };
  for (const order of detail.orders) {
    if (order.status === 'PAID') summary.paid += order.total_amount;
    else if (order.status === 'PENDING_PAYMENT') summary.inCheckout += order.total_amount;
    else if (order.status === 'REFUND_REQUIRED') summary.refund += order.total_amount;
    else if (order.status === 'PAY_LATER') {
      if (isOrderOverdue(order, detail.form.payment_due_at)) {
        summary.overdue += order.total_amount;
        summary.overdueOrders += 1;
      } else {
        summary.due += order.total_amount;
      }
    }
  }
  return summary;
};

export const summarizeBeds = (members: AdminFestFormMember[]): BedRow[] => {
  const rows: BedRow[] = ACCOMMODATION_VARIANTS.flatMap((variant) =>
    BED_GENDERS.map((gender) => ({ variant, gender, booked: 0, due: 0, pending: 0, rooms: [] as string[] }))
  );
  for (const member of members) {
    if (member.status === 'CANCELLED') continue;
    const stay = member.entitlement?.accommodation;
    const variant = stay?.variant || member.accommodation_variant;
    const gender = stay?.gender || asBedGender(member.gender);
    if (!variant || !gender) continue;
    const row = rows.find((entry) => entry.variant === variant && entry.gender === gender);
    if (!row) continue;
    if (stay?.status === 'ACTIVE') row.booked += 1;
    else if (stay?.status === 'PAYMENT_DUE') row.due += 1;
    else if (!stay || stay.status === undefined) row.pending += 1;
    if (stay?.room_number && !row.rooms.includes(stay.room_number)) row.rooms.push(stay.room_number);
  }
  return rows;
};
