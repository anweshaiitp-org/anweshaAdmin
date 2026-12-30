import React from 'react';
import { FiPlus } from 'react-icons/fi';
import { EmptyState as State } from '@/components/ui/States';
import IconButton from '@/components/ui/IconButton';

export default function EmptyState({ message, showAddButton = false }: { message?: string; showAddButton?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-surface shadow-card">
      <State title={message || 'Nothing here yet'} action={showAddButton && <IconButton icon={FiPlus} label="New event" tone="primary" href="/admin/events/add" showLabel />} />
    </div>
  );
}
