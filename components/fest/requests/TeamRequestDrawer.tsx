'use client';

import React, { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheckCircle, FiFilePlus, FiMail, FiPhone, FiRefreshCw, FiRotateCcw, FiXCircle } from 'react-icons/fi';
import type { TeamRequest, TeamRequestStatus } from '@/types/fest';
import { FORM_TYPE_LABELS } from '@/lib/festConstants';
import { updateTeamRequest } from '@/lib/festService';
import { errorMessage, formatIST } from '@/lib/festFormat';
import ConfirmDialog from '../ConfirmDialog';
import FestDrawer, { DrawerField, DrawerSection } from '../FestDrawer';
import { FormTypePill, StatusPill, TeamRequestStatusPill } from '../StatusPill';
import { festGhostButton, festInner, festMuted, festPrimaryButton } from '../styles';
import AdminNoteEditor from './AdminNoteEditor';
import FormHandoffPanel from './FormHandoffPanel';
import { leaderContactMailto } from './teamRequestUtils';

interface TeamRequestDrawerProps {
  request: TeamRequest | null;
  dark: boolean;
  canManage: boolean;
  eventsLoading: boolean;
  onClose: () => void;
  onUpdated: (request: TeamRequest) => void;
  onCreateForm: (request: TeamRequest) => void;
}

type PanelProps = Omit<TeamRequestDrawerProps, 'request'> & { request: TeamRequest };

const linkClass = 'text-accent-ink hover:underline break-all';

const dangerButton =
  'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/40 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

function RequestActions({ request, dark, eventsLoading, onUpdated, onCreateForm }: Omit<PanelProps, 'canManage' | 'onClose'>) {
  const [busy, setBusy] = useState<TeamRequestStatus | null>(null);
  const [confirmReject, setConfirmReject] = useState(false);
  const closeReject = useCallback(() => setConfirmReject(false), []);

  const changeStatus = async (status: TeamRequestStatus, success: string) => {
    setBusy(status);
    try {
      const res = await updateTeamRequest(request.request_id, { status });
      onUpdated(res.request);
      toast.success(success);
      setConfirmReject(false);
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to update the request'));
    } finally {
      setBusy(null);
    }
  };

  const rejected = request.status === 'REJECTED';
  const canCreate = !request.form_id && !rejected;
  const createBlocked = request.request_type === 'GROUP' && eventsLoading;
  const reopenStatus: TeamRequestStatus = request.form_id ? 'FORM_CREATED' : 'NEW';
  const spinner = (status: TeamRequestStatus) => busy === status && <FiRefreshCw size={14} className="animate-spin" />;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {canCreate && (
          <button type="button" onClick={() => onCreateForm(request)} disabled={createBlocked || Boolean(busy)} className={festPrimaryButton}>
            {createBlocked ? <FiRefreshCw size={15} className="animate-spin" /> : <FiFilePlus size={15} />}
            {createBlocked ? 'Loading events' : 'Create registration form'}
          </button>
        )}
        {request.status === 'NEW' && (
          <button type="button" onClick={() => void changeStatus('CONTACTED', 'Marked as contacted')} disabled={Boolean(busy)} className={festGhostButton(dark)}>
            {spinner('CONTACTED') || <FiCheckCircle size={14} className="text-sky-500" />} Mark contacted
          </button>
        )}
        {rejected ? (
          <button type="button" onClick={() => void changeStatus(reopenStatus, 'Request reopened')} disabled={Boolean(busy)} className={festGhostButton(dark)}>
            {spinner(reopenStatus) || <FiRotateCcw size={14} />} Reopen
          </button>
        ) : (
          <button type="button" onClick={() => setConfirmReject(true)} disabled={Boolean(busy)} className={dangerButton}>
            <FiXCircle size={14} /> Reject
          </button>
        )}
      </div>
      <ConfirmDialog
        open={confirmReject}
        dark={dark}
        tone="danger"
        title="Reject this request?"
        message={`${request.college_name}'s request moves to Rejected. No email is sent, so let ${request.leader_name} know yourself if needed. You can reopen it later.`}
        confirmLabel="Reject request"
        busy={busy === 'REJECTED'}
        onConfirm={() => void changeStatus('REJECTED', 'Request rejected')}
        onCancel={closeReject}
      />
    </>
  );
}

function DrawerBody({ request, dark, canManage, eventsLoading, onUpdated, onCreateForm }: Omit<PanelProps, 'onClose'>) {
  const contactMailto = leaderContactMailto(request);
  const tel = `tel:${request.leader_phone}`;
  const who = request.request_type === 'CONTINGENT' ? 'leader' : 'contact person';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <FormTypePill type={request.request_type} />
        <TeamRequestStatusPill status={request.status} />
        {request.needs_accommodation && <StatusPill tone="violet" label="Needs accommodation" />}
      </div>

      {canManage && <RequestActions request={request} dark={dark} eventsLoading={eventsLoading} onUpdated={onUpdated} onCreateForm={onCreateForm} />}

      {request.form_id && (
        <DrawerSection title="Registration form">
          <div className={`p-4 ${festInner(dark)}`}>
            <FormHandoffPanel request={request} formId={request.form_id} dark={dark} />
          </div>
        </DrawerSection>
      )}

      <DrawerSection title={request.request_type === 'CONTINGENT' ? 'Leader' : 'Contact person'}>
        <div className={`p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 ${festInner(dark)}`}>
          <DrawerField dark={dark} label="Name" value={request.leader_name} />
          <DrawerField dark={dark} label="Email" value={<a href={contactMailto} className={linkClass}>{request.leader_email}</a>} />
          <DrawerField dark={dark} label="Phone" value={<a href={tel} className={linkClass}>{request.leader_phone}</a>} />
          <DrawerField dark={dark} label="College" value={request.college_name} />
          <DrawerField dark={dark} label="City" value={request.city} />
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={contactMailto} className={festGhostButton(dark)}>
            <FiMail size={14} /> Email {who}
          </a>
          <a href={tel} className={festGhostButton(dark)}>
            <FiPhone size={14} /> Call {who}
          </a>
        </div>
      </DrawerSection>

      <DrawerSection title="Request">
        <div className={`p-4 grid grid-cols-2 gap-3 ${festInner(dark)}`}>
          <DrawerField dark={dark} label="Type" value={FORM_TYPE_LABELS[request.request_type]} />
          <DrawerField dark={dark} label="Expected members" value={<span className="tabular-nums">{request.expected_members}</span>} />
          <DrawerField dark={dark} label="Accommodation" value={request.needs_accommodation ? 'Needed' : 'Not needed'} />
          <DrawerField dark={dark} label="Submitted" value={formatIST(request.created_at)} />
          {request.request_type === 'GROUP' && (
            <div className="col-span-2">
              <DrawerField
                dark={dark}
                label="Event"
                value={
                  <>
                    {request.event_name || 'Unknown event'}
                    {request.event_id && <span className={`block font-mono text-xs ${festMuted(dark)}`}>{request.event_id}</span>}
                  </>
                }
              />
            </div>
          )}
        </div>
      </DrawerSection>

      <DrawerSection title="Message">
        {request.message ? (
          <p className={`p-4 text-sm whitespace-pre-wrap break-words ${festInner(dark)}`}>{request.message}</p>
        ) : (
          <p className={`text-sm ${festMuted(dark)}`}>No message.</p>
        )}
      </DrawerSection>

      <DrawerSection title="Admin note">
        <AdminNoteEditor request={request} dark={dark} canManage={canManage} onUpdated={onUpdated} />
      </DrawerSection>

      <p className={`text-xs ${festMuted(dark)}`}>
        Submitted {formatIST(request.created_at)}, updated {formatIST(request.updated_at)}
        {request.handled_by && (
          <>
            {' '}Last handled by <span className="font-mono">{request.handled_by}</span>
          </>
        )}
      </p>
    </div>
  );
}

function DrawerPanel({ onClose, ...props }: PanelProps) {
  return (
    <FestDrawer dark={props.dark} title={props.request.college_name} subtitle={props.request.request_id} ariaLabel="Team request details" onClose={onClose}>
      <DrawerBody {...props} />
    </FestDrawer>
  );
}

export default function TeamRequestDrawer(props: TeamRequestDrawerProps) {
  if (!props.request) return null;
  return <DrawerPanel key={props.request.request_id} {...props} request={props.request} />;
}
