/** The first letters of a name, for lists of people. The name itself always stands beside it. */
export default function Avatar({ name }: { name?: string | null }) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : parts[0]?.[0] || '?';
  return <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold uppercase text-accent-ink">{letters}</span>;
}
