'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Command } from 'cmdk';
import { Popover } from 'radix-ui';
import { FiCheck, FiChevronDown, FiSearch } from 'react-icons/fi';
import { statusTone, type Tone } from './Badge';
import { control, popup, popupItem } from './styles';
import { changeNative } from './native';

interface Option { value: string; text: string; desc?: string; group?: string; disabled?: boolean }

const DOTS: Partial<Record<Tone, string>> = { good: 'bg-emerald-500', wait: 'bg-amber-500', bad: 'bg-rose-500' };
/** Longer lists get a search. */
const LONG = 8;

const textOf = (node: React.ReactNode): string =>
  Array.isArray(node) ? node.map(textOf).join('') : typeof node === 'string' || typeof node === 'number' ? String(node) : '';

type OptionProps = { value?: string | number; children?: React.ReactNode; disabled?: boolean; label?: string; 'data-desc'?: string };

const readOptions = (children: React.ReactNode, group?: string): Option[] =>
  React.Children.toArray(children).flatMap((child): Option[] => {
    if (!React.isValidElement<OptionProps>(child)) return [];
    const { props } = child;
    if (child.type === 'option') {
      const text = textOf(props.children).trim();
      return [{ value: String(props.value ?? text), text, desc: props['data-desc'], group, disabled: props.disabled }];
    }
    return readOptions(props.children, child.type === 'optgroup' ? props.label : group);
  });

export interface SelectProps extends Omit<React.ComponentProps<'select'>, 'className' | 'ref' | 'multiple' | 'size'> {
  /** Only for the place in the layout: width, columns. The looks are the same everywhere. */
  className?: string;
  invalid?: boolean;
  /** The values are states like PAID: each gets the dot of its colour. */
  dots?: boolean;
}

/**
 * The dropdown of the portal. It is used like a normal `<select>` with `<option>`s, also `<optgroup>`; `data-desc` on an option adds a
 * second line. A real select stays behind it: it gives the width, and its change event, so forms notice every change.
 */
export default function Select({ className = '', invalid, dots, children, value, onChange, disabled, id, name, ...rest }: SelectProps) {
  const options = useMemo(() => readOptions(children), [children]);
  const native = useRef<HTMLSelectElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [marked, setMarked] = useState('');

  const current = String(value ?? '');
  const chosen = options.find((option) => option.value === current);
  const searchable = options.length > LONG;
  const text = query.trim().toLowerCase();
  const shown = options.map((option, index) => ({ ...option, key: `o${index}` })).filter((option) => !text || `${option.text} ${option.desc || ''}`.toLowerCase().includes(text));
  const groups = [...new Set(shown.map((option) => option.group))];
  const error = invalid || rest['aria-invalid'] === true;

  const change = (next: boolean) => {
    if (next) {
      setQuery('');
      setMarked(`o${Math.max(0, options.findIndex((option) => option.value === current))}`);
    }
    setOpen(next);
  };
  const pick = (option: Option) => {
    setOpen(false);
    if (option.value !== current && native.current) changeNative(native.current, option.value);
  };
  const search = (next: string) => {
    setQuery(next);
    const first = options.findIndex((option) => !option.disabled && `${option.text} ${option.desc || ''}`.toLowerCase().includes(next.trim().toLowerCase()));
    setMarked(`o${first}`);
  };
  /** Short lists have no search: typing goes to the option that begins so, as in a normal dropdown. */
  const jump = (event: React.KeyboardEvent) => {
    if (event.key === 'Tab') { setOpen(false); return; }
    if (searchable || event.key.length !== 1 || event.key === ' ' || event.ctrlKey || event.metaKey || event.altKey) return;
    const now = event.timeStamp;
    typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + event.key.toLowerCase(), at: now };
    const found = options.findIndex((option) => !option.disabled && option.text.toLowerCase().startsWith(typed.current.text));
    if (found >= 0) setMarked(`o${found}`);
  };

  const dot = (option?: Option) => dots && option && DOTS[statusTone(option.value)]
    ? <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${DOTS[statusTone(option.value)]}`} /> : null;

  return (
    <span className={`relative inline-block align-top ${className}`}>
      <Popover.Root open={open} onOpenChange={change}>
        <Popover.Trigger asChild>
          <button
            type="button"
            role="combobox"
            aria-haspopup="listbox"
            {...(rest as React.ComponentProps<'button'>)}
            id={id}
            aria-invalid={error || undefined}
            disabled={disabled}
            onKeyDown={(event) => { if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) { event.preventDefault(); change(true); } }}
            className={`${control} absolute inset-0 flex w-full items-center gap-2 pr-2.5 text-left data-[state=open]:border-accent data-[state=open]:ring-3 data-[state=open]:ring-accent/15 ${error ? '!border-rose-500' : ''}`}
          >
            {dot(chosen)}
            <span className={`min-w-0 flex-1 truncate ${current ? '' : 'text-ink-2'}`}>{chosen?.text}</span>
            <FiChevronDown size={16} aria-hidden className={`shrink-0 text-ink-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
          </button>
        </Popover.Trigger>
        <select ref={native} tabIndex={-1} aria-hidden name={name} value={value} onChange={onChange} disabled={disabled} className={`${control} pointer-events-none block w-full pr-9 !opacity-0`}>
          {children}
        </select>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={6}
            collisionPadding={8}
            aria-label={rest['aria-label'] || 'Choose'}
            onOpenAutoFocus={(event) => {
              // On phones the search waits for a tap, so the keyboard does not cover the list
              if (searchable && !window.matchMedia('(pointer: coarse)').matches) return;
              event.preventDefault();
              list.current?.focus();
            }}
            className={`${popup} min-w-(--radix-popover-trigger-width) max-w-[min(28rem,calc(100vw-1rem))]`}
          >
            <Command ref={list} shouldFilter={false} vimBindings={false} loop value={marked} onValueChange={setMarked} onKeyDown={jump} label={rest['aria-label'] || 'Options'} className="outline-none">
              {searchable && (
                <div className="flex h-11 items-center gap-2 border-b border-line px-3.5 sm:h-10">
                  <FiSearch size={16} aria-hidden className="shrink-0 text-ink-3" />
                  <Command.Input value={query} onValueChange={search} placeholder="Search" className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3" />
                </div>
              )}
              <Command.List className="max-h-[min(19rem,calc(var(--radix-popover-content-available-height)-3.5rem))] scroll-py-1 overflow-y-auto overscroll-contain p-1">
                {shown.length === 0 && <p className="px-3 py-5 text-center text-sm text-ink-2">Nothing found.</p>}
                {groups.map((group) => (
                  <Command.Group key={group || ''} heading={group} className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-3">
                    {shown.filter((option) => option.group === group).map((option) => {
                      const on = option.value === current;
                      return (
                        <Command.Item
                          key={option.key}
                          value={option.key}
                          disabled={option.disabled}
                          onSelect={() => pick(option)}
                          className={`${popupItem} ${on ? 'bg-accent-soft font-medium text-accent-ink' : 'text-ink data-[selected=true]:bg-surface-2'}`}
                        >
                          {dot(option)}
                          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                            {option.text}
                            {option.desc && <span className="mt-px block text-xs font-normal text-ink-2">{option.desc}</span>}
                          </span>
                          {on && <><FiCheck size={16} aria-hidden className="shrink-0" /><span className="sr-only">chosen</span></>}
                        </Command.Item>
                      );
                    })}
                  </Command.Group>
                ))}
              </Command.List>
            </Command>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </span>
  );
}
