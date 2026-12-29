import type { AdminFestOrder } from '@/types/fest';
import { CHANNEL_LABELS, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/festConstants';
import { downloadCsv } from '@/lib/festFormat';

export const filterOrders = (orders: AdminFestOrder[], query: string) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return orders;
  return orders.filter((order) =>
    [
      order.order_id,
      order.payer_email,
      order.payer_anwesha_id,
      order.payment_reference,
      order.coupon_code,
      order.form_id,
      ...(order.people || []).flatMap((person) => [person.anwesha_id, person.email_id, person.full_name])
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(needle))
  );
};

export const exportOrdersCsv = (orders: AdminFestOrder[], filename: string) =>
  downloadCsv(
    filename,
    ['Order ID', 'Channel', 'Form ID', 'Status', 'Payer Anwesha ID', 'Payer Email', 'Members', 'Gross', 'Discount', 'Total', 'Coupon', 'Payment Method', 'Payment Reference', 'Paid At', 'Fulfilment', 'Refund Notes', 'Created At'],
    orders.map((order) => [
      order.order_id,
      CHANNEL_LABELS[order.channel] || order.channel,
      order.form_id || '',
      ORDER_STATUS_LABELS[order.status] || order.status,
      order.payer_anwesha_id,
      order.payer_email,
      order.member_ids?.length ?? 0,
      order.gross_amount,
      order.discount_amount,
      order.total_amount,
      order.coupon_code || '',
      order.payment_method ? PAYMENT_METHOD_LABELS[order.payment_method] : '',
      order.payment_reference || '',
      order.paid_at || '',
      order.fulfillment_state || '',
      (order.refund_notes || []).join(' | '),
      order.created_at
    ])
  );
