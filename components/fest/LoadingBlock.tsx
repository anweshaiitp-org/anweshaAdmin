import React from 'react';
import { TableSkeleton } from '@/components/ui/States';

export default function LoadingBlock({ label }: { label: string; dark?: boolean }) {
  return <div role="status" aria-label={label}><TableSkeleton rows={6} /></div>;
}
