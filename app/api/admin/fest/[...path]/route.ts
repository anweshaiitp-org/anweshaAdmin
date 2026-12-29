import { forwardBelow } from '@/lib/backendProxy';

const forward = forwardBelow('/admin/fest');

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
