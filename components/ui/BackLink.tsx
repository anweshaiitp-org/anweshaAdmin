'use client';

import { FiArrowLeft } from 'react-icons/fi';
import { useGoBack } from '@/hooks/useGoBack';
import IconButton from './IconButton';

/** Back to the list as it was left: same filters, same page, same place. */
export default function BackLink({ parent, label = 'Back' }: { parent: string; label?: string }) {
  const goBack = useGoBack(parent);
  return <span data-leaves className="inline-flex"><IconButton icon={FiArrowLeft} label={label} onClick={goBack} /></span>;
}
