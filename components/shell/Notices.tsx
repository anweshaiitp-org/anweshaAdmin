'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import toast from 'react-hot-toast';
import { FiBattery, FiWifiOff, FiX } from 'react-icons/fi';
import { useBattery } from '@/hooks/useBattery';
import { isNetworkUp, subscribeNetwork } from '@/lib/network';

const LOW = 20;
const VERY_LOW = 10;

function Bar({ icon: Icon, tone, children, onClose }: { icon: React.ElementType; tone: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div role="alert" data-notice className={`motion-fade flex min-h-10 items-center gap-2.5 px-3 text-sm font-medium sm:px-8 ${tone}`}>
      <Icon size={16} aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1 py-1.5">{children}</span>
      <button type="button" onClick={onClose} aria-label="Close this message" data-tip="Close" className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/10"><FiX size={17} /></button>
    </div>
  );
}

/** Warnings that matter on every page: no network, and a battery that is nearly empty. */
export default function Notices() {
  const up = useSyncExternalStore(subscribeNetwork, isNetworkUp, () => true);
  const battery = useBattery();
  const [networkClosed, setNetworkClosed] = useState(false);
  const [batteryClosed, setBatteryClosed] = useState(0);
  const was = useRef(true);

  useEffect(() => {
    if (was.current === up) return;
    was.current = up;
    // Also as a toast, which stays visible above an open dialog
    if (up) toast.success('The network is back.', { id: 'network' });
    else toast.error('No network. Nothing can be saved now.', { id: 'network', duration: 6000 });
  }, [up]);

  // Closing a message holds until the state changes: a new loss of network, or the next battery step
  const step = !battery || battery.charging || battery.percent > LOW ? 0 : battery.percent <= VERY_LOW ? 2 : 1;
  if (up && networkClosed) setNetworkClosed(false);
  if (step === 0 && batteryClosed !== 0) setBatteryClosed(0);

  return (
    <>
      {!up && !networkClosed && (
        <Bar icon={FiWifiOff} tone="bg-rose-600 text-white" onClose={() => setNetworkClosed(true)}>No network. Keep this page open, or unsaved work is lost.</Bar>
      )}
      {step > batteryClosed && (
        <Bar icon={FiBattery} tone={step === 2 ? 'bg-rose-600 text-white' : 'bg-amber-300 text-amber-950'} onClose={() => setBatteryClosed(step)}>Battery at {battery?.percent}%. Save your work and plug in the charger.</Bar>
      )}
    </>
  );
}
