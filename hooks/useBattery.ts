import { useEffect, useState } from 'react';

interface BatteryManager extends EventTarget { level: number; charging: boolean }

/** The battery in percent, or null where the browser does not tell (Safari, Firefox) and on computers without one. */
export function useBattery(): { percent: number; charging: boolean } | null {
  const [state, setState] = useState<{ percent: number; charging: boolean } | null>(null);
  useEffect(() => {
    const ask = (navigator as { getBattery?: () => Promise<BatteryManager> }).getBattery;
    if (!ask) return;
    let battery: BatteryManager | undefined;
    let gone = false;
    const read = () => { if (battery) setState({ percent: Math.round(battery.level * 100), charging: battery.charging }); };
    ask.call(navigator).then((found) => {
      if (gone) return;
      battery = found;
      read();
      battery.addEventListener('levelchange', read);
      battery.addEventListener('chargingchange', read);
    }).catch(() => undefined);
    return () => {
      gone = true;
      battery?.removeEventListener('levelchange', read);
      battery?.removeEventListener('chargingchange', read);
    };
  }, []);
  return state;
}
