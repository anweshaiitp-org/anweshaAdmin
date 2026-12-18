import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiMail } from 'react-icons/fi';
import { broadcastAllottedUsers } from '@/lib/accommodationService';
import type { FestAccommodationRequest } from '@/types/accommodation';
import ModalShell, { ModalFooter } from './ModalShell';
import { inputCls, labelCls } from '../utils/styles';

interface Props {
  requests: FestAccommodationRequest[];
  isDarkMode: boolean;
  onClose: () => void;
  onDone: () => void;
}

export default function BroadcastAllottedModal({ requests, isDarkMode, onClose, onDone }: Props) {
  const [onlyUnnotified, setOnlyUnnotified] = useState(true);
  const [customNote, setCustomNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { allottedCount, unnotifiedCount } = useMemo(() => {
    const allotted = requests.filter((r) => r.allotted);
    return {
      allottedCount: allotted.length,
      unnotifiedCount: allotted.filter((r) => !r.room_notified_at).length
    };
  }, [requests]);

  const targetCount = onlyUnnotified ? unnotifiedCount : allottedCount;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetCount === 0) return toast.error('No allotted users to email for the selected option');
    setSubmitting(true);
    const id = toast.loading(`Sending room allotment emails to ${targetCount} allotted user(s)...`);
    try {
      const res = await broadcastAllottedUsers({
        only_unnotified: onlyUnnotified,
        custom_note: customNote.trim() || undefined
      });
      toast.success(res.message || `Sent ${res.sent_count} email(s)`, { id, duration: 5000 });
      onClose();
      onDone();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to send broadcast emails', { id });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell isDarkMode={isDarkMode} maxWidth="max-w-lg">
      <div className="flex items-center gap-2 mb-1">
        <FiMail className="text-violet-500" size={20} />
        <h3 className="text-xl font-black">Inform Allotted Users via Email</h3>
      </div>
      <p className="text-xs text-gray-500 mb-4">
        Sends each allotted user an email with their Room Number, Hostel Address, Stay Type (Basic/Pro), and Block. Unallotted users are never emailed.
      </p>

      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <label className={labelCls}>Recipients (Allotted Users Only)</label>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => setOnlyUnnotified(true)}
              className={`text-left p-3 rounded-xl border transition-all ${onlyUnnotified ? 'border-violet-500 bg-violet-500/10' : isDarkMode ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-50'}`}
            >
              <span className="block text-sm font-bold">Only Unnotified Allotted Users ({unnotifiedCount})</span>
              <span className="block text-[11px] text-gray-500">Recommended when new rooms were allotted or edited.</span>
            </button>
            <button
              type="button"
              onClick={() => setOnlyUnnotified(false)}
              className={`text-left p-3 rounded-xl border transition-all ${!onlyUnnotified ? 'border-violet-500 bg-violet-500/10' : isDarkMode ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-50'}`}
            >
              <span className="block text-sm font-bold">All Allotted Users ({allottedCount})</span>
              <span className="block text-[11px] text-gray-500">Re-send room details to every allotted student.</span>
            </button>
          </div>
        </div>

        <div>
          <label className={labelCls} htmlFor="broadcast-note">Optional Note (e.g. Check-in instructions)</label>
          <textarea
            id="broadcast-note"
            rows={3}
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="e.g. Report to Aryabhatta Hostel desk between 9 AM and 8 PM with your college ID."
            className={inputCls(isDarkMode)}
          />
        </div>

        <ModalFooter
          onCancel={onClose}
          submitting={submitting}
          submitLabel={`Send Email (${targetCount})`}
          submittingLabel="Sending..."
          submitCls="bg-violet-600 hover:bg-violet-700"
        />
      </form>
    </ModalShell>
  );
}
