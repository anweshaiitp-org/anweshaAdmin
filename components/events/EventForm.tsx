'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useGoBack } from '@/hooks/useGoBack';
import { EventTag, SpecialEventType, type Event, type EventFormData } from '@/types/events';
import type { FestDayNumber } from '@/types/fest';
import { EventIdTakenError, confirmPosterUpload, createEvent, fetchAllEvents, getEventPosterUrl, getPosterUploadUrl, parseOrganizers, updateEvent, uploadPosterToS3 } from '@/lib/eventService';
import { PAYMENT_LINK_HINT, PAYMENT_LINK_LABEL, PAYMENT_LINK_PLACEHOLDER, paymentLinkError } from '@/lib/paymentLinks';
import { FEST_DAYS } from '@/lib/festConstants';
import { errorText, plural } from '@/lib/format';
import { words } from '@/components/ui/Badge';
import Field, { Check } from '@/components/ui/Field';
import Section from '@/components/ui/Section';
import { control, label, primary, secondary } from '@/components/ui/styles';
import TiptapEditor from '../TiptapEditor';
import PosterUpload from './PosterUpload';
import Select from '@/components/ui/Select';
import DateField from '@/components/ui/DateField';

const SPECIAL: Record<SpecialEventType, string> = {
  [SpecialEventType.FEST_PASS]: 'Fest pass',
  [SpecialEventType.GARBA]: 'Garba night',
  [SpecialEventType.PRONITE]: 'Pronite',
  [SpecialEventType.FLAGSHIP]: 'Flagship event',
  [SpecialEventType.FEST]: 'Fest entry',
  [SpecialEventType.OTHER]: 'Other',
};

const toInput = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const number = (value: string) => (value.trim() === '' ? NaN : Number(value));
const input = `${control} w-full`;
const TAKEN_WORDS = ['special', 'my', 'check-registration', 'update-entry-status', 'analytics', 'list', 'add'];

export default function EventForm({ initialData }: { initialData?: Event }) {
  const router = useRouter();
  const goBack = useGoBack(initialData ? `/admin/events/${encodeURIComponent(initialData.id)}` : '/admin/events/list');
  const [form, setForm] = useState(() => ({
    id: initialData?.id || '',
    name: initialData?.name || '',
    organizer: initialData?.organizer ? parseOrganizers(initialData.organizer).map(([name, contact]) => (contact ? `${name}:${contact}` : name)).join(', ') : '',
    venue: initialData?.venue || '',
    description: initialData?.description || '',
    start_time: toInput(initialData?.start_time),
    end_time: toInput(initialData?.end_time),
    registration_deadline: toInput(initialData?.registration_deadline),
    exit_enabled_at: toInput(initialData?.exit_enabled_at),
    prize: initialData?.prize || '',
    registration_fee: String(initialData?.registration_fee ?? 0),
    min_team_size: String(initialData?.min_team_size ?? 1),
    max_team_size: String(initialData?.max_team_size ?? 1),
    order: String(initialData?.order ?? 0),
    ca_points: String(initialData?.ca_points ?? 20),
    video: initialData?.video || '',
    registration_link: initialData?.registration_link || '',
    rulebook_url: initialData?.rulebook_url || '',
    payment_link: initialData?.payment_link || '',
    tags: initialData?.tags || ([] as EventTag[]),
    is_active: initialData?.is_active ?? false,
    is_online: initialData?.is_online ?? false,
    is_special: initialData?.is_special ?? false,
    special_event_type: initialData?.special_event_type || SpecialEventType.OTHER,
    is_parent: initialData?.is_parent ?? false,
    parent_event_id: initialData?.parent_event_id || '',
    fest_day: initialData?.fest_day ? String(initialData.fest_day) : '',
    require_aadhar: initialData?.require_aadhar ?? false,
    edition: initialData?.edition || '',
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [events, setEvents] = useState<Event[]>([]);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [start] = useState(() => JSON.stringify(form));
  const [posterUrl, setPosterUrl] = useState<string>();
  const [saving, setSaving] = useState(false);
  useUnsaved(!saving && (posterFile !== null || JSON.stringify(form) !== start));
  const parents = useMemo(() => events.filter((event) => event.is_parent && !event.parent_event_id && event.id !== initialData?.id).sort((a, b) => a.name.localeCompare(b.name)), [events, initialData?.id]);
  const subEvents = initialData?.sub_events?.length || 0;

  useEffect(() => {
    let active = true;
    fetchAllEvents()
      .then((events) => { if (active) setEvents(events); })
      .catch(() => { if (active) toast.error('The other events could not be loaded.'); });
    if (initialData?.poster) getEventPosterUrl(initialData.id).then((res) => { if (active) setPosterUrl(res.url); }).catch(() => undefined);
    return () => { active = false; };
  }, [initialData?.id, initialData?.poster]);

  const update = <K extends keyof typeof form>(name: K, value: (typeof form)[K]) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => (previous[name] ? { ...previous, [name]: undefined } : previous));
  };
  const text = (name: 'name' | 'rulebook_url' | 'organizer' | 'venue' | 'prize' | 'video' | 'registration_link' | 'payment_link' | 'edition' | 'registration_fee' | 'min_team_size' | 'max_team_size' | 'order' | 'ca_points' | 'start_time' | 'end_time' | 'registration_deadline' | 'exit_enabled_at') => ({
    value: form[name],
    'aria-invalid': Boolean(errors[name]),
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => update(name, event.target.value),
    className: input,
  });

  // Checked while typing. "garba" and "GARBA" would be too easy to mix up, so they count as the same.
  const newId = initialData ? '' : form.id.trim();
  const idOwner = newId && events.find((event) => event.id.toLowerCase() === newId.toLowerCase());
  const idProblem = !newId ? undefined
    : !/^[A-Za-z0-9_-]+$/.test(newId) ? 'Use only letters, numbers, - and _, without spaces.'
    : TAKEN_WORDS.includes(newId.toLowerCase()) ? 'This word cannot be used as an ID.'
    : idOwner ? `This ID is already used by ${idOwner.name}.` : undefined;

  const validate = () => {
    const found: typeof errors = {};
    if (idProblem) found.id = idProblem;
    if (!form.name.trim()) found.name = 'Enter a name.';
    if (!form.organizer.trim()) found.organizer = 'Enter at least one organiser.';
    if (!form.prize.trim()) found.prize = 'Enter the prize, for example 25000 or Goodies.';
    const whole = (name: 'registration_fee' | 'min_team_size' | 'max_team_size' | 'order' | 'ca_points', min: number) => {
      const value = number(form[name]);
      if (!Number.isFinite(value) || value < min) found[name] = `Enter a number, ${min} or more.`;
      else if (name !== 'registration_fee' && !Number.isInteger(value)) found[name] = 'Enter a whole number.';
    };
    whole('registration_fee', 0);
    whole('min_team_size', 1);
    whole('max_team_size', 1);
    if (!Number.isInteger(number(form.order))) found.order = 'Enter a whole number.';
    whole('ca_points', 0);
    if (!found.max_team_size && number(form.max_team_size) < number(form.min_team_size)) found.max_team_size = 'This cannot be smaller than the smallest team.';
    if (form.end_time && form.start_time && form.end_time <= form.start_time) found.end_time = 'The event must end after it starts.';
    if (form.registration_deadline && form.end_time && form.registration_deadline > form.end_time) found.registration_deadline = 'The last time to fill the form is after the event has ended.';
    if (form.exit_enabled_at && form.start_time && form.exit_enabled_at < form.start_time) found.exit_enabled_at = 'Exit cannot open before the event starts.';
    if (!form.is_parent && initialData?.is_parent && subEvents > 0) found.is_parent = 'Move or delete its sub-events first.';
    for (const name of ['video', 'registration_link', 'rulebook_url'] as const) if (form[name].trim() && !/^https?:\/\/\S+$/i.test(form[name].trim())) found[name] = 'Enter a full link that starts with https://';
    const link = paymentLinkError(form.payment_link);
    if (link) found.payment_link = link;
    setErrors(found);
    return Object.keys(found).length;
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const problems = validate();
    if (problems) {
      toast.error(`Check ${plural(problems, 'field')} marked in red.`);
      requestAnimationFrame(() => document.querySelector<HTMLElement>('form [role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      return;
    }
    setSaving(true);
    // A cleared time is sent as null, which removes it. Leaving it out would keep the old one.
    const time = (value: string) => (value ? new Date(value).toISOString() : initialData ? null : undefined);
    const payload = {
      ...form,
      id: newId || undefined,
      name: form.name.trim(),
      registration_fee: number(form.registration_fee),
      min_team_size: number(form.min_team_size),
      max_team_size: number(form.max_team_size),
      order: number(form.order),
      ca_points: number(form.ca_points),
      start_time: time(form.start_time),
      end_time: time(form.end_time),
      registration_deadline: time(form.registration_deadline),
      exit_enabled_at: time(form.exit_enabled_at),
      video: form.video.trim(),
      registration_link: form.registration_link.trim(),
      rulebook_url: form.rulebook_url.trim(),
      payment_link: form.payment_link.trim(),
      parent_event_id: form.is_parent ? '' : form.parent_event_id,
      edition: form.edition.trim().toUpperCase() || (initialData ? '' : undefined),
      fest_day: form.fest_day ? (Number(form.fest_day) as FestDayNumber) : null,
    } as Partial<EventFormData>;

    try {
      const id = initialData ? (await updateEvent(initialData.id, payload), initialData.id) : (await createEvent(payload)).event.id;
      if (posterFile) {
        try {
          const { uploadUrl, fileKey } = await getPosterUploadUrl(id, posterFile.name, posterFile.type);
          await uploadPosterToS3(uploadUrl, posterFile);
          await confirmPosterUpload(id, fileKey);
        } catch (err) {
          toast.error(`The event is saved, but not its poster: ${errorText(err, 'the upload failed.')}`);
        }
      }
      toast.success(initialData ? 'Event saved.' : 'Event created.');
      if (initialData) goBack();
      else router.replace(`/admin/events/${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof EventIdTakenError) {
        setErrors({ id: err.message });
        requestAnimationFrame(() => document.querySelector<HTMLElement>('form [role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      }
      toast.error(errorText(err, 'The event could not be saved.'));
      setSaving(false);
    }
  };

  const grid = 'grid gap-4 sm:grid-cols-2';
  return (
    <form onSubmit={save} noValidate className="max-w-4xl space-y-5">
      <Section title="About">
        <div className={grid}>
          <Field title="Name" needed error={errors.name}><input {...text('name')} /></Field>
          <Field
            title="Event ID"
            error={idProblem || errors.id}
            hint={initialData ? 'The ID cannot be changed.' : newId ? (events.length ? 'This ID is free. It cannot be changed later.' : 'It cannot be changed later.') : 'For example GARBA-2027. Empty: one is made for you. It cannot be changed later.'}
          >
            <input value={form.id} onChange={(event) => update('id', event.target.value)} disabled={Boolean(initialData)} aria-invalid={Boolean(idProblem || errors.id)} maxLength={80} autoComplete="off" autoCapitalize="none" spellCheck={false} className={`${input} font-mono`} />
          </Field>
          <Field title="Prize" needed error={errors.prize} hint="For example 25000 or Goodies."><input {...text('prize')} /></Field>
          <Field title="Organisers" needed error={errors.organizer} hint="Name:phone, separated by commas."><input {...text('organizer')} placeholder="Asha:9876543210, Ravi:9876501234" /></Field>
          <div className="sm:col-span-2">
            <span className={label}>Categories</span>
            <div className="flex flex-wrap gap-2">
              {Object.values(EventTag).map((tag) => {
                const on = form.tags.includes(tag);
                return <button key={tag} type="button" aria-pressed={on} onClick={() => update('tags', on ? form.tags.filter((item) => item !== tag) : [...form.tags, tag])} className={`h-9 rounded-lg border px-3 text-sm font-medium ${on ? 'border-accent bg-accent-soft text-accent-ink' : 'border-line-strong text-ink-2 hover:bg-surface-2'}`}>{words(tag)}</button>;
              })}
            </div>
          </div>
          <div className="sm:col-span-2">
            <span className={label}>Description</span>
            <TiptapEditor content={form.description} onChange={(html: string) => update('description', html)} />
          </div>
        </div>
      </Section>

      <Section title="When and where">
        <div className={grid}>
          <Field title="Event starts" error={errors.start_time} hint="When the event itself begins."><DateField time {...text('start_time')} className="" /></Field>
          <Field title="Event ends" error={errors.end_time} hint="When the event itself is over."><DateField time {...text('end_time')} className="" /></Field>
          <Field title="Registration deadline" error={errors.registration_deadline} hint="The last time to fill the form. Empty: the form stays open."><DateField time defaultTime="23:59" {...text('registration_deadline')} className="" /></Field>
          <Field title="Exit from the app opens" error={errors.exit_enabled_at} hint="From then on, people inside can check out in the app. Empty: off."><DateField time {...text('exit_enabled_at')} className="" /></Field>
          <Field title="Venue"><input {...text('venue')} disabled={form.is_online} /></Field>
          <Field title="Fest day" hint="Registered people may enter on this day, where day entry is on.">
            <Select value={form.fest_day} onChange={(event) => update('fest_day', event.target.value)} className="w-full">
              <option value="">Not on a fest day</option>
              {FEST_DAYS.map((day) => <option key={day} value={String(day)}>Day {day}</option>)}
            </Select>
          </Field>
          <Check title="Online event" checked={form.is_online} onChange={(value) => update('is_online', value)} />
        </div>
      </Section>

      <Section title="Registration">
        <div className={grid}>
          <Field title="Fee (₹)" needed error={errors.registration_fee} hint="0 for a free event."><input type="number" min={0} inputMode="decimal" {...text('registration_fee')} /></Field>
          <Field title="Campus Ambassador points" needed error={errors.ca_points} hint="Given when someone registers with an ambassador's code."><input type="number" min={0} inputMode="numeric" {...text('ca_points')} /></Field>
          <Field title="Smallest team" needed error={errors.min_team_size}><input type="number" min={1} inputMode="numeric" {...text('min_team_size')} /></Field>
          <Field title="Largest team" needed error={errors.max_team_size} hint="1 and 1 for single registration."><input type="number" min={1} inputMode="numeric" {...text('max_team_size')} /></Field>
          <Check title="Needs an Aadhaar card" hint="People must upload it before they register." checked={form.require_aadhar} onChange={(value) => update('require_aadhar', value)} className="sm:col-span-2" />
        </div>
      </Section>

      <Section title="Type and place in the fest">
        <div className={grid}>
          <Check title="Special event or pass" hint="For example a fest pass, Garba or a pronite." checked={form.is_special} onChange={(value) => update('is_special', value)} />
          {form.is_special ? (
            <Field title="Special type">
              <Select value={form.special_event_type} onChange={(event) => update('special_event_type', event.target.value as SpecialEventType)} className="w-full">
                {Object.entries(SPECIAL).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </Select>
            </Field>
          ) : <span className="hidden sm:block" />}
          <div>
            <Check title="Parent of other events" hint={subEvents ? `It has ${plural(subEvents, 'sub-event')}. People register for those, not for the parent.` : 'People register for its sub-events, not for the parent.'} checked={form.is_parent} onChange={(value) => { update('is_parent', value); if (value) update('parent_event_id', ''); }} />
            {errors.is_parent && <p role="alert" className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.is_parent}</p>}
          </div>
          <Field title="Part of" hint="A sub-event takes its special type from the parent.">
            <Select value={form.parent_event_id} disabled={form.is_parent} onChange={(event) => update('parent_event_id', event.target.value)} className="w-full">
              <option value="">No parent event</option>
              {form.parent_event_id && !parents.some((event) => event.id === form.parent_event_id) && <option value={form.parent_event_id}>Parent chosen earlier</option>}
              {parents.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
            </Select>
          </Field>
          <Field title="Earlier edition" hint="Only for an old event, for example GARBA_2026. It is kept, but gives no ticket."><input {...text('edition')} maxLength={40} /></Field>
          <Field title="Place in the list" needed error={errors.order} hint="Smaller numbers come first."><input type="number" {...text('order')} /></Field>
        </div>
      </Section>

      <Section title="Links and poster">
        <div className={grid}>
          <Field title="Video" error={errors.video}><input type="url" {...text('video')} placeholder="https://" /></Field>
          <Field title="Rulebook" error={errors.rulebook_url} hint="Link to the rules, for example a PDF on Google Drive."><input type="url" {...text('rulebook_url')} placeholder="https://" /></Field>
          <Field title="Registration on another site" error={errors.registration_link}><input type="url" {...text('registration_link')} placeholder="https://" /></Field>
          <Field title={PAYMENT_LINK_LABEL} error={errors.payment_link} hint={PAYMENT_LINK_HINT} className="sm:col-span-2"><input type="url" {...text('payment_link')} placeholder={PAYMENT_LINK_PLACEHOLDER} /></Field>
          <div className="sm:col-span-2"><span className={label}>Poster</span><PosterUpload currentPosterUrl={posterUrl} onFileSelect={setPosterFile} /></div>
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-3 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas px-3 py-3 sm:mx-0 sm:px-0">
        <Check title="Visible to everyone" checked={form.is_active} onChange={(value) => update('is_active', value)} />
        <div className="flex gap-2">
          <button type="button" className={secondary} onClick={goBack} disabled={saving}>Cancel</button>
          <button type="submit" className={primary} disabled={saving}>{saving ? 'Saving' : initialData ? 'Save' : 'Create event'}</button>
        </div>
      </div>
    </form>
  );
}
