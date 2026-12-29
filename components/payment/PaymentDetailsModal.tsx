'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FiEdit2, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAccess } from '@/context/AccessContext';
import { adminDeletePayment, fetchPaymentDetails } from '@/lib/paymentService';
import { purposeName } from '@/lib/paymentLabels';
import { dayTime, errorText, rupees } from '@/lib/format';
import type { PaymentDetail, PaymentRecord } from '@/types/payment';
import { IdCardStatus, Status } from '@/components/ui/Badge';
import Details from '@/components/ui/Details';
import Dialog from '@/components/ui/Dialog';
import IconButton from '@/components/ui/IconButton';
import { useConfirm } from '@/components/ui/useConfirm';
import EditPaymentModal from './EditPaymentModal';

interface Props {
  payment: PaymentRecord | null;
  onClose: () => void;
  onChanged?: () => void;
}

export default function PaymentDetailsModal({ payment, onClose, onChanged }: Props) {
  // A new payment starts from its own state
  return payment ? <Window key={payment.paymentId} payment={payment} onClose={onClose} onChanged={onChanged} /> : null;
}

function Window({ payment, onClose, onChanged }: { payment: PaymentRecord; onClose: () => void; onChanged?: () => void }) {
  const { can } = useAccess();
  const [detail, setDetail] = useState<PaymentDetail>(payment);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  const load = useCallback(async () => {
    try {
      const res = await fetchPaymentDetails(payment.paymentId);
      if (res?.payment) setDetail({ ...res.payment, id_card_status: res.payment.payer?.id_card_status || res.payment.id_card_status || payment.id_card_status });
      setError('');
    } catch (err) {
      setError(errorText(err, 'The full details could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [payment]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first load
  useEffect(() => { void load(); }, [load]);

  const remove = async () => {
    const yes = await confirm({ title: 'Delete this payment?', body: <>The record <span className="break-all font-mono text-ink">{detail.paymentId}</span> of {rupees(detail.amount)} will be deleted. This cannot be undone.</>, action: 'Delete' });
    if (!yes) return;
    try {
      await adminDeletePayment(detail.paymentId);
      toast.success('Payment deleted.');
      onChanged?.();
      onClose();
    } catch (err) {
      toast.error(errorText(err, 'The payment could not be deleted.'));
    }
  };

  if (editing) {
    return <EditPaymentModal payment={detail} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); void load(); onChanged?.(); }} />;
  }
  const person = detail.user_id || detail.anwesha_id;
  const heading = 'mb-3 text-sm font-semibold';

  return (
    <>
      <Dialog
        wide
        title={rupees(detail.amount)}
        description={<span className="flex flex-wrap items-center gap-2"><Status value={detail.payment_status} /> {purposeName(detail.domain)}</span>}
        onClose={onClose}
        footer={(can('payments:write') || can('payments:delete')) && (
          <>
            {can('payments:delete') && <IconButton icon={FiTrash2} label="Delete payment" tone="danger" onClick={() => void remove()} />}
            {can('payments:write') && <IconButton icon={FiEdit2} label="Edit payment" tone="primary" onClick={() => setEditing(true)} disabled={loading} />}
          </>
        )}
      >
        <div className="space-y-6">
          {error && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">{error} You see what the list knows about this payment.</p>}
          {detail.failure_reason && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-500/10 dark:text-rose-300">Reason it failed: {detail.failure_reason}</p>}
          <section>
            <h3 className={heading}>Payment</h3>
            <Details
              items={[
                { label: 'Payment ID', value: <span className="font-mono text-xs">{detail.paymentId}</span>, copy: detail.paymentId, wide: true },
                { label: 'Merchant transaction ID', value: detail.merch_txn_id, copy: detail.merch_txn_id },
                { label: 'Amount paid', value: detail.amount_paid === undefined ? '' : rupees(detail.amount_paid) },
                { label: 'Gateway transaction ID', value: detail.atom_txn_id, copy: detail.atom_txn_id },
                { label: 'Bank transaction ID', value: detail.bank_txn_id, copy: detail.bank_txn_id },
                { label: 'Payment method', value: [detail.payment_mode, detail.bank_name].filter(Boolean).join(', ') },
                { label: 'Started', value: dayTime(detail.created_at) },
                { label: 'Last change', value: dayTime(detail.updated_at) },
              ]}
            />
          </section>
          <section>
            <h3 className={heading}>Paid by</h3>
            <Details
              items={[
                { label: 'Name', value: person && can('users:details') ? <Link href={`/admin/users/${encodeURIComponent(person)}`} className="font-medium text-accent-ink hover:underline">{detail.full_name}</Link> : detail.full_name },
                { label: 'Anwesha ID', value: detail.anwesha_id, copy: detail.anwesha_id },
                { label: 'Email', value: detail.email_id },
                { label: 'Phone', value: detail.phone_number },
                { label: 'College', value: detail.payer?.college_name, hidden: !detail.payer },
                { label: 'ID card', value: <IdCardStatus value={detail.id_card_status} /> },
              ]}
            />
          </section>
          {(detail.event || detail.team) && (
            <section>
              <h3 className={heading}>Paid for</h3>
              <Details
                items={[
                  { label: 'Event', value: detail.event && <Link href={`/admin/events/${encodeURIComponent(detail.event.id)}`} className="font-medium text-accent-ink hover:underline">{detail.event.name}</Link>, hidden: !detail.event },
                  { label: 'Event time', value: dayTime(detail.event?.start_time), hidden: !detail.event },
                  { label: 'Team', value: detail.team && <Link href={`/admin/registration/team/${encodeURIComponent(detail.team.team_id)}`} className="font-medium text-accent-ink hover:underline">{detail.team.team_name}</Link>, hidden: !detail.team },
                  { label: 'Members', value: detail.team?.current_team_size, hidden: !detail.team },
                ]}
              />
            </section>
          )}
          {loading && <p role="status" className="text-sm text-ink-3">Loading the full details</p>}
        </div>
      </Dialog>
      {confirmDialog}
    </>
  );
}
