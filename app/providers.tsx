'use client';

import { SessionProvider } from 'next-auth/react';
import { AuthProvider } from '@/context/AuthContext';
import { AccessProvider } from '@/context/AccessContext';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <AuthProvider>
        <AccessProvider>{children}</AccessProvider>
      </AuthProvider>
    </SessionProvider>
  );
}
