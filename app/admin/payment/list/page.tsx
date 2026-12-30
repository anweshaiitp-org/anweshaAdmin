'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FiX } from 'react-icons/fi';
import { useRows } from '@/hooks/usePaged';
import RowsSelect from '@/components/ui/RowsSelect';
import { useCursorTrail, useUrlState } from '@/hooks/useUrlState';
import { useDebounced } from '@/hooks/useDebounced';
import { fetchPaymentList } from '@/lib/paymentService';
import { exportAllPayments } from '@/lib/exportUtils';
import { PAYMENT_PURPOSES, purposeName } from '@/lib/paymentLabels';
import { dayTime, errorText, rupees } from '@/lib/format';
import type { PaymentRecord } from '@/types/payment';
import ExportDropdown from '@/components/common/ExportDropdown';
import PaymentDetailsModal from '@/components/payment/PaymentDetailsModal';
import { IdCardFilter, PaymentFilter } from '@/components/registration/Filters';
import { IdCardStatus, Status } from '@/components/ui/Badge';
import PageHeader from '@/components/ui/PageHeader';
import Pager from '@/components/ui/Pager';
import SearchField from '@/components/ui/SearchField';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/ui/States';
import { card, rows, td, th, thead } from '@/components/ui/styles';
import Select from '@/components/ui/Select';

export default function PaymentListPage() {
  const [search, setSearch] = useUrlState('search', '');
  const [status, setStatus] = useUrlState('status', 'ALL');
  const [domain, setDomain] = useUrlState('domain', 'ALL');
  const [idCard, setIdCard] = useUrlState('id_card_status', 'ALL');
  const [page, setPage] = useUrlState('page', 1);
  const [size, setSize] = useRows();
  const [trail, setTrail] = useCursorTrail('payments', page - 1);

  const [payments, setPayments] = useState<PaymentRecord[] | null>(null);
  const [next, setNext] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<PaymentRecord | null>(null);
  const [reloads, setReloads] = useState(0);
  const query = useDebounced(search.trim());
  const cursor = trail[page - 1];
  const latest = useRef(0);

  useEffect(() => {
    const id = ++latest.current;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchPaymentList({ cursor, limit: size, domain, status, id_card_status: idCard, search: query || undefined });
        if (id !== latest.current) return;
        setPayments(res.payments || []);
        setNext(res.next_cursor || undefined);
      } catch (err) {
        if (id === latest.current) setError(errorText(err, 'The payments could not be loaded.'));
      } finally {
        if (id === latest.current) setLoading(false);
      }
    };
    void load();
  }, [cursor, size, domain, status, idCard, query, reloads]);

  const reload = useCallback(() => setReloads((value) => value + 1), []);
  const filter = (set: (value: string) => void) => (value: string) => { set(value); setPage(1); setTrail([undefined]); };
  const goTo = (target: number) => {
    if (target > page) {
      if (!next) return;
      setTrail([...trail.slice(0, page), next]);
    }
    setPage(target);
    window.scrollTo({ top: 0 });
  };
  const filtered = Boolean(search) || status !== 'ALL' || domain !== 'ALL' || idCard !== 'ALL';

  return (
    <div className="space-y-5">
      <PageHeader title="All payments" onRefresh={reload} refreshing={loading} actions={<ExportDropdown label="Export all payments" onExport={exportAllPayments} />} />

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <SearchField value={search} onChange={filter(setSearch)} placeholder="Anwesha ID or transaction ID" className="col-span-2 sm:max-w-xs sm:flex-1" />
        <Select aria-label="Paid for" value={domain} onChange={(event) => filter(setDomain)(event.target.value)} className="col-span-2 min-w-0">
          <option value="ALL">Paid for anything</option>
          {PAYMENT_PURPOSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </Select>
        <PaymentFilter value={status} onChange={filter(setStatus)} />
        <IdCardFilter value={idCard} onChange={filter(setIdCard)} />
        <RowsSelect value={size} onChange={(next) => { setSize(next); setPage(1); setTrail([undefined]); }} className="col-span-2" />
        {filtered && (
          <button type="button" onClick={() => { filter(setSearch)(''); setStatus('ALL'); setDomain('ALL'); setIdCard('ALL'); }} className="col-span-2 inline-flex h-9 items-center justify-center gap-1.5 px-2 text-sm font-medium text-accent-ink hover:underline">
            <FiX size={15} /> Clear filters
          </button>
        )}
      </div>

      <div className={`${card} overflow-hidden`}>
        {error ? <ErrorState message={error} onRetry={reload} compact />
          : !payments ? <TableSkeleton rows={10} />
          : payments.length === 0 ? <EmptyState title={filtered ? 'No payments match here' : 'No payments yet'}>{next ? 'There may be more on the next page.' : filtered ? 'Search needs the whole Anwesha ID or transaction ID.' : undefined}</EmptyState>
          : (
            <div className="overflow-x-auto" aria-busy={loading}>
              <table className={`w-full transition-opacity ${loading ? 'opacity-50' : ''}`}>
                <thead className={thead}><tr><th className={th}>Person</th><th className={th}>Paid for</th><th className={th}>Amount</th><th className={th}>Status</th><th className={th}>ID card</th><th className={th}>Date</th></tr></thead>
                <tbody className={rows}>
                  {payments.map((payment) => (
                    <tr key={payment.paymentId} onClick={() => setOpen(payment)} className="cursor-pointer hover:bg-surface-2/60">
                      <td className={td}>
                        <button type="button" onClick={(event) => { event.stopPropagation(); setOpen(payment); }} className="text-left font-semibold hover:underline">{payment.full_name || 'Unknown'}</button>
                        <span className="block font-mono text-xs text-ink-3">{payment.anwesha_id}</span>
                      </td>
                      <td className={td}>{purposeName(payment.domain)}<span className="block max-w-48 truncate font-mono text-xs text-ink-3" title={payment.merch_txn_id || payment.paymentId}>{payment.merch_txn_id || payment.paymentId}</span></td>
                      <td className={`${td} font-semibold tabular-nums`}>{rupees(payment.amount)}</td>
                      <td className={td}><Status value={payment.payment_status} /></td>
                      <td className={td}><IdCardStatus value={payment.id_card_status} /></td>
                      <td className={`${td} whitespace-nowrap`}>{dayTime(payment.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
      {!error && <Pager page={page} hasNext={Boolean(next)} busy={loading} onPage={goTo} />}
      <PaymentDetailsModal payment={open} onClose={() => setOpen(null)} onChanged={reload} />
    </div>
  );
}
