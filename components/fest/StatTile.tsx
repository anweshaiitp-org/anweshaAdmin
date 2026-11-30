import React from 'react';
import { festCard, festMuted } from './styles';

type TileTone = 'violet' | 'emerald' | 'amber' | 'rose' | 'sky' | 'gray';

const ICON_TONES: Record<TileTone, string> = {
  violet: 'bg-violet-500/10 text-violet-500',
  emerald: 'bg-emerald-500/10 text-emerald-500',
  amber: 'bg-amber-500/10 text-amber-500',
  rose: 'bg-rose-500/10 text-rose-500',
  sky: 'bg-sky-500/10 text-sky-500',
  gray: 'bg-gray-500/10 text-gray-400'
};

interface StatTileProps {
  dark: boolean;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ElementType;
  tone?: TileTone;
  onClick?: () => void;
}

export default function StatTile({ dark, label, value, hint, icon: Icon, tone = 'violet', onClick }: StatTileProps) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-semibold uppercase tracking-wider truncate ${festMuted(dark)}`}>{label}</span>
        {Icon && (
          <div className={`p-2 rounded-xl shrink-0 ${ICON_TONES[tone]}`}>
            <Icon size={16} />
          </div>
        )}
      </div>
      <p className="text-2xl font-extrabold mt-2 tabular-nums">{value}</p>
      {hint && <p className={`text-xs mt-1 ${festMuted(dark)}`}>{hint}</p>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`text-left p-4 transition-colors cursor-pointer hover:border-violet-500/50 ${festCard(dark)}`}
      >
        {body}
      </button>
    );
  }

  return <div className={`p-4 ${festCard(dark)}`}>{body}</div>;
}
