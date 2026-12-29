'use client';

import React from 'react';
import { FiSliders } from 'react-icons/fi';
import type { BedAvailability, FestConfig } from '@/types/fest';
import { fetchBedAvailability, fetchFestConfig } from '@/lib/festService';
import { rupees } from '@/lib/format';
import { useFestResource } from '@/hooks/useFestResource';
import BedAvailabilityGrid from '@/components/fest/BedAvailabilityGrid';
import Badge from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import Section from '@/components/ui/Section';
import { ErrorState } from '@/components/ui/States';

const load = async (): Promise<{ beds: BedAvailability[]; config: FestConfig }> => {
  const [availability, config] = await Promise.all([fetchBedAvailability(), fetchFestConfig()]);
  return { beds: availability.beds, config: config.config };
};

/** What the website sells at this moment. */
export default function FestBedAvailability() {
  const { data, error, reload } = useFestResource(load, true, 'The beds on sale could not be loaded.');
  return (
    <Section
      title="On the website"
      action={
        <span className="flex items-center gap-2 text-sm text-ink-2">
          {data && <>{rupees(data.config.accommodation_price)} a person <Badge tone={data.config.accommodation_on_sale ? 'good' : 'bad'}>{data.config.accommodation_on_sale ? 'Open' : 'Closed'}</Badge></>}
          <IconButton icon={FiSliders} label="Fest settings" tone="plain" href="/admin/fest?tab=settings" />
        </span>
      }
    >
      {error && !data ? <ErrorState message={error} onRetry={reload} compact /> : data ? <BedAvailabilityGrid beds={data.beds} /> : <div className="skeleton h-24" />}
    </Section>
  );
}
