import React from 'react';
import { FiRefreshCw } from 'react-icons/fi';

export default function LoadingBlock({ label, dark }: { label: string; dark: boolean }) {
  return (
    <div className="py-16 text-center" aria-busy="true">
      <FiRefreshCw className="animate-spin mx-auto mb-3 text-violet-500" size={28} />
      <p className={`text-sm font-medium ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</p>
    </div>
  );
}
