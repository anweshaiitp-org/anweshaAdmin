import type { AccommodationVariant, FestConfig, FestConfigUpdate, FestDay, FestDayNumber, PassTier } from '@/types/fest';
import { ACCOMMODATION_VARIANTS, FEST_DAYS, PASS_TIERS } from '@/lib/festConstants';
import { hoursBetween, istInputToIso, isoToIstInput } from '@/lib/festFormat';

export interface DayDraft {
  day: FestDayNumber;
  label: string;
  opens: string;
  closes: string;
}

export interface ConfigDraft {
  days: DayDraft[];
  pass_prices: Record<PassTier, string>;
  accommodation_prices: Record<AccommodationVariant, string>;
  passes_on_sale: boolean;
  accommodation_on_sale: boolean;
  require_aadhar_for_passes: boolean;
  event_day_entry: boolean;
  tickets_on_dashboard: boolean;
  allow_reentry: boolean;
  live_qr_required: boolean;
  checkout_hold_minutes: string;
  test_enabled: boolean;
  test_day: FestDayNumber;
  test_opens: string;
  test_closes: string;
}

export type DraftErrors = Record<string, string>;

const MAX_WINDOW_HOURS = 36;
const MAX_PRICE = 100000;

export const toDraft = (config: FestConfig): ConfigDraft => ({
  days: FEST_DAYS.map((day) => {
    const existing = config.days.find((entry) => entry.day === day);
    return {
      day,
      label: existing?.label || `Day ${day}`,
      opens: isoToIstInput(existing?.opens_at),
      closes: isoToIstInput(existing?.closes_at)
    };
  }),
  pass_prices: Object.fromEntries(PASS_TIERS.map((tier) => [tier, String(config.pass_prices[tier] ?? 0)])) as Record<PassTier, string>,
  accommodation_prices: Object.fromEntries(
    ACCOMMODATION_VARIANTS.map((variant) => [variant, String(config.accommodation_prices[variant] ?? 0)])
  ) as Record<AccommodationVariant, string>,
  passes_on_sale: config.passes_on_sale,
  accommodation_on_sale: config.accommodation_on_sale,
  require_aadhar_for_passes: config.require_aadhar_for_passes,
  event_day_entry: config.event_day_entry,
  tickets_on_dashboard: config.tickets_on_dashboard === true,
  allow_reentry: config.allow_reentry !== false,
  live_qr_required: Boolean(config.live_qr_required),
  checkout_hold_minutes: String(config.checkout_hold_minutes ?? 30),
  test_enabled: Boolean(config.test_window),
  test_day: config.test_window?.day || 1,
  test_opens: isoToIstInput(config.test_window?.opens_at),
  test_closes: isoToIstInput(config.test_window?.closes_at)
});

const windowError = (opens: string, closes: string) => {
  if (!opens || !closes) return 'Set both the opening and closing time';
  const hours = hoursBetween(istInputToIso(opens), istInputToIso(closes));
  if (hours === null) return 'Enter valid times';
  if (hours <= 0) return 'Must close after it opens';
  if (hours > MAX_WINDOW_HOURS) return `Cannot be longer than ${MAX_WINDOW_HOURS} hours`;
  return '';
};

const priceError = (value: string) => {
  const price = Number(value);
  if (value.trim() === '' || !Number.isFinite(price)) return 'Enter a price';
  if (price < 0 || price > MAX_PRICE) return `Must be between 0 and ${MAX_PRICE}`;
  return '';
};

export const validateDraft = (draft: ConfigDraft): DraftErrors => {
  const errors: DraftErrors = {};
  const configured = draft.days.filter((day) => day.opens || day.closes);
  for (const day of configured) {
    const error = windowError(day.opens, day.closes);
    if (error) errors[`day-${day.day}`] = error;
  }
  const ordered = configured.filter((day) => !errors[`day-${day.day}`]).sort((a, b) => a.day - b.day);
  for (let index = 1; index < ordered.length; index++) {
    if (istInputToIso(ordered[index].opens) < istInputToIso(ordered[index - 1].closes)) {
      errors[`day-${ordered[index].day}`] = `Overlaps with Day ${ordered[index - 1].day}`;
    }
  }
  for (const tier of PASS_TIERS) {
    const error = priceError(draft.pass_prices[tier]);
    if (error) errors[`pass-${tier}`] = error;
  }
  for (const variant of ACCOMMODATION_VARIANTS) {
    const error = priceError(draft.accommodation_prices[variant]);
    if (error) errors[`stay-${variant}`] = error;
  }
  const hold = Number(draft.checkout_hold_minutes);
  if (!Number.isInteger(hold) || hold < 15 || hold > 120) errors.hold = 'Whole minutes between 15 and 120';
  if (draft.test_enabled) {
    const error = windowError(draft.test_opens, draft.test_closes);
    if (error) errors.test = error;
  }
  return errors;
};

export const toPayload = (draft: ConfigDraft): FestConfigUpdate => {
  const days: FestDay[] = draft.days
    .filter((day) => day.opens && day.closes)
    .map((day) => ({
      day: day.day,
      label: day.label.trim() || `Day ${day.day}`,
      opens_at: istInputToIso(day.opens),
      closes_at: istInputToIso(day.closes)
    }));
  return {
    days,
    pass_prices: Object.fromEntries(PASS_TIERS.map((tier) => [tier, Number(draft.pass_prices[tier])])),
    accommodation_prices: Object.fromEntries(ACCOMMODATION_VARIANTS.map((variant) => [variant, Number(draft.accommodation_prices[variant])])),
    passes_on_sale: draft.passes_on_sale,
    accommodation_on_sale: draft.accommodation_on_sale,
    require_aadhar_for_passes: draft.require_aadhar_for_passes,
    event_day_entry: draft.event_day_entry,
    tickets_on_dashboard: draft.tickets_on_dashboard,
    allow_reentry: draft.allow_reentry,
    live_qr_required: draft.live_qr_required,
    checkout_hold_minutes: Number(draft.checkout_hold_minutes),
    test_window: draft.test_enabled
      ? { day: draft.test_day, opens_at: istInputToIso(draft.test_opens), closes_at: istInputToIso(draft.test_closes) }
      : null
  };
};

export const draftWarnings = (draft: ConfigDraft): string[] => {
  const warnings: string[] = [];
  if (draft.passes_on_sale && PASS_TIERS.some((tier) => Number(draft.pass_prices[tier]) === 0)) {
    warnings.push('Passes are on sale but at least one pass price is ₹0.');
  }
  if (draft.passes_on_sale && !draft.days.some((day) => day.opens && day.closes)) {
    warnings.push('Passes are on sale but no fest day windows are set, so the gate cannot admit anyone.');
  }
  if (draft.tickets_on_dashboard && draft.days.some((day) => !day.opens || !day.closes)) {
    warnings.push('Tickets are shown on the dashboard but not every fest day has its times set. The gate refuses everyone on a day without times.');
  }
  if (draft.accommodation_on_sale && ACCOMMODATION_VARIANTS.some((variant) => Number(draft.accommodation_prices[variant]) === 0)) {
    warnings.push('Accommodation is on sale but at least one variant price is ₹0.');
  }
  if (draft.accommodation_on_sale && !draft.passes_on_sale) {
    warnings.push('Accommodation is always bought with a pass. With passes off sale, only existing pass holders can book beds.');
  }
  return warnings;
};
