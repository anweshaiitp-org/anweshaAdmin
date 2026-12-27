import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiZap } from 'react-icons/fi';
import { autoAllotRooms } from '@/lib/accommodationService';
import type { FestAccommodationRequest, Room } from '@/types/accommodation';
import type { AccommodationVariant, BedGender } from '@/types/fest';
import ModalShell, { ModalFooter } from './ModalShell';
import { inputCls, labelCls } from '../utils/styles';

interface Props {
  requests: FestAccommodationRequest[];
  rooms: Room[];
  isDarkMode: boolean;
  onClose: () => void;
  onDone: () => void;
}

export default function AutoAllotModal({ requests, rooms, isDarkMode, onClose, onDone }: Props) {
  const [variant, setVariant] = useState<'ALL' | AccommodationVariant>('ALL');
  const [gender, setGender] = useState<'ALL' | BedGender>('ALL');
  const [submitting, setSubmitting] = useState(false);

  const preview = useMemo(() => {
    const buckets: Array<{ variant: AccommodationVariant; gender: BedGender; pending: number; freeBeds: number }> = [];
    for (const v of ['BASIC', 'PRO'] as AccommodationVariant[]) {
      for (const g of ['MALE', 'FEMALE'] as BedGender[]) {
        if (variant !== 'ALL' && variant !== v) continue;
        if (gender !== 'ALL' && gender !== g) continue;
        const pending = requests.filter((r) => !r.allotted && r.accommodation_variant === v && r.gender === g).length;
        const freeBeds = rooms
          .filter((rm) => rm.status === 'ACTIVE' && (rm.variant || 'BASIC') === v && rm.gender === g)
          .reduce((sum, rm) => sum + Math.max(0, rm.total_capacity - rm.current_occupancy), 0);
        buckets.push({ variant: v, gender: g, pending, freeBeds });
      }
    }
    return buckets;
  }, [requests, rooms, variant, gender]);

  const totalPending = preview.reduce((s, b) => s + b.pending, 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalPending === 0) return toast.error('No unallotted requests in the selected filter');
    setSubmitting(true);
    const id = toast.loading('Running auto-allotment by Basic/Pro & Male/Female...');
    try {
      const res = await autoAllotRooms({
        variant: variant === 'ALL' ? undefined : variant,
        gender: gender === 'ALL' ? undefined : gender
      });
      toast.success(res.message || `Allotted ${res.allotted_count} request(s)`, { id, duration: 5000 });
      onClose();
      onDone();
    } catch (err: any) {
      toast.error(err?.message || 'Auto-allot failed', { id });
    } finally {
      setSubmitting(false);
    }
  };

  const input = inputCls(isDarkMode);

  return (
    <ModalShell isDarkMode={isDarkMode} maxWidth="max-w-lg">
      <div className="flex items-center gap-2 mb-1">
        <FiZap className="text-amber-500" size={20} />
        <h3 className="text-xl font-black">Auto Allot Rooms</h3>
      </div>
      <p className="text-xs text-gray-500 mb-4">
        Automatically assigns available active rooms matching each user&apos;s opted room type (Basic / Pro) and gender (Male / Female). Room numbers are not emailed; the help desk gives them out.
      </p>

      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Room Type</label>
            <select value={variant} onChange={(e) => setVariant(e.target.value as any)} className={input}>
              <option value="ALL">All (Basic &amp; Pro)</option>
              <option value="BASIC">Basic Only</option>
              <option value="PRO">Pro (Premium) Only</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Gender</label>
            <select value={gender} onChange={(e) => setGender(e.target.value as any)} className={input}>
              <option value="ALL">All (Male &amp; Female)</option>
              <option value="MALE">Male Only</option>
              <option value="FEMALE">Female Only</option>
            </select>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl border text-xs space-y-2 ${isDarkMode ? 'bg-gray-900/60 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
          <p className="font-bold uppercase tracking-wider text-gray-500 text-[11px]">Capacity Check</p>
          {preview.map((b) => (
            <div key={`${b.variant}-${b.gender}`} className="flex items-center justify-between">
              <span className="font-bold">
                {b.variant === 'PRO' ? 'Pro (Premium)' : 'Basic'} · {b.gender}
              </span>
              <span>
                <strong className="text-amber-600">{b.pending}</strong> pending /{' '}
                <strong className={b.freeBeds < b.pending ? 'text-rose-500' : 'text-emerald-600'}>{b.freeBeds}</strong> beds free
              </span>
            </div>
          ))}
        </div>

        <ModalFooter
          onCancel={onClose}
          submitting={submitting}
          submitLabel={`Run Auto Allot (${totalPending})`}
          submittingLabel="Allotting..."
        />
      </form>
    </ModalShell>
  );
}
