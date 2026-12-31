'use client';

import React, { useRef, useState, useSyncExternalStore } from 'react';
import { DayPicker } from 'react-day-picker';
import { Dialog as Sheet, Popover } from 'radix-ui';
import { FiCalendar, FiChevronDown, FiChevronLeft, FiChevronRight, FiClock } from 'react-icons/fi';
import { changeNative } from './native';
import { control, popup, primary } from './styles';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = (value: number) => String(value).padStart(2, '0');
const LAST = 23 * 60 + 59;
const TIMES = [...Array.from({ length: 48 }, (_, index) => index * 30), LAST];
const QUICK = [9 * 60, 12 * 60, 18 * 60, LAST];

/* The values are those of the browser's own fields: 2027-02-07 and 2027-02-07T18:30, without a time zone. */
const dateOf = (value: string): Date | undefined => {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return year && month && day ? new Date(year, month - 1, day) : undefined;
};
const minutesOf = (value: string): number | undefined => {
  const [, hours, minutes] = /T(\d{2}):(\d{2})/.exec(value) || [];
  return hours ? Number(hours) * 60 + Number(minutes) : undefined;
};
const write = (date: Date, minutes?: number) => {
  const day = `${String(date.getFullYear()).padStart(4, '0')}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  return minutes === undefined ? day : `${day}T${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
};
const timeText = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  return `${hours % 12 || 12}:${two(minutes % 60)} ${hours < 12 ? 'am' : 'pm'}`;
};
/** Reads "6", "6 pm", "6:45pm" and "18:45". */
const readTime = (text: string): number | undefined => {
  const match = /^\s*(\d{1,2})(?:[:. ]?(\d{2}))?\s*(?:([ap])\.?m?\.?)?\s*$/i.exec(text);
  if (!match) return undefined;
  let hours = Number(match[1]);
  const minutes = Number(match[2] || 0);
  if (match[3]) {
    if (hours < 1 || hours > 12) return undefined;
    hours = (hours % 12) + (match[3].toLowerCase() === 'p' ? 12 : 0);
  }
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : undefined;
};
const dateText = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
/** Today in Patna, also when the computer is set to another time zone. */
const today = () => dateOf(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })) || new Date();

const PHONE = '(max-width: 639px)';
const watchPhone = (listener: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};
const usePhone = () => useSyncExternalStore(watchPhone, () => window.matchMedia(PHONE).matches, () => false);

const arrow = 'flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink sm:h-8 sm:w-8';
const quiet = 'h-10 rounded-lg px-2.5 text-sm font-medium text-accent-ink hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50 sm:h-8';

/** The panel has its own heading, and the calendar stays a table on phones (see PhoneTables). */
const PARTS = { MonthCaption: () => <></>, MonthGrid: (props: React.ComponentProps<'table'>) => <table {...props} data-keep /> };

interface PanelProps {
  value: string;
  withTime: boolean;
  defaultMinutes: number;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
  onDone: () => void;
}

function DatePanel({ value, withTime, defaultMinutes, min, max, onChange, onDone }: PanelProps) {
  const date = dateOf(value);
  const minutes = minutesOf(value);
  const now = today();
  const [month, setMonth] = useState(() => date || now);
  const [view, setView] = useState<'days' | 'months' | 'years'>('days');
  const [typed, setTyped] = useState<string | null>(null);
  const year = month.getFullYear();
  const firstYear = year - (year % 12);
  const from = min ? dateOf(min) : undefined;
  const to = max ? dateOf(max) : undefined;
  const outside = [...(from ? [{ before: from }] : []), ...(to ? [{ after: to }] : [])];

  const pickDay = (day: Date) => { setMonth(day); onChange(write(day, withTime ? minutes ?? defaultMinutes : undefined)); };
  const pickTime = (next: number) => { setTyped(null); onChange(write(date || now, next)); };
  const move = (step: number) => setMonth(view === 'days' ? new Date(year, month.getMonth() + step, 1) : new Date(year + step * (view === 'years' ? 12 : 1), month.getMonth(), 1));
  const typeTime = (text: string) => {
    setTyped(text);
    const next = readTime(text);
    if (next !== undefined) onChange(write(date || now, next));
  };

  const block = (name: string | number, on: boolean, onClick: () => void) => (
    <button key={name} type="button" aria-pressed={on} onClick={onClick} className={`rounded-lg text-sm font-medium ${on ? 'bg-accent text-white' : 'bg-surface-2 text-ink hover:bg-line'}`}>{name}</button>
  );
  const heading = view === 'days' ? `${MONTHS[month.getMonth()]} ${year}` : view === 'months' ? String(year) : `${firstYear} to ${firstYear + 11}`;
  const unit = view === 'days' ? 'month' : view === 'months' ? 'year' : 'years';

  return (
    <div>
      <div className="sm:flex">
        <div className="p-3 sm:w-64">
          <div className="mb-1 flex items-center justify-between sm:mb-2">
            <button type="button" aria-label={`Earlier ${unit}`} onClick={() => move(-1)} className={arrow}><FiChevronLeft size={17} /></button>
            <button type="button" onClick={() => setView(view === 'days' ? 'years' : 'days')} aria-label={`${heading}, choose the year`} className="flex h-10 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold hover:bg-surface-2 sm:h-8">
              <span aria-live="polite">{heading}</span><FiChevronDown size={14} aria-hidden className={`text-ink-3 transition-transform ${view === 'days' ? '' : 'rotate-180'}`} />
            </button>
            <button type="button" aria-label={`Later ${unit}`} onClick={() => move(1)} className={arrow}><FiChevronRight size={17} /></button>
          </div>
          {view === 'days' ? (
            <DayPicker
              mode="single"
              required
              autoFocus
              showOutsideDays
              fixedWeeks
              hideNavigation
              weekStartsOn={0}
              today={now}
              month={month}
              onMonthChange={setMonth}
              selected={date}
              onSelect={pickDay}
              disabled={outside}
              components={PARTS}
              classNames={{
                month_grid: 'w-full border-collapse',
                weekday: 'h-7 p-0 text-center text-xs font-normal text-ink-3',
                day: 'day p-0 pb-0.5 text-center',
                day_button: 'h-11 w-full rounded-lg border border-transparent text-sm tabular-nums hover:bg-surface-2 sm:h-8.5',
                outside: 'text-ink-3',
                today: 'day-today',
                selected: 'day-chosen',
                disabled: 'day-off',
              }}
            />
          ) : (
            <div className="grid h-60 grid-cols-3 gap-1.5">
              {view === 'years'
                ? Array.from({ length: 12 }, (_, index) => firstYear + index).map((item) => block(item, item === year, () => { setMonth(new Date(item, month.getMonth(), 1)); setView('months'); }))
                : MONTHS.map((item, index) => block(item.slice(0, 3), index === month.getMonth(), () => { setMonth(new Date(year, index, 1)); setView('days'); }))}
            </div>
          )}
        </div>
        {withTime && (
          <div className="px-3 pb-3 sm:flex sm:w-34 sm:flex-col sm:border-l sm:border-line sm:p-0">
            <label className="flex h-11 items-center gap-2 rounded-lg border border-line-strong px-3 sm:rounded-none sm:border-0 sm:border-b sm:border-line">
              <FiClock size={14} aria-hidden className="shrink-0 text-ink-3" />
              <span className="sr-only">Time</span>
              <input
                type="text"
                autoComplete="off"
                placeholder="Time"
                value={typed ?? (minutes === undefined ? '' : timeText(minutes))}
                onChange={(event) => typeTime(event.target.value)}
                onBlur={() => setTyped(null)}
                onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); onDone(); } }}
                className="w-full min-w-0 bg-transparent text-sm font-medium outline-none placeholder:font-normal placeholder:text-ink-3"
              />
            </label>
            <div className="mt-2 grid grid-cols-4 gap-1.5 sm:hidden">
              {QUICK.map((item) => (
                <button key={item} type="button" aria-pressed={item === minutes} onClick={() => pickTime(item)} className={`h-11 whitespace-nowrap rounded-lg border text-[13px] font-medium ${item === minutes ? 'border-accent bg-accent-soft text-accent-ink' : 'border-line-strong'}`}>{timeText(item)}</button>
              ))}
            </div>
            <div
              ref={(element) => { const at = TIMES.findIndex((item) => item >= (minutes ?? defaultMinutes)); if (element && !element.dataset.placed) { element.dataset.placed = 'yes'; element.scrollTop = Math.max(0, at * 32 - 96); } }}
              className="hidden h-0 grow overflow-y-auto overscroll-contain p-1 sm:block"
            >
              {TIMES.map((item) => (
                <button key={item} type="button" aria-pressed={item === minutes} onClick={() => pickTime(item)} className={`block h-8 w-full rounded-md px-2.5 text-left text-[13px] tabular-nums ${item === minutes ? 'bg-accent-soft font-medium text-accent-ink' : 'hover:bg-surface-2'}`}>{timeText(item)}</button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-line px-3 py-2">
        <span className="flex gap-0.5">
          <button type="button" disabled={!value} onClick={() => { setTyped(null); onChange(''); }} className={quiet}>Clear</button>
          <button type="button" disabled={Boolean((from && now < from) || (to && now > to))} onClick={() => { setView('days'); pickDay(now); }} className={quiet}>Today</button>
        </span>
        <button type="button" onClick={onDone} className={`${primary} sm:!h-8`}>Done</button>
      </div>
    </div>
  );
}

export interface DateFieldProps extends Omit<React.ComponentProps<'input'>, 'className' | 'ref' | 'type' | 'value' | 'min' | 'max'> {
  value: string;
  /** Also the time: the value is then 2027-02-07T18:30. */
  time?: boolean;
  /** The time a newly picked day gets, for example 23:59 for a last day. */
  defaultTime?: string;
  min?: string;
  max?: string;
  invalid?: boolean;
  /** Only for the place in the layout. */
  className?: string;
}

/** A date, or a date and time. Used like the browser's own field: the same values and the same change event. */
export default function DateField({ value, time = false, defaultTime = '09:00', min, max, invalid, className = '', onChange, disabled, id, name, placeholder, ...rest }: DateFieldProps) {
  const native = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const phone = usePhone();
  const date = dateOf(value);
  const minutes = minutesOf(value);
  const error = invalid || rest['aria-invalid'] === true;
  const title = rest['aria-label'] || (time ? 'Date and time' : 'Date');

  const button = (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={rest['aria-label']}
      aria-describedby={rest['aria-describedby']}
      id={id}
      disabled={disabled}
      className={`${control} flex w-full items-center gap-2 text-left data-[state=open]:border-accent data-[state=open]:ring-3 data-[state=open]:ring-accent/15 ${error ? '!border-rose-500' : ''}`}
    >
      <FiCalendar size={16} aria-hidden className="shrink-0 text-ink-3" />
      <span className={`min-w-0 flex-1 truncate ${date ? '' : 'text-ink-2'}`}>{date ? `${dateText(date)}${time && minutes !== undefined ? `, ${timeText(minutes)}` : ''}` : placeholder || (time ? 'Choose a date and time' : 'Choose a date')}</span>
    </button>
  );
  const panel = (
    <DatePanel
      value={value}
      withTime={time}
      defaultMinutes={minutesOf(`T${defaultTime}`) ?? 0}
      min={min}
      max={max}
      onChange={(next) => { if (native.current && next !== value) changeNative(native.current, next); }}
      onDone={() => setOpen(false)}
    />
  );

  return (
    <span className={`relative block w-full ${className}`}>
      {phone ? (
        <Sheet.Root open={open} onOpenChange={setOpen}>
          <Sheet.Trigger asChild>{button}</Sheet.Trigger>
          <Sheet.Portal>
            <Sheet.Overlay className="motion-fade fixed inset-0 z-[80] bg-black/60" />
            <Sheet.Content aria-modal="true" aria-describedby={undefined} className="motion-dialog fixed inset-x-0 bottom-0 z-[81] max-h-[94dvh] overflow-y-auto rounded-t-3xl border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] text-ink shadow-2xl outline-none">
              <span aria-hidden className="mx-auto mt-2 block h-1 w-10 rounded-full bg-line-strong" />
              <Sheet.Title className="px-4 pt-2 text-base font-semibold">{title}</Sheet.Title>
              {panel}
            </Sheet.Content>
          </Sheet.Portal>
        </Sheet.Root>
      ) : (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger asChild>{button}</Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="start" sideOffset={6} collisionPadding={8} aria-label={title} onOpenAutoFocus={(event) => event.preventDefault()} className={`${popup} max-h-(--radix-popover-content-available-height) !overflow-y-auto`}>{panel}</Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
      <input ref={native} type="text" tabIndex={-1} aria-hidden name={name} value={value} onChange={onChange} disabled={disabled} className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
    </span>
  );
}
