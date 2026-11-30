'use client';

import React from 'react';
import Link from 'next/link';
import { FiExternalLink, FiRefreshCw } from 'react-icons/fi';
import type { BedAvailability, FestConfig } from '@/types/fest';
import { fetchBedAvailability, fetchFestConfig } from '@/lib/festService';
import { formatINR } from '@/lib/festFormat';
import { useFestResource } from '@/hooks/useFestResource';
import BedAvailabilityGrid from '@/components/fest/BedAvailabilityGrid';
import { cardCls } from './utils/styles';

interface Props {
  isDarkMode: boolean;
}

interface Snapshot {
  beds: BedAvailability[];
  config: FestConfig | null;
}

const loadSnapshot = async (): Promise<Snapshot> => {
  const [availability, config] = await Promise.all([fetchBedAvailability(), fetchFestConfig().catch(() => null)]);
  return { beds: availability.beds, config: config?.config || null };
};

export default function FestBedAvailability({ isDarkMode: d }: Props) {
  const { data, loading, error, reload } = useFestResource<Snapshot>(loadSnapshot, true, 'Failed to load bed availability');
  const open = data?.config?.accommodation_on_sale;

  return (
    <section className={`p-6 rounded-3xl border space-y-4 ${cardCls(d)}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black">Fest bed availability</h3>
          <p className="text-xs text-gray-500">Live beds by variant and gender across active rooms. Accommodation covers all three days.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {data?.config && (
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${open ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-600'}`}>
              Website booking {open ? 'open' : 'closed'}
            </span>
          )}
          {data?.config && (
            <span className="text-xs text-gray-500">
              Basic {formatINR(data.config.accommodation_prices.BASIC)} · Pro {formatINR(data.config.accommodation_prices.PRO)}
            </span>
          )}
          <Link href="/admin/fest" className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 hover:underline">
            <FiExternalLink size={12} /> Fest settings
          </Link>
          <button type="button" onClick={reload} disabled={loading} title="Refresh availability" className="p-2 rounded-xl text-teal-600 hover:bg-teal-500/10 disabled:opacity-50">
            <FiRefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {loading && !data ? (
        <p className="text-sm text-gray-500 py-6 text-center">Loading bed availability…</p>
      ) : error && !data ? (
        <div className="text-sm text-rose-500 py-4 text-center">
          {error}{' '}
          <button type="button" onClick={reload} className="font-bold underline">
            Retry
          </button>
        </div>
      ) : data ? (
        <BedAvailabilityGrid beds={data.beds} dark={d} />
      ) : null}
    </section>
  );
}
