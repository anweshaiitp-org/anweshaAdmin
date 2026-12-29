'use client';

import React, { use, useCallback } from 'react';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchForm } from '@/lib/formService';
import type { CustomFormDetail, FormDetailResponse } from '@/types/forms';
import EventFormDetail from '@/components/forms/event/EventFormDetail';
import FestFormDetail from '@/components/forms/fest/FestFormDetail';
import { isFestFormType } from '@/components/forms/formDraft';
import BackLink from '@/components/ui/BackLink';
import { ErrorState, PageSkeleton } from '@/components/ui/States';

export default function FormDetailPage({ params }: { params: Promise<{ formId: string }> }) {
  const { formId } = use(params);
  const load = useCallback(() => fetchForm(formId), [formId]);
  const { data, error, loading, reload, setData } = useFestResource<FormDetailResponse>(load, true, 'The form could not be loaded.');

  if (!data) return error ? <div className="space-y-4"><BackLink parent="/admin/forms" label="Back to forms" /><ErrorState message={error} onRetry={reload} /></div> : <PageSkeleton />;

  const Detail = isFestFormType(data.form.form_type) ? FestFormDetail : EventFormDetail;
  return <Detail key={formId} form={data.form} event={data.event ?? null} onRefresh={reload} refreshing={loading} onFormChange={(form: CustomFormDetail) => setData((current) => (current ? { ...current, form } : current))} />;
}
