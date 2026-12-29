import React from 'react';
import { PageSkeleton, TableSkeleton } from '@/components/ui/States';

export { TableSkeleton };
export const DetailSkeleton = PageSkeleton;
export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, index) => <div key={index} className="skeleton h-20" />)}
    </div>
  );
}
