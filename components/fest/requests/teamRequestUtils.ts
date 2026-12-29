import type { Event } from '@/types/events';
import type { TeamRequest, TeamRequestType } from '@/types/fest';
import type { FormDraft } from '@/components/forms/formDraft';
import { FORM_TYPE_LABELS, TEAM_REQUEST_STATUS_LABELS } from '@/lib/festConstants';
import { downloadCsv } from '@/lib/festFormat';

export type TeamRequestSort = 'NEWEST' | 'OLDEST' | 'UPDATED';

export const TEAM_REQUEST_SORTS: TeamRequestSort[] = ['NEWEST', 'OLDEST', 'UPDATED'];

export const TEAM_REQUEST_SORT_LABELS: Record<TeamRequestSort, string> = {
  NEWEST: 'Newest first',
  OLDEST: 'Oldest first',
  UPDATED: 'Recently updated'
};

export interface TeamRequestFilters {
  query: string;
  type: TeamRequestType | 'ALL';
  sort: TeamRequestSort;
}

const digitsOf = (value?: string) => (value || '').replace(/\D/g, '');

const matchesQuery = (request: TeamRequest, needle: string) => {
  if (!needle) return true;
  const textMatch = [request.request_id, request.college_name, request.city, request.leader_name, request.leader_email, request.leader_phone, request.event_name]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(needle));
  const needleDigits = digitsOf(needle);
  return textMatch || (needleDigits.length >= 4 && digitsOf(request.leader_phone).includes(needleDigits));
};

export const filterTeamRequests = (requests: TeamRequest[], { query, type, sort }: TeamRequestFilters) => {
  const needle = query.trim().toLowerCase();
  const key = sort === 'UPDATED' ? 'updated_at' : 'created_at';
  const direction = sort === 'OLDEST' ? 1 : -1;
  return requests
    .filter((request) => (type === 'ALL' || request.request_type === type) && matchesQuery(request, needle))
    .sort((a, b) => direction * (a[key] || '').localeCompare(b[key] || ''));
};

export const exportTeamRequestsCsv = (requests: TeamRequest[], filename: string) =>
  downloadCsv(
    filename,
    ['Request ID', 'Type', 'Status', 'College', 'City', 'Leader Name', 'Leader Email', 'Leader Phone', 'Expected Members', 'Event ID', 'Event Name', 'Needs Accommodation', 'Message', 'Form ID', 'Admin Note', 'Handled By', 'Created At', 'Updated At'],
    requests.map((request) => [
      request.request_id,
      FORM_TYPE_LABELS[request.request_type] || request.request_type,
      TEAM_REQUEST_STATUS_LABELS[request.status] || request.status,
      request.college_name,
      request.city || '',
      request.leader_name,
      request.leader_email,
      request.leader_phone,
      request.expected_members,
      request.event_id || '',
      request.event_name || '',
      request.needs_accommodation ? 'Yes' : 'No',
      request.message || '',
      request.form_id || '',
      request.admin_note || '',
      request.handled_by || '',
      request.created_at,
      request.updated_at
    ])
  );

export const findRequestEvent = (request: TeamRequest, events: Event[]) =>
  request.event_id ? events.find((event) => event.id === request.event_id && !event.is_parent) : undefined;

export const teamRequestFormTitle = (request: TeamRequest) =>
  request.request_type === 'CONTINGENT'
    ? `${request.college_name} Contingent`
    : `${request.college_name} – ${request.event_name || 'Group'}`;

export const teamRequestDraft = (request: TeamRequest, events: Event[]): Partial<FormDraft> => {
  const base: Partial<FormDraft> = {
    form_type: request.request_type,
    title: teamRequestFormTitle(request),
    target_college: request.college_name,
    max_capacity: String(request.expected_members)
  };
  if (request.request_type === 'CONTINGENT') return { ...base, request_id: request.request_id, leader_name: request.leader_name, leader_email: request.leader_email };
  const event = findRequestEvent(request, events);
  return { ...base, allow_accommodation: request.needs_accommodation, event_id: event?.id || '', total_amount: String(event?.registration_fee ?? 0) };
};

const mailto = (email: string, subject: string, body?: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;

export const leaderContactMailto = (request: TeamRequest) =>
  mailto(request.leader_email, `Your Anwesha '27 ${FORM_TYPE_LABELS[request.request_type].toLowerCase()} registration request (${request.request_id})`);

export const leaderInviteMailto = (request: TeamRequest, formUrl: string) => {
  const kind = request.request_type === 'CONTINGENT' ? 'contingent' : 'group';
  const scope = request.request_type === 'GROUP' && request.event_name ? ` for ${request.event_name}` : '';
  const body = [
    `Hello ${request.leader_name},`,
    '',
    `Thank you for your interest in bringing a ${kind} from ${request.college_name}${scope} to Anwesha '27. Your registration form is ready:`,
    '',
    formUrl,
    '',
    'How to register:',
    ...(request.request_type === 'CONTINGENT'
      ? [
          '1. Open the link above.',
          `2. Fill in your details as the contingent leader, using this email address (${request.leader_email}). Keep your Aadhaar card and college ID ready. You are added as the first member.`,
          '3. Check your inbox for an email with your login details.',
          '4. Log in and set a new password.',
          '5. Add your team members and complete the registration.'
        ]
      : [
          '1. Share the link above with every member of your group.',
          '2. Each member opens it and fills in their own details. Aadhaar card and college ID are needed.',
          '3. Each member gets an email with their login details. There is nothing to pay on the form.'
        ]),
    '',
    'If you have any questions, just reply to this email.',
    '',
    'Regards,',
    'Team Anwesha'
  ].join('\n');
  return mailto(request.leader_email, `Anwesha '27 ${FORM_TYPE_LABELS[request.request_type].toLowerCase()} registration link – ${request.college_name}`, body);
};
