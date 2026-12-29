export type Gate = 'MAIN_GATE' | 'FEST_ARENA';
export type Action = 'ENTRY' | 'EXIT';
export type Outcome = 'allowed' | 'repeated' | 'denied';

export interface ScanAnswer {
  success: boolean;
  message: string;
  reason?: string;
  user?: { name: string; anwesha_id: string; college?: string | null; has_accommodation?: boolean; gender?: string; id_card_status?: string | null; id_card_type?: string | null };
  pass?: { label?: string | null; status?: string | null; accommodation?: { label: string } | null } | null;
  accommodation?: boolean;
  events?: { event_id: string; name: string; day: number | null; team?: string | null; today: boolean; closed: boolean }[];
  registered_from?: string[];
  valid_days?: number[];
  entered_at?: string | null;
  gate_status?: string;
  timestamp?: string;
}
export interface Scan { id: number; at: string; gate: Gate; action: Action; outcome: Outcome; answer: ScanAnswer }

export const gateName = (gate: Gate) => (gate === 'MAIN_GATE' ? 'Main gate' : 'Fest arena');
export const outcomeOf = (status: number, answer: ScanAnswer): Outcome => (answer.success ? 'allowed' : status === 409 ? 'repeated' : 'denied');
export const clock = (value?: string | null) =>
  new Date(value || Date.now()).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata' });

const beep = (frequency: number, seconds: number, type: OscillatorType, delay = 0) => setTimeout(() => {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.connect(volume);
    volume.connect(audio.destination);
    tone.type = type;
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.25, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    tone.start();
    tone.stop(audio.currentTime + seconds);
    setTimeout(() => void audio.close(), seconds * 1000 + 200);
  } catch { /* no sound on this device */ }
}, delay);

/** The guard hears the answer without looking at the screen. */
export const playOutcome = (outcome: Outcome) => {
  if (outcome === 'allowed') { beep(523, 0.12, 'sine'); beep(880, 0.2, 'sine', 100); }
  else if (outcome === 'repeated') beep(440, 0.2, 'triangle');
  else { beep(200, 0.15, 'sawtooth'); beep(160, 0.25, 'sawtooth', 120); }
};
