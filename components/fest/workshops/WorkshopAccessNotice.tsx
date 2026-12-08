import React from 'react';
import { FiLock } from 'react-icons/fi';
import { festCard, festMuted } from '../styles';

export default function WorkshopAccessNotice({ dark }: { dark: boolean }) {
  return (
    <div className={`p-10 text-center ${festCard(dark)}`}>
      <div className="mx-auto mb-4 w-fit p-4 rounded-full bg-amber-500/10 text-amber-500">
        <FiLock size={28} />
      </div>
      <h2 className="text-lg font-bold">Admins only</h2>
      <p className={`text-sm mt-1 max-w-md mx-auto ${festMuted(dark)}`}>
        Workshops, their registrations and meeting links are managed by Admins and Super Admins. Ask a Super Admin if you need access.
      </p>
    </div>
  );
}
