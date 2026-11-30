'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiAlertCircle, FiCheckCircle, FiFileText, FiPlus, FiRefreshCw, FiSearch, FiUsers } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import { useFestResource } from '@/hooks/useFestResource';
import { fetchForms, updateForm } from '@/lib/formService';
import { fetchEvents, fetchSpecialEvents } from '@/lib/eventService';
import { errorMessage } from '@/lib/festFormat';
import { FORM_TYPE_LABELS, FORM_TYPES } from '@/lib/festConstants';
import type { CustomFormSummary } from '@/types/forms';
import type { Event } from '@/types/events';
import type { FormType } from '@/types/fest';
import ShareFormModal, { getPublicFormUrl } from '@/components/forms/ShareFormModal';
import CreateFormModal from '@/components/forms/CreateFormModal';
import FormsTableRow from '@/components/forms/FormsTableRow';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
type TypeFilter = 'ALL' | FormType;

const loadForms = async () => (await fetchForms()).forms || [];

const loadEvents = async () => {
  const [regular, special] = await Promise.allSettled([fetchEvents(), fetchSpecialEvents()]);
  const combined: Event[] = [];
  if (regular.status === 'fulfilled') combined.push(...(regular.value.events || []));
  if (special.status === 'fulfilled') combined.push(...(special.value.events || []));
  return Array.from(new Map(combined.map((event) => [event.id, event])).values());
};

function MetricCard({ dark, label, value, icon: Icon, tone }: { dark: boolean; label: string; value: number; icon: React.ElementType; tone: string }) {
  return (
    <div className={`p-4 rounded-2xl border shadow-sm ${dark ? 'bg-gray-800/80 border-gray-700/60' : 'bg-white border-gray-200'}`}>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium uppercase tracking-wider ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{label}</span>
        <div className={`p-2 rounded-xl ${tone}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="text-2xl font-bold mt-2">{value}</p>
    </div>
  );
}

function FilterChip({ active, dark, label, onClick }: { active: boolean; dark: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
        active ? 'bg-amber-500 text-white shadow' : dark ? 'bg-gray-900 border border-gray-700 text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
    >
      {label}
    </button>
  );
}

export default function FormsManagementPage() {
  const { isDarkMode: dark } = useAuth();
  const router = useRouter();
  const forms = useFestResource<CustomFormSummary[]>(loadForms, true, 'Failed to load forms');
  const events = useFestResource<Event[]>(loadEvents, true, 'Failed to load events');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [shareModalForm, setShareModalForm] = useState<CustomFormSummary | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const list = useMemo(() => forms.data || [], [forms.data]);

  const filteredForms = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return list.filter((form) => {
      const matchesSearch = [form.title, form.event_name, form.target_college, form.form_id, form.leader_email].some((value) =>
        (value || '').toLowerCase().includes(q)
      );
      const matchesStatus = statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? form.is_active : !form.is_active);
      const matchesType = typeFilter === 'ALL' || (form.form_type || 'EVENT') === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [list, searchQuery, statusFilter, typeFilter]);

  const stats = useMemo(
    () => ({
      total: list.length,
      active: list.filter((form) => form.is_active).length,
      capacity: list.reduce((sum, form) => sum + (Number(form.max_capacity) || 0), 0),
      uses: list.reduce((sum, form) => sum + (Number(form.current_uses) || 0), 0)
    }),
    [list]
  );

  const openForm = useCallback((form: CustomFormSummary) => router.push(`/admin/forms/${form.form_id}`), [router]);

  const toggleActive = async (form: CustomFormSummary) => {
    const next = !form.is_active;
    try {
      await updateForm(form.form_id, { is_active: next });
      forms.setData((current) => (current || []).map((item) => (item.form_id === form.form_id ? { ...item, is_active: next } : item)));
      toast.success(`Form marked as ${next ? 'active' : 'inactive'}`);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to update status'));
    }
  };

  const copyLink = (form: CustomFormSummary) => {
    void navigator.clipboard.writeText(getPublicFormUrl(form.form_id));
    setCopiedId(form.form_id);
    toast.success('Form link copied to clipboard');
    setTimeout(() => setCopiedId((current) => (current === form.form_id ? null : current)), 2000);
  };

  return (
    <div className={`min-h-screen p-4 md:p-8 ${dark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
            <FiFileText className="text-amber-500" />
            Registration Forms
          </h1>
          <p className={`mt-1 text-sm ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
            Event links, group registrations led by a leader, and college contingents. Open a form to manage members, orders and settings.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={forms.reload}
            className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
              dark ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-300' : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'
            }`}
            title="Refresh forms"
          >
            <FiRefreshCw className={forms.loading ? 'animate-spin' : ''} size={18} />
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <FiPlus size={18} />
            Create New Form
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <MetricCard dark={dark} label="Total forms" value={stats.total} icon={FiFileText} tone="bg-blue-500/10 text-blue-500" />
        <MetricCard dark={dark} label="Active links" value={stats.active} icon={FiCheckCircle} tone="bg-emerald-500/10 text-emerald-500" />
        <MetricCard dark={dark} label="Capacity allocated" value={stats.capacity} icon={FiUsers} tone="bg-purple-500/10 text-purple-500" />
        <MetricCard dark={dark} label="Seats used" value={stats.uses} icon={FiUsers} tone="bg-amber-500/10 text-amber-500" />
      </div>

      <div className={`p-4 rounded-2xl border mb-6 flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center ${dark ? 'bg-gray-800/60 border-gray-700/60' : 'bg-white border-gray-200'}`}>
        <div className="relative w-full lg:w-96">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search title, event, college, leader or ID..."
            className={`w-full pl-10 pr-4 py-2 rounded-xl border text-sm outline-none transition-all ${
              dark ? 'bg-gray-900 border-gray-700 text-white focus:border-amber-500' : 'bg-gray-50 border-gray-200 text-gray-900 focus:border-amber-500'
            }`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-medium ${dark ? 'text-gray-400' : 'text-gray-500'}`}>Type:</span>
          <FilterChip active={typeFilter === 'ALL'} dark={dark} label="ALL" onClick={() => setTypeFilter('ALL')} />
          {FORM_TYPES.map((type) => (
            <FilterChip key={type} active={typeFilter === type} dark={dark} label={FORM_TYPE_LABELS[type].toUpperCase()} onClick={() => setTypeFilter(type)} />
          ))}
          <span className={`text-xs font-medium ml-2 ${dark ? 'text-gray-400' : 'text-gray-500'}`}>Status:</span>
          {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((status) => (
            <FilterChip key={status} active={statusFilter === status} dark={dark} label={status} onClick={() => setStatusFilter(status)} />
          ))}
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden shadow-sm ${dark ? 'bg-gray-800/80 border-gray-700/60' : 'bg-white border-gray-200'}`}>
        {forms.loading && !forms.data ? (
          <div className="p-12 text-center text-gray-400">
            <FiRefreshCw className="animate-spin mx-auto mb-3" size={28} />
            <p className="text-sm">Loading forms...</p>
          </div>
        ) : forms.error && !forms.data ? (
          <div className="p-12 text-center text-gray-400">
            <FiAlertCircle className="mx-auto mb-3 text-rose-500" size={32} />
            <p className="text-base font-semibold">{forms.error}</p>
            <button type="button" onClick={forms.reload} className="mt-3 text-xs font-semibold text-amber-500 hover:underline cursor-pointer">
              Try again
            </button>
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <FiAlertCircle className="mx-auto mb-3 text-gray-500" size={32} />
            <p className="text-base font-semibold">No forms found</p>
            <p className="text-xs mt-1 text-gray-500">
              {searchQuery || statusFilter !== 'ALL' || typeFilter !== 'ALL' ? 'Try adjusting your filters' : 'Create your first form to get started.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className={`text-xs uppercase font-semibold border-b ${dark ? 'bg-gray-900/60 text-gray-400 border-gray-700' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
                <tr>
                  <th className="py-3.5 px-4">Form</th>
                  <th className="py-3.5 px-4">Target College</th>
                  <th className="py-3.5 px-4">Usage & Capacity</th>
                  <th className="py-3.5 px-4">Fee / Payment</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${dark ? 'divide-gray-700/60' : 'divide-gray-100'}`}>
                {filteredForms.map((form) => (
                  <FormsTableRow
                    key={form.form_id}
                    form={form}
                    dark={dark}
                    copied={copiedId === form.form_id}
                    onOpen={openForm}
                    onToggleActive={toggleActive}
                    onCopy={copyLink}
                    onShare={setShareModalForm}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isCreateOpen && (
        <CreateFormModal
          dark={dark}
          events={events.data || []}
          eventsLoading={events.loading}
          onClose={() => setIsCreateOpen(false)}
          onCreated={forms.reload}
        />
      )}

      <ShareFormModal isOpen={Boolean(shareModalForm)} onClose={() => setShareModalForm(null)} form={shareModalForm} isDark={dark} />
    </div>
  );
}
