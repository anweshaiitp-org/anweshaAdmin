'use client';

import { useLayoutEffect, useRef } from 'react';

const NUMBER = /^([^\d-]*)([\d,]+)(.*)$/;
const TIME_MS = 750;

/** A number that counts up to its value, and from the old value to the new one after a refresh. Other texts are shown as they are. */
export default function CountUp({ text }: { text: string }) {
  const place = useRef<HTMLSpanElement>(null);
  const last = useRef(0);

  useLayoutEffect(() => {
    const element = place.current;
    const match = NUMBER.exec(text);
    if (!element || !match) return;
    const [, before, digits, after] = match;
    const target = Number(digits.replace(/,/g, ''));
    const from = last.current;
    last.current = target;
    if (target === from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const share = Math.min(1, (now - start) / TIME_MS);
      const value = Math.round(from + (target - from) * (1 - (1 - share) ** 3));
      element.textContent = share < 1 ? `${before}${value.toLocaleString('en-IN')}${after}` : text;
      if (share < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      element.textContent = text;
    };
  }, [text]);

  return <span ref={place}>{text}</span>;
}
