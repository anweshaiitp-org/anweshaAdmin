'use client';

// Same ticket as components/FestTicket.js on the website, and lib/anweshaPass.js is the same file there. Change both together.
import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { FestDayNumber } from '@/types/fest';
import type { TicketTeam } from '@/types/tickets';
import { PASS_HEIGHT, PASS_WIDTH, drawPass } from '@/lib/anweshaPass';

interface FestTicketProps {
  name: string;
  anweshaId: string;
  college?: string;
  qrToken?: string | null;
  validDays?: FestDayNumber[];
  accommodation?: boolean;
  team?: TicketTeam | null;
  registeredFrom?: string[];
  festDays?: { day: number; opens_at?: string }[];
  /** The canvas once the ticket is drawn on it, for downloads. */
  ref?: React.Ref<HTMLCanvasElement | null>;
}

const TEAM_TYPES = { GROUP: 'Group', CONTINGENT: 'Contingent' };

// Only the light design is used. The dark one still works: change this to 'night'.
const LOOK = 'light';

const dayDate = (iso?: string) => {
  const date = new Date(iso || '');
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });
};

/** Without the team from the server, where the person registered still tells a group from a contingent. */
const typeOf = (team: TicketTeam | null | undefined, registeredFrom: string[]) =>
  team ? TEAM_TYPES[team.kind] : Object.values(TEAM_TYPES).find((type) => registeredFrom.includes(type)) || 'Individual';

export default function FestTicket({ name, anweshaId, college, qrToken, validDays = [], accommodation = false, team, registeredFrom = [], festDays = [], ref }: FestTicketProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failedPass, setFailedPass] = useState('');
  const [drawnPass, setDrawnPass] = useState('');

  const pass = JSON.stringify({
    name: name || 'Ticket holder',
    id: anweshaId || '',
    qr: qrToken || '',
    type: typeOf(team, registeredFrom),
    leader: Boolean(team?.leader),
    team: team?.label || '',
    college: college?.trim() || '',
    days: validDays,
    dates: Object.fromEntries(festDays.map((entry) => [entry.day, dayDate(entry.opens_at)])),
    accommodation,
    look: LOOK,
  });

  useEffect(() => {
    let current = true;
    drawPass(canvasRef.current, JSON.parse(pass), { scale: 3, current: () => current }).then(() => {
      if (current) setDrawnPass(pass);
    }).catch((error: unknown) => {
      console.error('[Ticket] Could not draw the ticket:', error);
      if (current) setFailedPass(pass);
    });
    return () => { current = false; };
  }, [pass]);

  const drawn = drawnPass === pass;
  useImperativeHandle<HTMLCanvasElement | null, HTMLCanvasElement | null>(ref, () => (drawn ? canvasRef.current : null), [drawn]);

  const failed = failedPass === pass;
  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Anwesha 2027 ticket for ${name || 'ticket holder'}, ${validDays.length ? `day ${validDays.join(', ')}` : 'no days'}`}
        width={PASS_WIDTH}
        height={PASS_HEIGHT}
        style={{ display: failed ? 'none' : 'block', width: '100%', height: 'auto' }}
      />
      {failed && <p role="alert" className="text-sm">The ticket could not be drawn. Close it and try again.</p>}
    </>
  );
}
