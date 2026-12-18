'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { EventTag, SpecialEventType } from '@/types/events';
import type { Event } from '@/types/events';
import type { FestDayNumber } from '@/types/fest';
import { createEvent, updateEvent, parseOrganizers } from '@/lib/eventService';
import { PAYMENT_LINK_HINT, PAYMENT_LINK_LABEL, PAYMENT_LINK_PLACEHOLDER, paymentLinkError } from '@/lib/paymentLinks';
import PosterUpload from './PosterUpload';
import EventHierarchyFields from './EventHierarchyFields';
import toast from 'react-hot-toast';
import { FiLoader, FiStar } from 'react-icons/fi';
import TiptapEditor from '../TiptapEditor';

interface EventFormProps {
  initialData?: Partial<Event>;
}

const toLocalInputValue = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function EventForm({ initialData }: EventFormProps) {
  const router = useRouter();
  const { isDarkMode } = useAuth();
  const isEditMode = !!initialData?.id;

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    organizer: initialData?.organizer ? parseOrganizers(initialData.organizer).map(([n, r]) => `${n}:${r}`).join(', ') : '',
    venue: initialData?.venue || '',
    description: initialData?.description || '',
    start_time: toLocalInputValue(initialData?.start_time),
    end_time: toLocalInputValue(initialData?.end_time),
    exit_enabled_at: toLocalInputValue(initialData?.exit_enabled_at),
    prize: initialData?.prize || '',
    registration_fee: initialData?.registration_fee ?? 0,
    registration_deadline: toLocalInputValue(initialData?.registration_deadline),
    video: initialData?.video || '',
    tags: initialData?.tags || [] as EventTag[],
    max_team_size: initialData?.max_team_size ?? 1,
    min_team_size: initialData?.min_team_size ?? 1,
    is_active: initialData?.is_active ?? false,
    is_online: initialData?.is_online ?? false,
    registration_link: initialData?.registration_link || '',
    payment_link: initialData?.payment_link || '',
    order: initialData?.order ?? 0,
    is_special: initialData?.is_special ?? false,
    special_event_type: initialData?.special_event_type || SpecialEventType.OTHER,
    ca_points: initialData?.ca_points ?? 20,
    is_parent: initialData?.is_parent ?? false,
    parent_event_id: initialData?.parent_event_id || '',
    fest_day: initialData?.fest_day ? String(initialData.fest_day) : '',
    require_aadhar: initialData?.require_aadhar ?? false,
  });

  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [currentPosterUrl, setCurrentPosterUrl] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (initialData?.id && initialData?.poster) {
      fetch(`/api/admin/events/${encodeURIComponent(initialData.id)}/poster`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.url) setCurrentPosterUrl(data.url);
        })
        .catch(console.error);
    }
  }, [initialData?.id, initialData?.poster]);

  // ---- Validation ----
  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = 'Event name is required';
    if (!formData.organizer.trim()) errs.organizer = 'Organizer is required';
    if (!formData.prize.trim()) errs.prize = 'Prize info is required';
    if (formData.max_team_size < formData.min_team_size)
      errs.max_team_size = 'Max must be ≥ min team size';
    if (formData.min_team_size < 1) errs.min_team_size = 'Min team size must be ≥ 1';
    if (formData.registration_fee < 0) errs.registration_fee = 'Fee cannot be negative';
    if (formData.start_time && formData.end_time && formData.start_time >= formData.end_time)
      errs.end_time = 'End time must be after start time';
    if (formData.exit_enabled_at && formData.start_time && formData.exit_enabled_at < formData.start_time)
      errs.exit_enabled_at = 'Exit cannot open before the event starts';
    if (formData.is_parent && formData.parent_event_id)
      errs.parent_event_id = 'A parent event cannot also be a sub-event';
    if (!formData.is_parent && initialData?.is_parent && (initialData.sub_events?.length || 0) > 0)
      errs.is_parent = 'Move or remove its sub-events before turning this into a normal event';
    const paymentLinkProblem = paymentLinkError(formData.payment_link);
    if (paymentLinkProblem) errs.payment_link = paymentLinkProblem;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ---- Submit ----
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    const toastId = toast.loading(isEditMode ? 'Updating event…' : 'Creating event…');

    try {
      const payload = {
        ...formData,
        start_time: formData.start_time ? new Date(formData.start_time).toISOString() : undefined,
        end_time: formData.end_time ? new Date(formData.end_time).toISOString() : undefined,
        registration_deadline: formData.registration_deadline
          ? new Date(formData.registration_deadline).toISOString()
          : undefined,
        exit_enabled_at: formData.exit_enabled_at
          ? new Date(formData.exit_enabled_at).toISOString()
          : isEditMode ? null : undefined,
        parent_event_id: formData.is_parent ? '' : formData.parent_event_id,
        payment_link: formData.payment_link.trim(),
        fest_day: formData.fest_day ? (Number(formData.fest_day) as FestDayNumber) : null,
      };

      let eventId = initialData?.id;

      if (isEditMode) {
        await updateEvent(eventId!, payload);
        toast.success('Event updated successfully!', { id: toastId });
      } else {
        const res = await createEvent(payload);
        eventId = res.event.id;
        toast.success('Event created successfully!', { id: toastId });
      }

      // Handle Poster Upload if a file was selected
      if (posterFile && eventId) {
        toast.loading('Uploading poster...', { id: toastId });
        try {
          // 1. Get presigned URL (FIXED: Added fileName to the query string)
          const uploadEndpoint = `/api/admin/events/${encodeURIComponent(eventId)}/poster/upload-url?contentType=${encodeURIComponent(posterFile.type)}&fileName=${encodeURIComponent(posterFile.name)}`;
          
          const urlRes = await fetch(uploadEndpoint);
          const urlData = await urlRes.json();
          
          if (!urlData.uploadUrl) throw new Error(urlData.message || 'Failed to get upload URL');

          // 2. Upload file to S3
          const uploadRes = await fetch(urlData.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': posterFile.type },
            body: posterFile
          });
          
          if (!uploadRes.ok) throw new Error('Failed to upload file to storage');

          // 3. Confirm upload with backend
          const confirmRes = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}/poster`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileKey: urlData.fileKey })
          });

          if (!confirmRes.ok) throw new Error('Failed to save poster key');

          toast.success('Poster uploaded successfully!', { id: toastId });
        } catch (uploadErr: any) {
          console.error('Poster upload error:', uploadErr);
          toast.error('Event saved, but poster upload failed', { id: toastId });
        }
      }

      router.push(isEditMode ? `/admin/events/${eventId}` : '/admin/events/list');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save event', { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  // ---- Helpers ----
  const update = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const toggleTag = (tag: EventTag) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  // ---- Styles ----
  const inputCls = `w-full px-4 py-3 border-2 rounded-xl text-sm font-medium outline-none transition-colors ${
    isDarkMode
      ? 'border-gray-700 bg-gray-800 text-white placeholder-gray-500 focus:border-blue-500'
      : 'border-[#EFF6FF] bg-[#EFF6FF]/30 text-gray-900 placeholder-gray-400 focus:border-[#2563EB] focus:bg-[#EFF6FF]/50'
  }`;

  const labelCls = `block text-xs font-bold uppercase tracking-wider mb-2 ${
    isDarkMode ? 'text-gray-400' : 'text-[#2563EB]/70'
  }`;

  const errorCls = 'text-red-500 text-xs font-semibold mt-1';

  return (
    <form onSubmit={handleSubmit} className={`w-full max-w-5xl rounded-2xl border p-6 md:p-8 ${
      isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'
    }`}>
      {/* ---- Basic Info ---- */}
      <h2 className={`text-sm font-bold uppercase tracking-wider mb-5 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
        Basic Information
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        <div>
          <label className={labelCls}>Event Name *</label>
          <input className={inputCls} value={formData.name} onChange={(e) => update('name', e.target.value)} placeholder="e.g. Robo Wars" />
          {errors.name && <p className={errorCls}>{errors.name}</p>}
        </div>
        <div>
          <label className={labelCls}>Organizers *</label>
          <input 
            className={inputCls} 
            value={formData.organizer} 
            onChange={(e) => update('organizer', e.target.value)} 
            placeholder="Prashant:620397552, Rahul:9934" 
          />
          {errors.organizer && <p className={errorCls}>{errors.organizer}</p>}
          <p className={`text-[10px] mt-1 ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`}>
            Format: "Name:Phone, Name2:Phone2"
          </p>
        </div>
        <div>
          <label className={labelCls}>Venue</label>
          <input className={inputCls} value={formData.venue} onChange={(e) => update('venue', e.target.value)} placeholder="e.g. Main Stage" />
        </div>
        <div>
          <label className={labelCls}>Display Order</label>
          <input type="number" className={inputCls} value={formData.order} onChange={(e) => update('order', parseInt(e.target.value) || 0)} />
        </div>
      </div>

      {/* ---- Description ---- */}
      <div className="mb-8">
        <label className={labelCls}>Description</label>
        {/* 2. Replace textarea with TiptapEditor */}
        <TiptapEditor
          content={formData.description}
          onChange={(html) => update('description', html)}
          isDarkMode={isDarkMode}
        />
      </div>

      {/* ---- Date & Time ---- */}
      <h2 className={`text-sm font-bold uppercase tracking-wider mb-5 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
        Schedule
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div>
          <label className={labelCls}>Start Time</label>
          <input type="datetime-local" className={inputCls} value={formData.start_time} onChange={(e) => update('start_time', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>End Time</label>
          <input type="datetime-local" className={inputCls} value={formData.end_time} onChange={(e) => update('end_time', e.target.value)} />
          {errors.end_time && <p className={errorCls}>{errors.end_time}</p>}
        </div>
        <div>
          <label className={labelCls}>Registration Deadline</label>
          <input type="datetime-local" className={inputCls} value={formData.registration_deadline} onChange={(e) => update('registration_deadline', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Exit Opens At</label>
          <input type="datetime-local" className={inputCls} value={formData.exit_enabled_at} onChange={(e) => update('exit_enabled_at', e.target.value)} />
          {errors.exit_enabled_at && <p className={errorCls}>{errors.exit_enabled_at}</p>}
          <p className={`text-[10px] mt-1 ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`}>
            Attendees scanned in at the gate can exit from the app after this time. Exiting revokes their QR. Leave empty to keep exit off.
          </p>
          {formData.exit_enabled_at && (
            <button
              type="button"
              onClick={() => update('exit_enabled_at', '')}
              className={`mt-1 text-[11px] font-bold ${isDarkMode ? 'text-red-400 hover:text-red-300' : 'text-red-500 hover:text-red-600'}`}
            >
              Turn off exit
            </button>
          )}
        </div>
      </div>

      {/* ---- Registration & Prizes ---- */}
      <h2 className={`text-sm font-bold uppercase tracking-wider mb-5 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
        Registration & Prizes
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div>
          <label className={labelCls}>Prize *</label>
          <input className={inputCls} value={formData.prize} onChange={(e) => update('prize', e.target.value)} placeholder="e.g. 25000 or Goodies" />
          {errors.prize && <p className={errorCls}>{errors.prize}</p>}
        </div>
        <div>
          <label className={labelCls}>Registration Fee (₹)</label>
          <input type="number" min={0} className={inputCls} value={formData.registration_fee} onChange={(e) => update('registration_fee', parseInt(e.target.value) || 0)} />
          {errors.registration_fee && <p className={errorCls}>{errors.registration_fee}</p>}
        </div>
        <div>
          <label className={labelCls}>Min Team Size</label>
          <input type="number" min={1} className={inputCls} value={formData.min_team_size} onChange={(e) => update('min_team_size', parseInt(e.target.value) || 1)} />
          {errors.min_team_size && <p className={errorCls}>{errors.min_team_size}</p>}
        </div>
        <div>
          <label className={labelCls}>Max Team Size</label>
          <input type="number" min={1} className={inputCls} value={formData.max_team_size} onChange={(e) => update('max_team_size', parseInt(e.target.value) || 1)} />
          {errors.max_team_size && <p className={errorCls}>{errors.max_team_size}</p>}
        </div>
      </div>

      {/* ---- Tags ---- */}
      <div className="mb-8">
        <label className={labelCls}>Tags / Categories</label>
        <div className="flex flex-wrap gap-2">
          {Object.values(EventTag).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg uppercase tracking-wide transition-all border ${
                formData.tags.includes(tag)
                  ? isDarkMode
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-[#2563EB] text-white border-[#2563EB]'
                  : isDarkMode
                    ? 'bg-gray-700 text-gray-400 border-gray-600 hover:border-gray-500'
                    : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300'
              }`}
            >
              {tag.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* ---- Special Event Configuration ---- */}
      <div className={`p-5 rounded-2xl border mb-8 ${
        formData.is_special
          ? isDarkMode 
            ? 'bg-purple-950/20 border-purple-800/60 shadow-lg shadow-purple-950/10' 
            : 'bg-purple-50/70 border-purple-200 shadow-sm'
          : isDarkMode 
            ? 'bg-gray-800/40 border-gray-700/60' 
            : 'bg-gray-50/60 border-gray-200'
      }`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl ${formData.is_special ? 'bg-purple-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500'}`}>
              <FiStar className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                Special Event / Fest Pass Flag
              </h3>
              <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Classify this item as an All-Access Pass, Garba Night, Pronite, or Flagship Event.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.is_special}
              onChange={(e) => update('is_special', e.target.checked)}
              className="w-5 h-5 rounded border-2 border-purple-400 text-purple-600 focus:ring-purple-500"
            />
            <span className="text-sm font-bold text-purple-600 dark:text-purple-400">
              {formData.is_special ? 'Special Event Enabled' : 'Regular Event'}
            </span>
          </label>
        </div>

        {formData.is_special && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-purple-200 dark:border-purple-800/40">
            <div>
              <label className={labelCls}>Special Event Type *</label>
              <select
                value={formData.special_event_type}
                onChange={(e) => update('special_event_type', e.target.value as SpecialEventType)}
                className={inputCls}
              >
                <option value={SpecialEventType.FEST_PASS}>FEST PASS (All-Access Pass)</option>
                <option value={SpecialEventType.GARBA}>GARBA (Garba & Dandiya Night)</option>
                <option value={SpecialEventType.PRONITE}>PRONITE (Celebrity / Artist Night)</option>
                <option value={SpecialEventType.FLAGSHIP}>FLAGSHIP (Major Keynote / Showcase)</option>
                <option value={SpecialEventType.FEST}>FEST (General Fest Admission)</option>
                <option value={SpecialEventType.OTHER}>OTHER (Special Workshop / VIP Entry)</option>
              </select>
            </div>

            <div>
              <label className={labelCls}>CA Referral Points Awarded</label>
              <input
                type="number"
                min={0}
                value={formData.ca_points}
                onChange={(e) => update('ca_points', parseInt(e.target.value) || 0)}
                placeholder="20"
                className={inputCls}
              />
              <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Points credited to the Campus Ambassador when a user registers with their referral code.
              </p>
            </div>
          </div>
        )}
      </div>

      <EventHierarchyFields
        eventId={initialData?.id}
        subEventCount={initialData?.sub_events?.length || 0}
        isParent={formData.is_parent}
        parentEventId={formData.parent_event_id}
        festDay={formData.fest_day}
        requireAadhar={formData.require_aadhar}
        errors={errors}
        isDarkMode={isDarkMode}
        inputCls={inputCls}
        labelCls={labelCls}
        onChange={update}
      />

      {/* ---- Toggles ---- */}
      <div className="flex flex-wrap gap-8 mb-8">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.is_active}
            onChange={(e) => update('is_active', e.target.checked)}
            className="w-5 h-5 rounded border-2 border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className={`text-sm font-semibold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Active (visible to users)
          </span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.is_online}
            onChange={(e) => update('is_online', e.target.checked)}
            className="w-5 h-5 rounded border-2 border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className={`text-sm font-semibold ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Online Event
          </span>
        </label>
      </div>

      {/* ---- Links ---- */}
      <h2 className={`text-sm font-bold uppercase tracking-wider mb-5 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
        Links & Media
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        <div>
          <label className={labelCls}>YouTube Video</label>
          <input className={inputCls} value={formData.video} onChange={(e) => update('video', e.target.value)} placeholder="https://youtube.com/watch?v=..." />
        </div>
        <div>
          <label className={labelCls}>External Registration Link</label>
          <input className={inputCls} value={formData.registration_link} onChange={(e) => update('registration_link', e.target.value)} placeholder="https://forms.google.com/..." />
        </div>
        <div className="md:col-span-2">
          <label className={labelCls}>{PAYMENT_LINK_LABEL}</label>
          <input
            type="url"
            inputMode="url"
            className={`${inputCls} ${errors.payment_link ? '!border-red-500' : ''}`}
            value={formData.payment_link}
            onChange={(e) => update('payment_link', e.target.value)}
            placeholder={PAYMENT_LINK_PLACEHOLDER}
          />
          {errors.payment_link ? (
            <p className={errorCls}>{errors.payment_link}</p>
          ) : (
            <p className={`text-[10px] mt-1 ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`}>{PAYMENT_LINK_HINT}</p>
          )}
        </div>
      </div>

      {/* ---- Poster Upload ---- */}
      <div className="mb-10">
        <label className={labelCls}>Event Poster</label>
        <PosterUpload
          currentPosterUrl={currentPosterUrl}
          onFileSelect={setPosterFile}
        />
        <p className={`text-[10px] mt-2 ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`}>
          Poster will be uploaded via the S3 presigned URL flow after saving the event.
        </p>
      </div>

      {/* ---- Actions ---- */}
      <div className={`flex justify-end gap-4 pt-6 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-100'}`}>
        <button
          type="button"
          onClick={() => router.back()}
          className={`px-6 py-3 rounded-xl text-sm font-bold transition-all ${
            isDarkMode
              ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className={`px-8 py-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 min-w-[140px] justify-center disabled:opacity-50 disabled:cursor-not-allowed ${
            isDarkMode
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]'
          }`}
        >
          {saving ? (
            <>
              <FiLoader className="animate-spin" size={16} />
              Saving…
            </>
          ) : isEditMode ? (
            'Update Event'
          ) : (
            'Create Event'
          )}
        </button>
      </div>
    </form>
  );
}
