/**
 * Who may open what. The backend decides; this only keeps people from seeing pages and buttons that would be refused.
 * Names match ALL_ADMIN_PERMISSIONS in the backend. `ca:*` means any permission that starts with `ca:`.
 */
export type Permission = string;

export const SUPER_ADMIN = 'SUPER_ADMIN';

const ACCOMMODATION = ['accommodation:*'];
const ADMIN_PERMISSIONS = [
  'users:read', 'users:details', 'users:write', 'users:search', 'users:invite', 'id_card:*', 'documents:read', 'gate:*',
  'tickets:read', 'tickets:generate', 'tickets:restore', 'broadcast:*', 'logs:read', 'dashboard:*', 'events:*',
  'registrations:read', 'registrations:export', 'payments:read', 'payments:analytics', 'payments:verify',
  ...ACCOMMODATION, 'forms:read', 'forms:manage', 'fest:*', 'ca:*', 'si:*',
];

/** Used only until the backend that can answer "what may I do?" is deployed. */
const ROLE_FALLBACK: Record<string, Permission[]> = {
  ADMIN: ADMIN_PERMISSIONS,
  MODERATOR: [
    'users:read', 'users:details', 'users:search', 'id_card:*', 'documents:read', 'gate:scan', 'gate:validate', 'gate:entry_exit',
    'gate:exit_user', 'tickets:read', 'dashboard:*', 'events:create', 'events:update', 'events:analytics', 'events:poster:*',
    'registrations:read', 'registrations:export', 'payments:read',
  ],
  ACCOMMODATION_ADMIN: [...ACCOMMODATION, 'users:search', 'forms:read', 'fest:read'],
  JUNIOR_ADMIN: ['dashboard:*', 'users:search'],
  VOLUNTEER: ['gate:scan', 'gate:exit_user', 'users:read'],
};

export const fallbackPermissions = (role?: string): Permission[] =>
  role === SUPER_ADMIN ? ['*'] : ROLE_FALLBACK[role || ''] || [];

const matches = (held: Permission, wanted: Permission): boolean => {
  if (held === '*' || held === wanted) return true;
  if (held.endsWith(':*')) return wanted.startsWith(held.slice(0, -1));
  return wanted.endsWith(':*') && held.startsWith(wanted.slice(0, -1));
};

/** True when any one of the wanted permissions is held. Nothing wanted means open to every staff member. */
export const holds = (held: Permission[], wanted?: Permission | Permission[]): boolean => {
  const list = wanted === undefined ? [] : Array.isArray(wanted) ? wanted : [wanted];
  return list.length === 0 || list.some((item) => held.some((permission) => matches(permission, item)));
};

/** Only Super Admins hold this one. */
export const SUPER_ADMIN_ONLY = 'super-admin:only';

/** First match wins, so the most specific paths come first. */
const PAGE_RULES: [RegExp, Permission[]][] = [
  [/^\/admin\/users\/invite$/, ['users:invite']],
  [/^\/admin\/users\/dashboard$/, ['dashboard:*']],
  [/^\/admin\/users\/[^/]+\/upload-document$/, ['documents:read']],
  [/^\/admin\/users\/[^/]+$/, ['users:details']],
  [/^\/admin\/users$/, ['users:read']],
  [/^\/admin\/events\/add$/, ['events:create']],
  [/^\/admin\/events\/[^/]+\/edit$/, ['events:update']],
  [/^\/admin\/events/, ['events:*', 'registrations:read']],
  [/^\/admin\/registration\/export$/, ['registrations:export']],
  [/^\/admin\/registration/, ['registrations:read']],
  [/^\/admin\/payment\/verification$/, ['payments:verify']],
  [/^\/admin\/payment\/list$/, ['payments:read']],
  [/^\/admin\/payment$/, ['payments:analytics']],
  [/^\/admin\/forms/, ['forms:*']],
  [/^\/admin\/fest\/(workshops|payment-links)/, ['fest:manage']],
  [/^\/admin\/fest/, ['fest:*']],
  [/^\/admin\/contact$/, ['fest:read']],
  [/^\/admin\/accommodation/, ['accommodation:*']],
  [/^\/admin\/manual-entry/, ['gate:manual_entry']],
  [/^\/admin\/scanner/, ['gate:scan']],
  [/^\/admin\/gate/, ['users:read']],
  [/^\/admin\/broadcast\/?$/, ['broadcast:send']],
  [/^\/admin\/broadcast/, ['broadcast:*']],
  [/^\/admin\/tickets/, ['tickets:broadcast']],
  [/^\/admin\/ca/, ['ca:*']],
  [/^\/admin\/social-icon/, ['si:*']],
  [/^\/admin\/logs/, ['logs:read']],
  [/^\/admin\/roles/, [SUPER_ADMIN_ONLY]],
];

export const pagePermissions = (path: string): Permission[] =>
  PAGE_RULES.find(([pattern]) => pattern.test(path.replace(/\/+$/, '') || '/'))?.[1] || [];

const WORDS: Record<string, string> = {
  'users:read': 'View users', 'users:details': 'Open full profiles', 'users:write': 'Edit users', 'users:delete': 'Delete users',
  'users:search': 'Search users', 'users:invite': 'Invite staff', 'id_card:verify': 'Verify ID cards', 'id_card:request': 'Request ID cards',
  'documents:read': 'View and upload documents', 'gate:scan': 'Scan tickets at the gate', 'gate:validate': 'Check tickets',
  'gate:entry_exit': 'Mark entry and exit', 'gate:manual_entry': 'Manual entry and typed IDs', 'gate:exit_user': 'Mark one person out of an event',
  'gate:exit_all': 'Mark everyone out of an event', 'tickets:read': 'View tickets', 'tickets:generate': 'Create tickets',
  'tickets:restore': 'Cancel and restore tickets', 'tickets:broadcast': 'Send tickets by email', 'broadcast:read': 'View broadcasts',
  'broadcast:send': 'Send broadcasts', 'broadcast:update': 'Edit broadcasts', 'logs:read': 'View system logs', 'dashboard:read': 'View the dashboard',
  'dashboard:stats': 'View user statistics', 'events:create': 'Create events', 'events:update': 'Edit events', 'events:delete': 'Delete events',
  'events:analytics': 'View event statistics', 'events:poster:upload': 'Upload posters', 'events:poster:update': 'Change posters',
  'registrations:read': 'View registrations', 'registrations:write': 'Edit registrations', 'registrations:delete': 'Delete registrations',
  'registrations:export': 'Export registrations', 'payments:read': 'View payments', 'payments:write': 'Edit payments',
  'payments:delete': 'Delete payments', 'payments:analytics': 'View payment statistics', 'payments:verify': 'Verify outside payments',
  'accommodation:queue:read': 'View the waiting list', 'accommodation:requests:read': 'View stay requests', 'accommodation:rooms:read': 'View rooms',
  'accommodation:rooms:write': 'Add and edit rooms', 'accommodation:config:read': 'View stay settings', 'accommodation:config:write': 'Change stay settings',
  'accommodation:stats:read': 'View stay statistics', 'accommodation:allot': 'Give rooms (any way)', 'accommodation:allot:manual': 'Give rooms by hand',
  'accommodation:allot:auto': 'Give rooms automatically', 'accommodation:reject': 'Reject stay requests', 'forms:read': 'View forms',
  'forms:manage': 'Create and edit forms', 'forms:entries:edit': 'Edit form entries', 'forms:entries:delete': 'Delete form entries',
  'fest:read': 'View passes, orders, requests and contact messages', 'fest:manage': 'Manage fest settings, orders, workshops and contact messages',
  'ca:applications:read': 'View applications', 'ca:applications:approve': 'Approve applications', 'ca:applications:reject': 'Reject applications',
  'ca:social:review': 'Review social posts', 'ca:offline:review': 'Review offline work', 'ca:sponsor:review': 'Review sponsor leads',
  'si:applications:read': 'View applications', 'si:applications:approve': 'Approve applications', 'si:applications:reject': 'Reject applications',
  'si:social:review': 'Review social posts', 'si:offline:review': 'Review offline work', 'si:sponsor:review': 'Review sponsor leads',
  'si:config:write': 'Change points settings', 'roles:manage': 'Manage roles', [SUPER_ADMIN_ONLY]: 'Super Admin only', '*': 'Everything',
};

const GROUPS: [string, string][] = [
  ['users:', 'Users'], ['id_card:', 'ID cards and documents'], ['documents:', 'ID cards and documents'], ['events:', 'Events'],
  ['registrations:', 'Registrations'], ['forms:', 'Forms'], ['fest:', 'Fest'], ['payments:', 'Payments'], ['accommodation:', 'Accommodation'],
  ['gate:', 'Gate'], ['tickets:', 'Tickets'], ['broadcast:', 'Broadcast'], ['ca:', 'Campus Ambassador'], ['si:', 'Social Icon'],
  ['dashboard:', 'Dashboard and logs'], ['logs:', 'Dashboard and logs'],
];

/** "payments:read" -> "View payments". Unknown names still read as words. */
export const permissionLabel = (permission: Permission): string => {
  if (WORDS[permission]) return WORDS[permission];
  if (permission.endsWith(':*')) return `any permission of ${GROUPS.find(([prefix]) => permission.startsWith(prefix))?.[1] || permission}`;
  return permission.split(':').join(' ').replace(/_/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase());
};

/** The catalogue in the order it is shown on the Roles pages. Every permission lands in a group, known or not. */
export const groupPermissions = (permissions: Permission[]): Record<string, Permission[]> => {
  const groups: Record<string, Permission[]> = {};
  for (const [, name] of GROUPS) groups[name] = [];
  groups.Other = [];
  for (const permission of permissions) {
    if (permission === '*') continue;
    const name = GROUPS.find(([prefix]) => permission.startsWith(prefix))?.[1] || 'Other';
    groups[name].push(permission);
  }
  return Object.fromEntries(Object.entries(groups).filter(([, list]) => list.length > 0));
};
