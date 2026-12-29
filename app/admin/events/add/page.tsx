import EventForm from '@/components/events/EventForm';
import BackLink from '@/components/ui/BackLink';
import PageHeader from '@/components/ui/PageHeader';

export default function AddEventPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="New event" actions={<BackLink parent="/admin/events/list" />} />
      <EventForm />
    </div>
  );
}
