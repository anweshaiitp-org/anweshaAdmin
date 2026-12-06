'use client';

import { SessionProvider } from 'next-auth/react';
import { AuthProvider } from '@/context/AuthContext';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

function PermissionDeniedInterceptor({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const response = await originalFetch(...args);

      if (response.status === 403) {
        try {
          const clone = response.clone();
          const data = await clone.json();
          if (
            data?.code === 'PERMISSION_DENIED' ||
            data?.message?.toLowerCase().includes('permission') ||
            data?.message?.toLowerCase().includes('forbidden')
          ) {
            const reqPerm = data?.requiredPermission 
              ? `?permission=${encodeURIComponent(data.requiredPermission)}` 
              : '';
            
            if (!window.location.pathname.startsWith('/unauthorised')) {
              router.push(`/unauthorised${reqPerm}`);
            }
          }
        } catch {
          // not json or body read
        }
      }

      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [router]);

  return <>{children}</>;
}

export default function Providers({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionProvider>
      <AuthProvider>
        <PermissionDeniedInterceptor>
          {children}
        </PermissionDeniedInterceptor>
      </AuthProvider>
    </SessionProvider>
  );
}