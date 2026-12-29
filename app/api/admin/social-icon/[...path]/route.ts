import { forwardBelow } from '@/lib/backendProxy';

/** Only the admin addresses and the leaderboard. */
const forward = forwardBelow('/social-icon', (segments) => segments[0] === 'admin' || (segments.length === 1 && segments[0] === 'leaderboard'));

export { forward as GET, forward as POST, forward as PUT };
