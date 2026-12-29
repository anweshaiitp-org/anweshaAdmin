import { forwardBelow } from '@/lib/backendProxy';

const forward = forwardBelow('/payment/admin/external');

export { forward as GET, forward as POST };
