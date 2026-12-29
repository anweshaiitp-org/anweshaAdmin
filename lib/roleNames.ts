/** The roles that come with the portal, in order of rank. Custom roles are read from the backend. */
export const STAFF_ROLES = [
  { value: 'SUPER_ADMIN', label: 'Super Admin', desc: 'Everything, including roles, deleting users and sending tickets.' },
  { value: 'ADMIN', label: 'Admin', desc: 'Everything except roles, deleting users and changing payment records.' },
  { value: 'MODERATOR', label: 'Moderator', desc: 'Users, ID cards, events, registrations and payments, mostly to view.' },
  { value: 'ACCOMMODATION_ADMIN', label: 'Accommodation Admin', desc: 'Rooms and stay requests.' },
  { value: 'JUNIOR_ADMIN', label: 'Junior Admin', desc: 'Dashboard, user list, registrations and the gate.' },
  { value: 'VOLUNTEER', label: 'Volunteer', desc: 'Scans at the gate in the volunteer app. Cannot sign in to this portal.' },
] as const;

export const roleName = (role?: string): string => {
  if (!role) return 'No role';
  if (role === 'USER') return 'Participant';
  return STAFF_ROLES.find((item) => item.value === role)?.label
    || role.toLowerCase().replace(/_/g, ' ').replace(/(^|\s)\w/g, (letter) => letter.toUpperCase());
};
