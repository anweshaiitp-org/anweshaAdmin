import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { AdminFestOrder, OrderStatus } from '@/types/fest';
import { fetchAllFestOrders, fetchFestOrders } from '@/lib/festService';
import { errorMessage, needsFulfilmentAttention } from '@/lib/festFormat';

const PAGE_SIZE = 100;

const mergeOrders = (current: AdminFestOrder[], incoming: AdminFestOrder[]) => {
  const seen = new Set(current.map((order) => order.order_id));
  return [...current, ...incoming.filter((order) => !seen.has(order.order_id))];
};

export const replaceOrder = (orders: AdminFestOrder[], updated: AdminFestOrder) =>
  orders.map((order) => (order.order_id === updated.order_id ? updated : order));

/** The orders loaded so far, kept for a moment so that coming back shows the same long list and not only its first part. */
interface KeptOrders { orders: AdminFestOrder[]; cursor?: string; at: number }
const KEEP_MS = 120_000;
const keptOrders = new Map<OrderStatus, KeptOrders>();

export function usePagedOrders(status: OrderStatus) {
  const [start] = useState(() => {
    const kept = keptOrders.get(status);
    return kept && Date.now() - kept.at < KEEP_MS ? kept : null;
  });
  const [orders, setOrders] = useState<AdminFestOrder[]>(start?.orders || []);
  const [cursor, setCursor] = useState<string | undefined>(start?.cursor);
  const [loading, setLoading] = useState(!start);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => { if (!loading) keptOrders.set(status, { orders, cursor, at: Date.now() }); }, [status, orders, cursor, loading]);
  useEffect(() => {
    if (start && version === 0) return;
    let active = true;
    fetchFestOrders({ status, limit: PAGE_SIZE })
      .then((page) => {
        if (!active) return;
        setOrders(page.orders);
        setCursor(page.cursor);
        setError('');
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(errorMessage(err, 'Failed to load orders'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, version, start]);

  const refresh = useCallback(() => {
    setLoading(true);
    setVersion((value) => value + 1);
  }, []);

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchFestOrders({ status, limit: PAGE_SIZE, cursor });
      setOrders((current) => mergeOrders(current, page.orders));
      setCursor(page.cursor);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load more orders'));
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, loadingMore, status]);

  const update = useCallback((order: AdminFestOrder) => setOrders((current) => replaceOrder(current, order)), []);

  return { orders, loading, loadingMore, error, hasMore: Boolean(cursor), loadMore, refresh, update };
}

export interface AttentionOrders {
  refunds: AdminFestOrder[];
  fulfilment: AdminFestOrder[];
  truncated: boolean;
}

const loadAttention = async (): Promise<AttentionOrders> => {
  const [refunds, ...fulfilment] = await Promise.all([
    fetchAllFestOrders({ status: 'REFUND_REQUIRED' }),
    ...(['PAID', 'PAY_LATER', 'CANCELLED'] as OrderStatus[]).map((status) => fetchAllFestOrders({ status }, needsFulfilmentAttention))
  ]);
  return {
    refunds: refunds.orders,
    fulfilment: fulfilment.flatMap((result) => result.orders).sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    truncated: refunds.truncated || fulfilment.some((result) => result.truncated)
  };
};

export function useAttentionOrders() {
  const [data, setData] = useState<AttentionOrders>({ refunds: [], fulfilment: [], truncated: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    loadAttention()
      .then((result) => {
        if (!active) return;
        setData(result);
        setError('');
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(errorMessage(err, 'Failed to load orders that need attention'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [version]);

  const refresh = useCallback(() => {
    setLoading(true);
    setVersion((value) => value + 1);
  }, []);

  const update = useCallback(
    (order: AdminFestOrder) =>
      setData((current) => ({
        ...current,
        refunds: replaceOrder(current.refunds, order),
        fulfilment: replaceOrder(current.fulfilment, order)
      })),
    []
  );

  return { ...data, loading, error, refresh, update };
}
