import React from 'react';
import Link from 'next/link';

type Tone = 'plain' | 'outline' | 'primary' | 'danger';

interface IconButtonProps extends Omit<React.ComponentProps<'button'>, 'onClick' | 'type' | 'children'> {
  icon: React.ElementType;
  /** Shown on hover and read by screen readers. */
  label: string;
  tone?: Tone;
  href?: string;
  external?: boolean;
  onClick?: (event: React.MouseEvent) => void;
  disabled?: boolean;
  spinning?: boolean;
  /** Also written next to the icon from tablet size up. Meant for the main action of a page. */
  showLabel?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}

const TONES: Record<Tone, string> = {
  plain: 'text-ink-2 hover:bg-surface-2 hover:text-ink',
  outline: 'border border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
  primary: 'bg-accent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(15_26_58/0.2)] hover:brightness-110',
  danger: 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10',
};

export default function IconButton({
  icon: Icon, label, tone = 'outline', href, external, onClick, disabled, spinning, showLabel, type = 'button', className = '', ...rest
}: IconButtonProps) {
  const classes = `inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-[background-color,border-color,color,filter,transform] sm:h-9 ${
    showLabel ? 'w-10 sm:w-auto sm:px-3.5' : 'w-10 sm:w-9'
  } disabled:cursor-not-allowed disabled:opacity-50 ${TONES[tone]} ${className}`;
  const body = (
    <>
      <Icon size={17} className={spinning ? 'animate-spin' : ''} aria-hidden />
      {showLabel && <span className="hidden sm:inline">{label}</span>}
    </>
  );
  const shared = { className: classes, 'aria-label': label, 'data-tip': label };

  if (href && !disabled) {
    return external
      ? <a href={href} target="_blank" rel="noopener noreferrer" {...shared}>{body}</a>
      : <Link href={href} onClick={onClick} {...shared}>{body}</Link>;
  }
  return <button {...rest} type={type} onClick={onClick} disabled={disabled} {...shared}>{body}</button>;
}
