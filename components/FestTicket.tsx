'use client';

// Same design as components/FestTicket.js on the website. Change both together.
import React from 'react'
import QRCode from 'react-qr-code'
import type { FestDayNumber, PassTier } from '@/types/fest'
import type { TicketEvent } from '@/types/tickets'

interface FestTicketProps {
    name: string
    anweshaId: string
    college?: string
    qrToken?: string | null
    tier?: PassTier
    validDays?: FestDayNumber[]
    events?: TicketEvent[]
    stayVariant?: 'BASIC' | 'PRO'
    team?: { kind: 'GROUP' | 'CONTINGENT'; label?: string; leader?: boolean } | null
    registeredFrom?: string[]
    payLater?: boolean
    festDays?: { day: number; opens_at?: string }[]
}

const W = 300
const PAD = 20
const SERIF = "'DM Serif Display', Georgia, 'Times New Roman', serif"
const SANS = "'Manrope', 'Poppins', 'Segoe UI', Arial, sans-serif"
const MONO = "'JetBrains Mono', 'Courier New', monospace"

const TIERS = {
    ONE_DAY: { name: 'Blaze', title: 'DAY 3', tagline: 'One-Day Pass', code: '1D', c0: '#6b2508', c1: '#e0701b', c2: '#f6a54a', trim: '#ffd29a' },
    TWO_DAY: { name: 'Aurora', title: 'DAY 2–3', tagline: 'Two-Day Pass', code: '2D', c0: '#063b40', c1: '#149a98', c2: '#5fe0d8', trim: '#a8f1ec' },
    THREE_DAY: { name: 'Royal', title: 'ALL 3 DAYS', tagline: 'All-Access Pass', code: '3D', c0: '#1a1048', c1: '#5b3fd0', c2: '#9b86ff', trim: '#e7c165' },
}

const EVENTS_ONLY = { name: 'Events', title: 'EVENTS', tagline: 'For the events listed below', code: 'EV', c0: '#4a0d33', c1: '#b32673', c2: '#f07ab6', trim: '#ffc2dd' }

const DEFAULT_DAYS: Record<PassTier, FestDayNumber[]> = { ONE_DAY: [3], TWO_DAY: [2, 3], THREE_DAY: [1, 2, 3] }

const STAYS = {
    BASIC: { title: 'STAY · BASIC', detail: 'Shared hall · All 3 days', stops: ['#9aa5b5', '#eef2f7', '#b9c3d0', '#f7f9fc'], ink: '#1f2733' },
    PRO: { title: 'STAY · PRO', detail: 'Two-bed room · All 3 days', stops: ['#b9862a', '#fbe7a1', '#d4a23e', '#fff3c4'], ink: '#3a2706' },
}

const STARS = [[36, 54, 1.2], [234, 36, 1], [192, 102, 1.4], [90, 132, 1], [264, 156, 1.2], [24, 186, 0.9], [138, 24, 1.3], [282, 92, 0.9], [60, 98, 0.8]]

const fitFont = (text: string, base: number, maxWidth: number, minSize: number) => {
    const needed = String(text).length * base * 0.58
    return needed <= maxWidth ? base : Math.max(minSize, +(maxWidth / (String(text).length * 0.58)).toFixed(1))
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

const dayDateLabel = (iso?: string) => {
    if (!iso) return ''
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }).toUpperCase()
}

function Mandala({ color }: { color: string }) {
    return (
        <g transform="translate(70 70) scale(1.5)" fill="none" stroke={color} strokeWidth="1.2" opacity="0.16">
            <circle cx="100" cy="100" r="92" />
            <circle cx="100" cy="100" r="70" />
            <circle cx="100" cy="100" r="46" />
            <circle cx="100" cy="100" r="20" />
            {Array.from({ length: 12 }, (_, i) => (
                <path key={`p${i}`} transform={`rotate(${i * 30} 100 100)`} d="M100 8 C 118 40, 118 60, 100 80 C 82 60, 82 40, 100 8 Z" />
            ))}
            {Array.from({ length: 24 }, (_, i) => (
                <line key={`l${i}`} transform={`rotate(${i * 15} 100 100)`} x1="100" y1="30" x2="100" y2="54" />
            ))}
        </g>
    )
}

function TeamBadge({ kind, tierInk, gradientId, shifted }: { kind: string; tierInk: string; gradientId: string; shifted: boolean }) {
    const isGroup = kind === 'GROUP'
    const points = isGroup ? '22,0 44,12 44,36 22,48 0,36 0,12' : '22,0 44,7 44,25 22,48 0,25 0,7'
    return (
        <g transform={`translate(${W - (shifted ? 58 : PAD) - 44} 18)`}>
            <polygon points={points} fill={`url(#${gradientId})`} />
            <text x="22" y={isGroup ? 29 : 27} textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="15" fill={tierInk}>
                {isGroup ? 'G' : 'C'}
            </text>
            <text x="22" y="60" textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="7.5" letterSpacing="1.4" fill="#ffffff" opacity="0.9">
                {isGroup ? 'GROUP' : 'CONTINGENT'}
            </text>
        </g>
    )
}

function BedIcon({ x, y, color }: { x: number; y: number; color: string }) {
    return (
        <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 18V6" />
            <path d="M3 14h18v4" />
            <path d="M21 14v-2a3 3 0 0 0-3-3h-7v5" />
            <circle cx="7" cy="11" r="1.6" />
        </g>
    )
}

/** The one Anwesha ticket: passes, events, stay and team all on the same design. */
const FestTicket = React.forwardRef<SVGSVGElement, FestTicketProps>(function FestTicket(
    { name, anweshaId, college, qrToken, tier, validDays, events = [], stayVariant, team, registeredFrom = [], payLater = false, festDays = [] },
    ref
) {
    const t = (tier && TIERS[tier]) || EVENTS_ONLY
    const days = validDays || (tier && DEFAULT_DAYS[tier]) || []
    const stay = stayVariant ? STAYS[stayVariant] : null
    const hasTeam = Boolean(team?.kind)
    const leader = Boolean(team?.kind && team.leader)
    const reactId = React.useId().replace(/[^A-Za-z0-9]/g, '')
    const uid = `${reactId}${tier || 'T'}${stayVariant || 'N'}${team?.kind || 'I'}${leader ? 'L' : ''}${payLater ? 'P' : ''}${String(anweshaId || '').replace(/[^A-Za-z0-9]/g, '')}`

    const offset = payLater ? 22 : 0
    const dayY = 186 + offset
    const stayY = 256 + offset
    const holderY = stayY + 50
    const teamY = holderY + 94
    const eventsY = teamY + (hasTeam ? 44 : 0)
    const sourceY = eventsY + (events.length ? 22 + events.length * 16 : 0)
    const holderH = sourceY + (registeredFrom.length ? 32 : 0) - holderY
    const perfY = holderY + holderH
    const stubY = perfY + 22
    const H = stubY + (payLater ? 288 : 272)
    const notchY = perfY + 11

    const holderName = clip(name || 'Ticket holder', 34)
    const collegeText = clip(college?.trim() || '—', 26)
    const teamText = clip(team?.label || '', 34)
    const dayWidth = (W - PAD * 2 - 16) / 3
    const passCode = `${String(anweshaId || '').slice(-6)}-${t.code}${stayVariant === 'BASIC' ? 'B' : stayVariant === 'PRO' ? 'P' : ''}`
    const dateFor = (day: number) => dayDateLabel(festDays.find((entry) => Number(entry.day) === day)?.opens_at)
    const label = `${t.tagline} for ${name || 'ticket holder'}${stay ? ` with ${stay.title.toLowerCase()}` : ''}${payLater ? ', pay later' : ''}`

    return (
        <svg
            ref={ref}
            viewBox={`0 0 ${W} ${H}`}
            width="100%"
            role="img"
            aria-label={label}
            xmlns="http://www.w3.org/2000/svg"
            style={{ display: 'block', height: 'auto' }}
        >
            <defs>
                <linearGradient id={`ft-bg-${uid}`} x1="0" y1="0" x2="0.55" y2="1">
                    <stop offset="0%" stopColor={t.c1} />
                    <stop offset="58%" stopColor={t.c0} />
                    <stop offset="100%" stopColor="#0b0612" />
                </linearGradient>
                <linearGradient id={`ft-trim-${uid}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={t.trim} stopOpacity="0" />
                    <stop offset="50%" stopColor={t.trim} />
                    <stop offset="100%" stopColor={t.trim} stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`ft-badge-${uid}`} x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="0%" stopColor="#fffaf0" />
                    <stop offset="100%" stopColor="#f0dfb8" />
                </linearGradient>
                <linearGradient id={`ft-ribbon-${uid}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#b8862b" />
                    <stop offset="50%" stopColor="#f7e08a" />
                    <stop offset="100%" stopColor="#b8862b" />
                </linearGradient>
                <linearGradient id={`ft-pay-${uid}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#fbbf24" />
                </linearGradient>
                <linearGradient id={`ft-dot-${uid}`} x1="0" y1="0" x2="0.6" y2="1">
                    <stop offset="0%" stopColor={t.c2} stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.15" />
                </linearGradient>
                {stay && (
                    <linearGradient id={`ft-stay-${uid}`} x1="0" y1="0" x2="1" y2="0.2">
                        <stop offset="0%" stopColor={stay.stops[0]} />
                        <stop offset="35%" stopColor={stay.stops[1]} />
                        <stop offset="65%" stopColor={stay.stops[2]} />
                        <stop offset="100%" stopColor={stay.stops[3]} />
                    </linearGradient>
                )}
                <mask id={`ft-mask-${uid}`}>
                    <rect x="0" y="0" width={W} height={H} rx="26" fill="#ffffff" />
                    <circle cx="0" cy={notchY} r="11" fill="#000000" />
                    <circle cx={W} cy={notchY} r="11" fill="#000000" />
                </mask>
            </defs>

            <g mask={`url(#ft-mask-${uid})`}>
                <rect x="0" y="0" width={W} height={H} fill={`url(#ft-bg-${uid})`} />
                {STARS.map(([cx, cy, r]) => (
                    <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#ffffff" opacity="0.75" />
                ))}
                <Mandala color={t.c2} />
                <rect x="0" y="0" width={W} height="3" fill={`url(#ft-trim-${uid})`} />

                <image
                    href="/ticket/anwesha-logo.png"
                    x={PAD}
                    y="16"
                    width={hasTeam ? 132 : 158}
                    height={hasTeam ? 47 : 56}
                    preserveAspectRatio="xMinYMid meet"
                />

                {team && <TeamBadge kind={team.kind} tierInk={t.c0} gradientId={`ft-badge-${uid}`} shifted={leader} />}

                {leader && (
                    <g transform="rotate(38 262 28)">
                        <rect x="182" y="18" width="160" height="20" fill={`url(#ft-ribbon-${uid})`} />
                        <text x="262" y="32" textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="9.5" letterSpacing="2" fill="#3a2706">
                            ★ LEADER
                        </text>
                    </g>
                )}

                <text x={PAD} y="104" fontFamily={SANS} fontWeight="800" fontSize="9.5" letterSpacing="3" fill={t.trim}>
                    {`${tier ? 'FEST PASS' : 'FEST TICKET'} 2027 · ${t.name.toUpperCase()}`}
                </text>

                {payLater && (
                    <g transform={`translate(${PAD} 112)`}>
                        <rect width="78" height="16" rx="8" fill={`url(#ft-pay-${uid})`} />
                        <circle cx="10" cy="8" r="2.5" fill="#2a1700" />
                        <text x="17" y="11.5" fontFamily={SANS} fontWeight="800" fontSize="8.5" letterSpacing="1.4" fill="#2a1700">
                            PAY LATER
                        </text>
                    </g>
                )}

                <text x={PAD} y={150 + offset} fontFamily={SERIF} fontSize="40" fill="#ffffff">
                    {t.title}
                </text>
                <text x={PAD} y={172 + offset} fontFamily={SANS} fontWeight="700" fontSize="12.5" fill="#ffffff" opacity="0.92">
                    {t.tagline}
                </text>

                {([1, 2, 3] as FestDayNumber[]).map((day, index) => {
                    const on = days.includes(day)
                    const x = PAD + index * (dayWidth + 8)
                    const cx = x + dayWidth / 2
                    const date = dateFor(day)
                    return (
                        <g key={day}>
                            <rect
                                x={x}
                                y={dayY}
                                width={dayWidth}
                                height="56"
                                rx="12"
                                fill={on ? `url(#ft-dot-${uid})` : 'rgba(0,0,0,0.18)'}
                                stroke={on ? t.trim : 'rgba(255,255,255,0.28)'}
                                strokeWidth="1"
                                strokeDasharray={on ? undefined : '3 3'}
                            />
                            <text x={cx} y={dayY + 18} textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="10.5" letterSpacing="1.5" fill="#ffffff" opacity={on ? 1 : 0.45}>
                                {`DAY ${day}`}
                            </text>
                            {date && (
                                <text x={cx} y={dayY + 32} textAnchor="middle" fontFamily={SANS} fontWeight="600" fontSize="9.5" fill="#ffffff" opacity={on ? 0.95 : 0.4}>
                                    {date}
                                </text>
                            )}
                            <text x={cx} y={dayY + (date ? 46 : 38)} textAnchor="middle" fontFamily={SANS} fontWeight="800" fontSize="8" letterSpacing="1" fill={on ? t.trim : '#ffffff'} opacity={on ? 1 : 0.4}>
                                {on ? 'VALID' : '—'}
                            </text>
                        </g>
                    )
                })}

                {stay ? (
                    <g>
                        <rect x="0" y={stayY} width={W} height="50" fill={`url(#ft-stay-${uid})`} />
                        <BedIcon x={PAD} y={stayY + 13} color={stay.ink} />
                        <text x="54" y={stayY + 22} fontFamily={SANS} fontWeight="800" fontSize="11.5" letterSpacing="2" fill={stay.ink}>
                            {stay.title}
                        </text>
                        <text x="54" y={stayY + 38} fontFamily={SANS} fontWeight="700" fontSize="10" fill={stay.ink} opacity="0.85">
                            {stay.detail}
                        </text>
                    </g>
                ) : (
                    <g>
                        <line x1="0" y1={stayY + 0.5} x2={W} y2={stayY + 0.5} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 4" />
                        <line x1="0" y1={stayY + 49.5} x2={W} y2={stayY + 49.5} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 4" />
                        <text x={W / 2} y={stayY + 29} textAnchor="middle" fontFamily={SANS} fontWeight="700" fontSize="10" letterSpacing="2" fill="#ffffff" opacity="0.5">
                            NO ACCOMMODATION
                        </text>
                    </g>
                )}

                <rect x="0" y={holderY} width={W} height={holderH + 22} fill="#000000" opacity="0.28" />
                <text x={PAD} y={holderY + 20} fontFamily={SANS} fontWeight="800" fontSize="8" letterSpacing="2" fill="#ffffff" opacity="0.62">NAME</text>
                <text x={PAD} y={holderY + 37} fontFamily={SANS} fontWeight="700" fontSize={fitFont(holderName, 14, W - PAD * 2, 10)} fill="#ffffff">
                    {holderName}
                </text>
                <text x={PAD} y={holderY + 57} fontFamily={SANS} fontWeight="800" fontSize="8" letterSpacing="2" fill="#ffffff" opacity="0.62">ANWESHA ID</text>
                <text x={PAD} y={holderY + 73} fontFamily={MONO} fontWeight="700" fontSize="11.5" fill="#ffffff">
                    {anweshaId || 'N/A'}
                </text>
                <text x="164" y={holderY + 57} fontFamily={SANS} fontWeight="800" fontSize="8" letterSpacing="2" fill="#ffffff" opacity="0.62">COLLEGE</text>
                <text x="164" y={holderY + 73} fontFamily={SANS} fontWeight="700" fontSize={fitFont(collegeText, 12.5, W - 164 - PAD, 8.5)} fill="#ffffff">
                    {collegeText}
                </text>

                {team && (
                    <g>
                        <text x={PAD} y={teamY} fontFamily={SANS} fontWeight="800" fontSize="8" letterSpacing="2" fill="#ffffff" opacity="0.62">
                            {team.kind === 'GROUP' ? 'GROUP' : 'CONTINGENT'}
                        </text>
                        <rect x={PAD} y={teamY + 7} width={W - PAD * 2} height="24" rx="12" fill="#ffffff" fillOpacity="0.12" stroke="#ffffff" strokeOpacity="0.18" />
                        <polygon
                            transform={`translate(${PAD + 10} ${teamY + 13})`}
                            points={team.kind === 'GROUP' ? '5,0 10,3 10,9 5,12 0,9 0,3' : '5,0 10,2 10,6 5,12 0,6 0,2'}
                            fill="#ffffff"
                            opacity="0.85"
                        />
                        <text x={PAD + 26} y={teamY + 23} fontFamily={SANS} fontWeight="800" fontSize={fitFont(teamText, 10.5, W - PAD * 2 - 36, 8)} fill="#ffffff">
                            {teamText}
                        </text>
                    </g>
                )}

                {events.length > 0 && (
                    <g>
                        <text x={PAD} y={eventsY} fontFamily={SANS} fontWeight="800" fontSize="8" letterSpacing="2" fill="#ffffff" opacity="0.62">
                            {events.length === 1 ? 'EVENT' : 'EVENTS'}
                        </text>
                        {events.map((event, index) => {
                            const y = eventsY + 16 + index * 16
                            const eventName = clip(event.name || 'Event', 30)
                            return (
                                <g key={`${event.event_id}-${index}`} opacity={event.closed ? 0.5 : 1}>
                                    <text x={PAD} y={y} fontFamily={SANS} fontWeight="700" fontSize={fitFont(eventName, 11.5, W - PAD * 2 - 50, 8)} fill="#ffffff">
                                        {eventName}
                                    </text>
                                    <text x={W - PAD} y={y} textAnchor="end" fontFamily={SANS} fontWeight="800" fontSize="9.5" fill={t.trim}>
                                        {event.closed ? 'CLOSED' : event.day ? `DAY ${event.day}` : ''}
                                    </text>
                                </g>
                            )
                        })}
                    </g>
                )}

                {registeredFrom.length > 0 && (
                    <g>
                        <text x={PAD} y={sourceY} fontFamily={SANS} fontWeight="800" fontSize="8" letterSpacing="2" fill="#ffffff" opacity="0.62">REGISTERED FROM</text>
                        <text x={PAD} y={sourceY + 15} fontFamily={SANS} fontWeight="700" fontSize={fitFont(registeredFrom.join(' · '), 11, W - PAD * 2, 7)} fill="#ffffff">
                            {registeredFrom.join(' · ')}
                        </text>
                    </g>
                )}

                <line x1={PAD + 2} y1={notchY} x2={W - PAD - 2} y2={notchY} stroke="#ffffff" strokeOpacity="0.28" strokeWidth="2" strokeDasharray="6 5" />

                <rect x="0" y={stubY} width={W} height={H - stubY} fill="#000000" opacity="0.42" />
                {/* Large on purpose: it has to scan fast from a phone screen at the gate */}
                <rect x="52" y={stubY + 8} width="196" height="196" rx="14" fill="#ffffff" stroke={t.trim} strokeWidth="2" />
                <QRCode x={60} y={stubY + 16} value={qrToken || 'ANWESHA'} size={180} bgColor="#FFFFFF" fgColor="#160c20" level="M" />

                <g textAnchor="middle" fontFamily={SANS}>
                    <text x={W / 2} y={stubY + 224} fontWeight="800" fontSize="10.5" letterSpacing="2" fill={t.trim}>SCAN AT GATE</text>
                    <text x={W / 2} y={stubY + 239} fontWeight="600" fontSize="9" fill="#ffffff" opacity="0.82">Valid on the highlighted days. Carry your college ID.</text>
                    {payLater && (
                        <text x={W / 2} y={stubY + 255} fontWeight="800" fontSize="9" letterSpacing="0.6" fill="#fbbf24">College pays later · entry allowed</text>
                    )}
                    <text x={W / 2} y={H - 15} fontFamily={MONO} fontWeight="700" fontSize="9.5" fill="#ffffff" opacity="0.9">{passCode}</text>
                </g>
            </g>

            <rect x="1" y="1" width={W - 2} height={H - 2} rx="25" fill="none" stroke={t.trim} strokeOpacity="0.45" strokeWidth="2" mask={`url(#ft-mask-${uid})`} />
        </svg>
    )
})

export default FestTicket
