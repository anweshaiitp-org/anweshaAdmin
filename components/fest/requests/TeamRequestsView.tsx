'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import type { Event } from '@/types/events';
import type { TeamRequest, TeamRequestStatus } from '@/types/fest';
import type { CustomFormDetail } from '@/types/forms';
import { useFestResource } from '@/hooks/useFestResource';
import { countNewTeamRequests, publishNewTeamRequestCount } from '@/hooks/useNewTeamRequestCount';
import { fetchAllEvents } from '@/lib/eventService';
import { FORM_TYPE_LABELS, TEAM_REQUEST_STATUS_LABELS, TEAM_REQUEST_STATUSES, TEAM_REQUEST_TYPES } from '@/lib/festConstants';
import { fetchTeamRequests, updateTeamRequest } from '@/lib/festService';
import { errorMessage } from '@/lib/festFormat';
import ErrorState from '@/components/events/ErrorState';
import CreateFormModal from '@/components/forms/CreateFormModal';
import LoadingBlock from '../LoadingBlock';
import EmptyOrders from '../orders/EmptyOrders';
import OrdersToolbar from '../orders/OrdersToolbar';
import { festCard, festChip, festMuted, festTab } from '../styles';
import FormHandoffDialog from './FormHandoffDialog';
import TeamRequestDrawer from './TeamRequestDrawer';
import TeamRequestsList from './TeamRequestsList';
import {
  TEAM_REQUEST_SORT_LABELS,
  TEAM_REQUEST_SORTS,
  exportTeamRequestsCsv,
  filterTeamRequests,
  findRequestEvent,
  teamRequestDraft,
  type TeamRequestFilters,
  type TeamRequestSort
} from './teamRequestUtils';

export type TeamRequestView = TeamRequestStatus | 'ALL';

export const TEAM_REQUEST_VIEWS: TeamRequestView[] = [...TEAM_REQUEST_STATUSES, 'ALL'];

interface TeamRequestsViewProps {
  dark: boolean;
  canManage: boolean;
  initialView: TeamRequestView;
  onViewChange: (view: TeamRequestView) => void;
}

interface Handoff {
  request: TeamRequest;
  formId: string;
  linked: boolean;
  linking: boolean;
}

const loadRequests = async () => (await fetchTeamRequests()).requests || [];

const viewLabel = (view: TeamRequestView) => (view === 'ALL' ? 'All' : TEAM_REQUEST_STATUS_LABELS[view]);

const INITIAL_FILTERS: TeamRequestFilters = { query: '', type: 'ALL', sort: 'NEWEST' };

export default function TeamRequestsView({ dark, canManage, initialView, onViewChange }: TeamRequestsViewProps) {
  const requests = useFestResource<TeamRequest[]>(loadRequests, true, 'Failed to load team requests');
  const events = useFestResource<Event[]>(fetchAllEvents, canManage, 'Failed to load events');
  const { setData } = requests;

  const [view, setView] = useState<TeamRequestView>(initialView);
  const [filters, setFilters] = useState<TeamRequestFilters>(INITIAL_FILTERS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState<TeamRequest | null>(null);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const createdRef = useRef(false);

  const list = useMemo(() => requests.data || [], [requests.data]);
  const eventList = useMemo(() => events.data || [], [events.data]);

  useEffect(() => {
    if (requests.data) publishNewTeamRequestCount(countNewTeamRequests(requests.data));
  }, [requests.data]);

  const counts = useMemo(() => {
    const result: Record<TeamRequestView, number> = { ALL: list.length, NEW: 0, CONTACTED: 0, FORM_CREATED: 0, REJECTED: 0 };
    list.forEach((request) => {
      result[request.status] = (result[request.status] || 0) + 1;
    });
    return result;
  }, [list]);

  const inView = useMemo(() => (view === 'ALL' ? list : list.filter((request) => request.status === view)), [list, view]);
  const visible = useMemo(() => filterTeamRequests(inView, filters), [inView, filters]);
  const openRequest = useMemo(() => list.find((request) => request.request_id === openId) || null, [list, openId]);
  const filtered = filters.query.trim() !== '' || filters.type !== 'ALL';

  const applyUpdate = useCallback(
    (updated: TeamRequest) => setData((current) => (current || []).map((request) => (request.request_id === updated.request_id ? updated : request))),
    [setData]
  );

  const patchFilters = (patch: Partial<TeamRequestFilters>) => setFilters((current) => ({ ...current, ...patch }));

  const select = (next: TeamRequestView) => {
    setView(next);
    onViewChange(next);
  };

  const open = useCallback((request: TeamRequest) => setOpenId(request.request_id), []);
  const closeDrawer = useCallback(() => setOpenId(null), []);

  const startCreate = useCallback(
    (request: TeamRequest) => {
      if (request.request_type === 'GROUP' && !findRequestEvent(request, eventList)) {
        toast.error('Could not find the requested event. Pick the event in the form.');
      }
      createdRef.current = false;
      setOpenId(null);
      setCreating(request);
    },
    [eventList]
  );

  const closeCreate = () => {
    if (!createdRef.current && creating) setOpenId(creating.request_id);
    createdRef.current = false;
    setCreating(null);
  };

  const linkForm = async (request: TeamRequest, formId: string) => {
    setHandoff({ request, formId, linked: false, linking: true });
    try {
      const res = await updateTeamRequest(request.request_id, { form_id: formId, status: 'FORM_CREATED' });
      applyUpdate(res.request);
      setHandoff((current) => (current && current.formId === formId ? { ...current, request: res.request, linked: true, linking: false } : current));
    } catch (error) {
      toast.error(errorMessage(error, 'The form was created but could not be linked to the request'));
      setHandoff((current) => (current && current.formId === formId ? { ...current, linking: false } : current));
    }
  };

  const handleCreated = (form: CustomFormDetail) => {
    if (!creating) return;
    createdRef.current = true;
    void linkForm(creating, form.form_id);
  };

  const closeHandoff = useCallback(() => setHandoff(null), []);

  if (requests.loading && !requests.data) return <LoadingBlock label="Loading team requests…" dark={dark} />;
  if (requests.error && !requests.data) return <ErrorState message={requests.error} onRetry={requests.reload} />;

  const emptyTitle = filtered
    ? 'No requests match your filters'
    : view === 'ALL'
    ? 'No team requests yet'
    : `No ${viewLabel(view).toLowerCase()} requests`;
  const emptyHint = filtered
    ? 'Try a different search or type.'
    : view === 'ALL'
    ? 'Requests that colleges submit from the website appear here.'
    : undefined;

  return (
    <div className="space-y-4">
      <div className={`flex items-center gap-1 border-b overflow-x-auto ${dark ? 'border-gray-700' : 'border-gray-200'}`}>
        {TEAM_REQUEST_VIEWS.map((entry) => {
          const active = view === entry;
          const highlight = entry === 'NEW' && counts.NEW > 0 && !active;
          return (
            <button key={entry} type="button" onClick={() => select(entry)} className={festTab(active, dark)}>
              {viewLabel(entry)}
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                  active ? 'bg-violet-500/15 text-violet-500' : highlight ? 'bg-amber-500/15 text-amber-500' : dark ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500'
                }`}
              >
                {counts[entry]}
              </span>
            </button>
          );
        })}
      </div>

      <OrdersToolbar
        dark={dark}
        query={filters.query}
        onQuery={(query) => patchFilters({ query })}
        placeholder="Search college, leader, email, phone…"
        onRefresh={requests.reload}
        refreshing={requests.loading}
        canExport={visible.length > 0}
        onExport={() => exportTeamRequestsCsv(visible, `team-requests-${view.toLowerCase()}.csv`)}
        summary={`${visible.length} of ${inView.length} request${inView.length === 1 ? '' : 's'}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-medium ${festMuted(dark)}`}>Type:</span>
          <button type="button" onClick={() => patchFilters({ type: 'ALL' })} className={festChip(filters.type === 'ALL', dark)}>
            All
          </button>
          {TEAM_REQUEST_TYPES.map((type) => (
            <button key={type} type="button" onClick={() => patchFilters({ type })} className={festChip(filters.type === type, dark)}>
              {FORM_TYPE_LABELS[type]}
            </button>
          ))}
          <label className={`flex items-center gap-2 text-xs font-medium ml-auto ${festMuted(dark)}`}>
            Sort
            <select
              value={filters.sort}
              onChange={(event) => patchFilters({ sort: event.target.value as TeamRequestSort })}
              className={`px-3 py-1.5 rounded-xl border text-xs outline-none cursor-pointer transition-colors focus:border-violet-500 ${
                dark ? 'bg-gray-900 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
              }`}
            >
              {TEAM_REQUEST_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {TEAM_REQUEST_SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </OrdersToolbar>

      {requests.error && (
        <p className="text-xs font-semibold text-rose-500">Could not refresh the list: {requests.error}</p>
      )}

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? <EmptyOrders title={emptyTitle} hint={emptyHint} /> : <TeamRequestsList requests={visible} dark={dark} onOpen={open} />}
      </div>

      <TeamRequestDrawer
        request={openRequest}
        dark={dark}
        canManage={canManage}
        eventsLoading={events.loading}
        onClose={closeDrawer}
        onUpdated={applyUpdate}
        onCreateForm={startCreate}
      />

      {creating && (
        <CreateFormModal
          dark={dark}
          events={eventList}
          eventsLoading={events.loading}
          initialValues={teamRequestDraft(creating, eventList)}
          subtitle={`Prefilled from ${creating.request_id} · ${creating.college_name}`}
          onClose={closeCreate}
          onCreated={handleCreated}
        />
      )}

      {handoff && (
        <FormHandoffDialog
          dark={dark}
          request={handoff.request}
          formId={handoff.formId}
          linked={handoff.linked}
          linking={handoff.linking}
          onRetryLink={() => void linkForm(handoff.request, handoff.formId)}
          onClose={closeHandoff}
        />
      )}
    </div>
  );
}
