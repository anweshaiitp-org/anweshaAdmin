/** The colours of the portal: two hues (0 to 360) and how strong they are (0 to 1). globals.css makes every shade from them. */
export interface Look { hue: number; second: number; strength: number }
export interface Preset extends Look { key: string; name: string; hint: string }

/** The first one is used until someone chooses. The same numbers stand in :root in globals.css. */
export const PRESETS: Preset[] = [
  { key: 'plum', name: 'Plum', hint: 'Plum and apricot', hue: 335, second: 60, strength: 0.85 },
  { key: 'copper', name: 'Copper', hint: 'Copper and gold', hue: 45, second: 85, strength: 0.7 },
  { key: 'wine', name: 'Wine', hint: 'Burgundy and peach', hue: 8, second: 50, strength: 0.75 },
  { key: 'violet', name: 'Violet', hint: 'Violet and pink', hue: 310, second: 0, strength: 0.95 },
  { key: 'graphite', name: 'Graphite', hint: 'Charcoal and gold', hue: 70, second: 85, strength: 0.12 },
  { key: 'royal', name: 'Royal', hint: 'Purple and gold', hue: 318, second: 90, strength: 0.9 },
  { key: 'sunset', name: 'Sunset', hint: 'Coral and hot pink', hue: 30, second: 345, strength: 0.8 },
  { key: 'neon', name: 'Neon', hint: 'Magenta and lime', hue: 345, second: 120, strength: 0.95 },
  { key: 'berry', name: 'Berry', hint: 'Raspberry and lilac', hue: 0, second: 310, strength: 0.9 },
  { key: 'mocha', name: 'Mocha', hint: 'Coffee and cream', hue: 58, second: 65, strength: 0.38 },
  { key: 'noir', name: 'Noir', hint: 'Black and rose', hue: 350, second: 10, strength: 0.1 },
];

export const LOOK_KEY = 'look';

/** A colour of one's own: the second hue lies beside the chosen one, so the two always fit. */
export const customLook = (hue: number): Look => ({ hue, second: (hue + 45) % 360, strength: 0.8 });

export const presetOf = (look: Look): Preset | undefined =>
  PRESETS.find((item) => item.hue === look.hue && item.second === look.second && item.strength === look.strength);

export const parseLook = (text: string | null): Look => {
  const [hue, second, strength] = (text || '').split(',').map(Number);
  const fits = text && [hue, second, strength].every(Number.isFinite) && hue >= 0 && hue <= 360 && second >= 0 && second <= 360 && strength >= 0 && strength <= 1;
  return fits ? { hue, second, strength } : PRESETS[0];
};

/** Runs before the first paint, so the page never flashes in other colours. Dark is the usual background. */
export const lookScript = `try{var e=document.documentElement,t=localStorage.getItem("theme");if(t!=="light")e.classList.add("dark");var l=(localStorage.getItem("${LOOK_KEY}")||"").split(",").map(Number);if(l.length===3&&l.every(isFinite)&&l[0]>=0&&l[0]<=360&&l[1]>=0&&l[1]<=360&&l[2]>=0&&l[2]<=1){e.style.setProperty("--hue",l[0]);e.style.setProperty("--hue-2",l[1]);e.style.setProperty("--strength",l[2])}}catch(e){}`;
