"use client";

import { ErrorState } from "@/components/ui/States";

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState message={error.digest ? `Something went wrong on this page (reference ${error.digest}).` : "Something went wrong on this page."} onRetry={reset} />;
}
