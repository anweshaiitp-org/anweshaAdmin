import React from 'react';
import { FiInbox } from 'react-icons/fi';

export default function EmptyOrders({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="p-12 text-center text-gray-400">
      <FiInbox className="mx-auto mb-3 text-gray-500" size={32} />
      <p className="text-base font-semibold">{title}</p>
      {hint && <p className="text-xs mt-1 text-gray-500">{hint}</p>}
    </div>
  );
}
