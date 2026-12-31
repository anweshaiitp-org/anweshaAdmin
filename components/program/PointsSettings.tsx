'use client';

import React, { useState } from 'react';
import { useUnsaved } from '@/hooks/useUnsaved';
import { toast } from 'sonner';
import { FiPlus, FiRotateCcw, FiSave, FiTrash2 } from 'react-icons/fi';
import { festGhostButton, festInput, festLabel, festPrimaryButton } from '@/components/fest/styles';
import { savePointsConfig } from '@/lib/socialIconService';
import type { SIPointsConfig, SIRewardTierName } from '@/types/socialIcon';
import { dayTime } from '@/lib/format';
import { words } from '@/components/ui/Badge';
import IconButton from '@/components/ui/IconButton';
import Section from '@/components/ui/Section';
import { ErrorState, TableSkeleton } from '@/components/ui/States';
import { SPONSOR_STEPS } from './points';
import Select from '@/components/ui/Select';

const TIERS: SIRewardTierName[] = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];

// Form state keeps raw strings so people can clear a box while typing; it is parsed on save.
type Draft = Record<string, string>;

const flatten = (c: SIPointsConfig): Draft => ({
  referral_signup: String(c.referral_signup),
  event_registration: String(c.event_registration),
  paid_registration: String(c.paid_registration),
  ...Object.fromEntries(Object.entries(c.social).map(([k, v]) => [`social.${k}`, String(v)])),
  ...Object.fromEntries(Object.entries(c.offline).map(([k, v]) => [`offline.${k}`, String(v)])),
  ...Object.fromEntries(Object.entries(c.sponsor).map(([k, v]) => [`sponsor.${k}`, String(v)]))
});

interface ListRow {
  a: string;
  b: string;
  c: string;
}

const toMilestones = (c: SIPointsConfig): ListRow[] => c.milestones.map((m) => ({ a: String(m.threshold), b: m.name, c: String(m.points) }));
const toTiers = (c: SIPointsConfig): ListRow[] => c.reward_tiers.map((t) => ({ a: t.tier, b: String(t.threshold), c: t.perks.join('\n') }));

const isNum = (v: string) => v.trim() !== '' && Number.isFinite(Number(v)) && Number(v) >= 0;

interface Props {
  config: SIPointsConfig | null;
  loading: boolean;
  error: string;
  canEdit: boolean;
  onSaved: () => void;
}

export default function PointsConfigTab(props: Props) {
  const { config, loading, error, onSaved } = props;
  if (loading && !config) return <TableSkeleton />;
  if (!config) return <ErrorState message={error || 'The points could not be loaded.'} onRetry={onSaved} />;
  // Re-mount the editor whenever the saved config changes so the form starts from the stored values.
  return <Editor key={config.updated_at || 'defaults'} {...props} config={config} />;
}

function Editor({ config, canEdit, onSaved }: Props & { config: SIPointsConfig }) {
  const [draft, setDraft] = useState<Draft>(() => flatten(config));
  const [milestones, setMilestones] = useState<ListRow[]>(() => toMilestones(config));
  const [tiers, setTiers] = useState<ListRow[]>(() => toTiers(config));
  const [saving, setSaving] = useState(false);

  const [start] = useState(() => JSON.stringify([draft, milestones, tiers]));
  useUnsaved(canEdit && !saving && JSON.stringify([draft, milestones, tiers]) !== start);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) => setDraft((d) => ({ ...d, [key]: e.target.value }));

  const field = (key: string, label: string, hint?: string, step = '1') => (
    <div key={key}>
      <label htmlFor={`si-${key}`} className={`${festLabel} needed`}>{label}</label>
      <input aria-required
        id={`si-${key}`}
        type="number"
        min={0}
        step={step}
        inputMode="decimal"
        value={draft[key] ?? ''}
        onChange={set(key)}
        className={festInput(undefined, { invalid: !isNum(draft[key] ?? '') })}
      />
      {hint && <p className={'mt-1 text-xs text-ink-3'}>{hint}</p>}
    </div>
  );

  const reset = () => {
    setDraft(flatten(config));
    setMilestones(toMilestones(config));
    setTiers(toTiers(config));
  };

  const save = async () => {
    const bad = Object.entries(draft).find(([, v]) => !isNum(v));
    if (bad) {
      toast.error('Every point value must be a number of 0 or more');
      return;
    }
    const n = (k: string) => Number(draft[k]);
    const payload: SIPointsConfig = {
      referral_signup: n('referral_signup'),
      event_registration: n('event_registration'),
      paid_registration: n('paid_registration'),
      social: {
        view_points: n('social.view_points'),
        view_cap: n('social.view_cap'),
        like: n('social.like'),
        comment: n('social.comment'),
        share: n('social.share'),
        save: n('social.save'),
        min_points: n('social.min_points')
      },
      offline: { default_points: n('offline.default_points'), max_points: n('offline.max_points') },
      sponsor: Object.fromEntries(SPONSOR_STEPS.map((s) => [s, n(`sponsor.${s}`)])) as SIPointsConfig['sponsor'],
      milestones: milestones.map((m) => ({ threshold: Number(m.a), name: m.b.trim(), points: Number(m.c) })),
      reward_tiers: tiers.map((t) => ({
        tier: t.a as SIRewardTierName,
        threshold: Number(t.b),
        perks: t.c.split('\n').map((p) => p.trim()).filter(Boolean)
      }))
    };
    setSaving(true);
    try {
      const res = await savePointsConfig(payload);
      toast.success(res.message || 'Points saved');
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const section = (title: string, description: string, children: React.ReactNode) => (
    <Section title={title}>
      <p className="mb-4 text-sm text-ink-2">{description}</p>
      {children}
    </Section>
  );

  return (
    <fieldset disabled={!canEdit || saving} className="min-w-0 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-2">Changes count for points given from now on.{config.updated_at ? ` Last saved ${dayTime(config.updated_at)}.` : ''}</p>
        {canEdit && (
          <div className="flex shrink-0 gap-2">
            <IconButton icon={FiRotateCcw} label="Undo changes" onClick={reset} />
            <button type="button" onClick={() => void save()} className={festPrimaryButton}><FiSave size={14} /> {saving ? 'Saving' : 'Save'}</button>
          </div>
        )}
      </div>

      {section(
        'Referrals',
        'Awarded automatically when someone uses a Social Icon’s referral code.',
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {field('referral_signup', 'Sign-up')}
          {field('event_registration', 'Event registration')}
          {field('paid_registration', 'Paid registration')}
        </div>
      )}

      {section(
        'Social media posts',
        'Each number is multiplied by its points and added up. Views count up to the limit, and a post never gets less than the minimum.',
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
          {field('social.view_points', 'Per view', undefined, '0.01')}
          {field('social.view_cap', 'View cap')}
          {field('social.like', 'Per like', undefined, '0.5')}
          {field('social.comment', 'Per comment', undefined, '0.5')}
          {field('social.share', 'Per share', undefined, '0.5')}
          {field('social.save', 'Per save', undefined, '0.5')}
          {field('social.min_points', 'Minimum')}
        </div>
      )}

      {section(
        'Offline publicity',
        'Reviewers can award any amount up to the max; the default is pre-filled.',
        <div className="grid grid-cols-2 gap-4 max-w-md">
          {field('offline.default_points', 'Default')}
          {field('offline.max_points', 'Max')}
        </div>
      )}

      {section(
        'Sponsor leads',
        'Total points a lead is worth at each stage. Moving forward awards the difference; totals must not go down.',
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">{SPONSOR_STEPS.map((s) => field(`sponsor.${s}`, words(s)))}</div>
      )}

      {section(
        'College milestones',
        'Bonus when this many people from one college sign up with a Social Icon’s code. Each name is awarded once.',
        <ListEditor
          rows={milestones}
          onChange={setMilestones}
          columns={['Sign-ups from one college', 'Name', 'Bonus points']}
          blank={{ a: '', b: '', c: '' }}
        />
      )}

      {section(
        'Reward tiers',
        'Unlocked at a total-points threshold. One perk per line.',
        <ListEditor rows={tiers} onChange={setTiers} columns={['Tier', 'Points needed', 'Perks']} blank={{ a: 'BRONZE', b: '', c: '' }} tierColumn />
      )}
    </fieldset>
  );
}

function ListEditor({
  rows,
  onChange,
  columns,
  blank,
  tierColumn
}: {
  rows: ListRow[];
  onChange: (rows: ListRow[]) => void;
  columns: [string, string, string];
  blank: ListRow;
  tierColumn?: boolean;
}) {
  const update = (i: number, key: keyof ListRow, value: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_2fr_auto] gap-3 items-start">
          {tierColumn ? (
            <Select aria-label={columns[0]} value={r.a} onChange={(e) => update(i, 'a', e.target.value)} className="w-full">
              {TIERS.map((t) => (
                <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>
              ))}
            </Select>
          ) : (
            <input aria-label={columns[0]} type="number" min={1} value={r.a} onChange={(e) => update(i, 'a', e.target.value)} placeholder={columns[0]} className={festInput()} />
          )}
          <input
            aria-label={columns[1]}
            type={tierColumn ? 'number' : 'text'}
            min={tierColumn ? 1 : undefined}
            value={r.b}
            onChange={(e) => update(i, 'b', e.target.value)}
            placeholder={columns[1]}
            className={festInput()}
          />
          {tierColumn ? (
            <textarea aria-label={columns[2]} rows={2} value={r.c} onChange={(e) => update(i, 'c', e.target.value)} placeholder="One perk per line" className={festInput()} />
          ) : (
            <input aria-label={columns[2]} type="number" min={0} value={r.c} onChange={(e) => update(i, 'c', e.target.value)} placeholder={columns[2]} className={festInput()} />
          )}
          <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label="Remove row" className={`${festGhostButton()} !text-rose-500`}>
            <FiTrash2 size={14} />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, blank])} className={festGhostButton()}>
        <FiPlus size={14} /> Add row
      </button>
      <p className="flex flex-wrap gap-x-3 text-xs text-ink-3">
        Columns: {columns.map((column, i) => <span key={column} className={tierColumn && i === 2 ? '' : 'needed'}>{column}</span>)}
      </p>
    </div>
  );
}
