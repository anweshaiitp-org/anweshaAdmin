import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-medium text-ink-3">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">There is no page at this address</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-2">It may have moved, or the link may be incomplete.</p>
      <Link href="/admin" className="mt-6 inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:brightness-110">Go to the dashboard</Link>
    </main>
  );
}
