'use client';

import React from 'react';
import { FiCheck, FiMoon, FiSun } from 'react-icons/fi';
import { useAuth } from '@/context/AuthContext';
import { useLook } from '@/hooks/useLook';
import { customLook, presetOf, PRESETS, type Look } from '@/lib/look';
import PageHeader from '@/components/ui/PageHeader';
import Section from '@/components/ui/Section';

const varsOf = (look: Look) => ({ '--hue': look.hue, '--hue-2': look.second, '--strength': look.strength }) as React.CSSProperties;
const choice = (active: boolean) => `relative flex flex-col rounded-2xl border p-3 text-left transition-[border-color,box-shadow] ${active ? 'border-accent ring-3 ring-accent/20' : 'border-line hover:border-line-strong hover:shadow-lift'}`;

function Chosen() {
  return <span aria-hidden className="motion-fade flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-white"><FiCheck size={13} /></span>;
}

/** A small drawing of the portal. `look-scope` makes its shades from the hues set on it, not from those of the page. */
function Preview({ look, dark }: { look: Look; dark: boolean }) {
  return (
    <span aria-hidden style={varsOf(look)} className={`look-scope ${dark ? 'dark' : 'look-light'} flex h-28 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-canvas`}>
      <span className="flex w-1/4 flex-col gap-1.5 bg-nav p-2">
        <span className="h-2 w-2/3 rounded-full bg-white/70" />
        <span className="mt-1 h-2.5 rounded bg-white/20" />
        <span className="h-1.5 w-3/4 rounded-full bg-white/15" />
        <span className="h-1.5 w-2/3 rounded-full bg-white/15" />
      </span>
      <span className="flex flex-1 flex-col gap-2 p-2.5">
        <span className="on-navy block h-8 rounded-lg" />
        <span className="flex flex-1 flex-col justify-center gap-1.5 rounded-lg border border-line bg-surface px-2.5">
          <span className="h-1.5 w-4/5 rounded-full bg-[var(--c1)]" />
          <span className="h-1.5 w-1/2 rounded-full bg-[var(--c2)]" />
          <span className="h-1.5 w-1/3 rounded-full bg-[var(--c3)]" />
        </span>
      </span>
    </span>
  );
}

export default function AppearancePage() {
  const { isDarkMode, toggleTheme } = useAuth();
  const [look, setLook] = useLook();
  const preset = presetOf(look);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="Appearance" description="Choose the colours of your admin panel. They change at once and are kept in this browser, only for you." />

      <Section title="Colours">
        <div role="group" aria-label="Colour combinations" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRESETS.map((item) => (
            <button key={item.key} type="button" aria-pressed={preset?.key === item.key} onClick={() => setLook({ hue: item.hue, second: item.second, strength: item.strength })} className={choice(preset?.key === item.key)}>
              <Preview look={item} dark={isDarkMode} />
              <span className="mt-3 flex w-full items-center justify-between gap-2 px-1">
                <span><span className="block text-sm font-semibold">{item.name}</span><span className="block text-xs text-ink-3">{item.hint}</span></span>
                {preset?.key === item.key && <Chosen />}
              </span>
            </button>
          ))}
          <div className={choice(!preset)}>
            <Preview look={preset ? customLook(preset.hue) : look} dark={isDarkMode} />
            <div className="mt-3 px-1">
              <span className="flex items-center justify-between gap-2"><label htmlFor="hue" className="text-sm font-semibold">Your own colour</label>{!preset && <Chosen />}</span>
              <input id="hue" type="range" min={0} max={359} value={look.hue} onChange={(event) => setLook(customLook(Number(event.target.value)))} className="hue-slider mt-2.5 w-full" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Background">
        <div role="group" aria-label="Background" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {([[true, 'Dark', FiMoon], [false, 'Light', FiSun]] as const).map(([dark, name, Icon]) => (
            <button key={name} type="button" aria-pressed={isDarkMode === dark} onClick={() => { if (isDarkMode !== dark) toggleTheme(); }} className={choice(isDarkMode === dark)}>
              <Preview look={look} dark={dark} />
              <span className="mt-3 flex w-full items-center gap-2 px-1 text-sm font-semibold"><Icon size={15} aria-hidden /><span className="flex-1">{name}</span>{isDarkMode === dark && <Chosen />}</span>
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}
