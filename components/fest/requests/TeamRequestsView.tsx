'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import type { Event } from '@/types/events';
import type { TeamRequest, TeamRequestStatus } from '@/types/fest';
import type { CustomFormDetail } from '@/types/forms';
import { usePaged, useRows } from '@/hooks/usePaged';
import Pager from '@/components/ui/Pager';
import RowsSelect from '@/components/ui/RowsSelect';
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
import Tabs from '@/components/ui/Tabs';
import { control } from '@/components/ui/styles';
import { useUrlState } from '@/hooks/useUrlState';
import { festCard } from '../styles';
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
  type TeamRequestFilters
} from './teamRequestUtils';

export type TeamRequestView = TeamRequestStatus | 'ALL';

export const TEAM_REQUEST_VIEWS: TeamRequestView[] = [...TEAM_REQUEST_STATUSES, 'ALL'];

interface TeamRequestsViewProps {
  dark: boolean;
  canManage: boolean;
}

interface Handoff {
  request: TeamRequest;
  formId: string;
  linked: boolean;
  linking: boolean;
}

const loadRequests = async () => (await fetchTeamRequests()).requests || [];

const viewLabel = (view: TeamRequestView) => (view === 'ALL' ? 'All' : TEAM_REQUEST_STATUS_LABELS[view]);

export default function TeamRequestsView({ dark, canManage }: TeamRequestsViewProps) {
  const requests = useFestResource<TeamRequest[]>(loadRequests, true, 'Failed to load team requests');
  const events = useFestResource<Event[]>(fetchAllEvents, canManage, 'Failed to load events');
  const { setData } = requests;

  const [savedView, setView] = useUrlState('status', 'new');
  const view = TEAM_REQUEST_VIEWS.find((item) => item === savedView.toUpperCase()) || 'NEW';
  const [query, setQuery] = useUrlState('q', '');
  const [type, setType] = useUrlState('type', 'ALL');
  const [sort, setSort] = useUrlState('sort', 'NEWEST');
  const [openId, setOpenId] = useUrlState('request', '');
  const filters = useMemo(() => ({ query, type, sort }) as TeamRequestFilters, [query, type, sort]);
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
  const [size, setSize] = useRows();
  const paged = usePaged(visible, size, { key: `${view}|${query}|${type}|${sort}` });
  const openRequest = useMemo(() => list.find((request) => request.request_id === openId) || null, [list, openId]);
  const filtered = filters.query.trim() !== '' || filters.type !== 'ALL';

  const applyUpdate = useCallback(
    (updated: TeamRequest) => setData((current) => (current || []).map((request) => (request.request_id === updated.request_id ? updated : request))),
    [setData]
  );

  const open = useCallback((request: TeamRequest) => setOpenId(request.request_id), [setOpenId]);
  const closeDrawer = useCallback(() => setOpenId(''), [setOpenId]);

  const startCreate = useCallback(
    (request: TeamRequest) => {
      if (request.request_type === 'GROUP' && !findRequestEvent(request, eventList)) {
        toast.error('Could not find the requested event. Pick the event in the form.');
      }
      createdRef.current = false;
      setOpenId('');
      setCreating(request);
    },
    [eventList, setOpenId]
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

  if (requests.loading && !requests.data) return <LoadingBlock label="Loading team requests" dark={dark} />;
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
      <Tabs label="Status" value={view} onChange={(next) => setView(next.toLowerCase())} items={TEAM_REQUEST_VIEWS.map((entry) => ({ value: entry, label: viewLabel(entry), count: counts[entry], alert: entry === 'NEW' }))} />

      <OrdersToolbar
        query={query}
        onQuery={setQuery}
        placeholder="College, leader, email or phone"
        onRefresh={requests.reload}
        refreshing={requests.loading}
        canExport={visible.length > 0}
        onExport={() => exportTeamRequestsCsv(visible, `team-requests-${view.toLowerCase()}.csv`)}
        summary={`${visible.length} of ${inView.length} request${inView.length === 1 ? '' : 's'}`}
      >
        <select aria-label="Type" value={type} onChange={(event) => setType(event.target.value)} className={control}>
          <option value="ALL">All types</option>
          {TEAM_REQUEST_TYPES.map((item) => <option key={item} value={item}>{FORM_TYPE_LABELS[item]}</option>)}
        </select>
        <select aria-label="Order" value={sort} onChange={(event) => setSort(event.target.value)} className={control}>
          {TEAM_REQUEST_SORTS.map((item) => <option key={item} value={item}>{TEAM_REQUEST_SORT_LABELS[item]}</option>)}
        </select>
        <RowsSelect value={size} onChange={setSize} />
      </OrdersToolbar>

      {requests.error && (
        <p className="text-xs font-semibold text-rose-500">Could not refresh the list: {requests.error}</p>
      )}

      <div className={`overflow-hidden ${festCard(dark)}`}>
        {visible.length === 0 ? <EmptyOrders title={emptyTitle} hint={emptyHint} /> : <TeamRequestsList requests={paged.shown} dark={dark} onOpen={open} />}
      </div>

      <Pager {...paged.pager} />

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
          subtitle={`Prefilled from ${creating.request_id}, ${creating.college_name}`}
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
