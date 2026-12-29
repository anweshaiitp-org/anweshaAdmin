import type { FestConfig, FestConfigUpdate, FestDay, FestDayNumber, GroupPrice } from '@/types/fest';
import { FEST_DAYS } from '@/lib/festConstants';
import { hoursBetween, istInputToIso, isoToIstInput } from '@/lib/festFormat';

export interface DayDraft {
  day: FestDayNumber;
  label: string;
  opens: string;
  closes: string;
}

export interface GroupPriceDraft {
  id: number;
  min_people: string;
  price: string;
}

export interface ConfigDraft {
  days: DayDraft[];
  pass_price: string;
  accommodation_price: string;
  actual_price: string;
  group_prices: GroupPriceDraft[];
  pass_only_actual_price: string;
  pass_only_group_prices: GroupPriceDraft[];
  passes_on_sale: boolean;
  accommodation_on_sale: boolean;
  event_day_entry: boolean;
  tickets_on_dashboard: boolean;
  allow_reentry: boolean;
  checkout_hold_minutes: string;
  test_enabled: boolean;
  test_day: FestDayNumber;
  test_opens: string;
  test_closes: string;
}

export type DraftErrors = Record<string, string>;

const MAX_WINDOW_HOURS = 36;
const MAX_PRICE = 100000;
export const MIN_GROUP_PEOPLE = 2;
export const MAX_GROUP_PEOPLE = 10;

const groupRows = (rows: GroupPrice[] = []): GroupPriceDraft[] =>
  rows.map((row, id) => ({ id, min_people: String(row.min_people), price: String(row.price) }));

const groupPayload = (rows: GroupPriceDraft[]): GroupPrice[] =>
  rows.map((row) => ({ min_people: Number(row.min_people), price: Number(row.price) }));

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
  pass_price: String(config.pass_price ?? 0),
  accommodation_price: String(config.accommodation_price ?? 0),
  actual_price: config.actual_price ? String(config.actual_price) : '',
  group_prices: groupRows(config.group_prices),
  pass_only_actual_price: config.pass_only_actual_price ? String(config.pass_only_actual_price) : '',
  pass_only_group_prices: groupRows(config.pass_only_group_prices),
  passes_on_sale: config.passes_on_sale,
  accommodation_on_sale: config.accommodation_on_sale,
  event_day_entry: config.event_day_entry,
  tickets_on_dashboard: config.tickets_on_dashboard === true,
  allow_reentry: config.allow_reentry !== false,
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

/** The two tickets the website can sell. The accommodation switch decides which one. */
export const TICKETS = [
  { accommodation: true, actual: 'actual_price', groups: 'group_prices', key: 'group' },
  { accommodation: false, actual: 'pass_only_actual_price', groups: 'pass_only_group_prices', key: 'pass-only-group' }
] as const;

export type TicketFields = (typeof TICKETS)[number];

export const discountedPrice = (draft: Pick<ConfigDraft, 'pass_price' | 'accommodation_price'>, accommodation: boolean) =>
  (Number(draft.pass_price) || 0) + (accommodation ? Number(draft.accommodation_price) || 0 : 0);

export const nextGroupPrice = (rows: GroupPriceDraft[]): GroupPriceDraft => ({
  id: Math.max(-1, ...rows.map((row) => row.id)) + 1,
  min_people: String(Math.min(MAX_GROUP_PEOPLE, Math.max(MIN_GROUP_PEOPLE - 1, ...rows.map((row) => Number(row.min_people) || 0)) + 1)),
  price: ''
});

/** The same rules as the backend: one price per size, and a bigger group never pays more per person. */
const ticketErrors = (draft: ConfigDraft, ticket: TicketFields): DraftErrors => {
  const errors: DraftErrors = {};
  let limit = discountedPrice(draft, ticket.accommodation);
  const actual = draft[ticket.actual];
  if (actual.trim()) {
    const actualError = priceError(actual);
    if (actualError) errors[ticket.actual] = actualError;
    else if (Number(actual) > 0 && Number(actual) < limit) errors[ticket.actual] = `Must be ₹${limit} or more`;
  }
  const sorted = [...draft[ticket.groups]].sort((a, b) => Number(a.min_people) - Number(b.min_people));
  sorted.forEach((row, index) => {
    const people = Number(row.min_people);
    const price = Number(row.price);
    let error = '';
    if (!Number.isInteger(people) || people < MIN_GROUP_PEOPLE || people > MAX_GROUP_PEOPLE) error = `People must be ${MIN_GROUP_PEOPLE} to ${MAX_GROUP_PEOPLE}`;
    else if (index > 0 && Number(sorted[index - 1].min_people) === people) error = `There is already a price for ${people} people`;
    else if (row.price.trim() === '' || !(price > 0)) error = 'Enter a price';
    else if (price > limit) error = `Must be ₹${limit} or less, the price for fewer people`;
    else limit = price;
    if (error) errors[`${ticket.key}-${row.id}`] = error;
  });
  return errors;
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
  const passError = priceError(draft.pass_price);
  if (passError) errors.pass_price = passError;
  const stayError = priceError(draft.accommodation_price);
  if (stayError) errors.accommodation_price = stayError;
  for (const ticket of TICKETS) Object.assign(errors, ticketErrors(draft, ticket));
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
    pass_price: Number(draft.pass_price),
    accommodation_price: Number(draft.accommodation_price),
    actual_price: Number(draft.actual_price) || 0,
    group_prices: groupPayload(draft.group_prices),
    pass_only_actual_price: Number(draft.pass_only_actual_price) || 0,
    pass_only_group_prices: groupPayload(draft.pass_only_group_prices),
    passes_on_sale: draft.passes_on_sale,
    accommodation_on_sale: draft.accommodation_on_sale,
    event_day_entry: draft.event_day_entry,
    tickets_on_dashboard: draft.tickets_on_dashboard,
    allow_reentry: draft.allow_reentry,
    checkout_hold_minutes: Number(draft.checkout_hold_minutes),
    test_window: draft.test_enabled
      ? { day: draft.test_day, opens_at: istInputToIso(draft.test_opens), closes_at: istInputToIso(draft.test_closes) }
      : null
  };
};

export const draftWarnings = (draft: ConfigDraft): string[] => {
  const warnings: string[] = [];
  if (draft.passes_on_sale && Number(draft.pass_price) === 0) {
    warnings.push('Passes are on sale but the pass price is ₹0, so nobody can buy one.');
  }
  if (draft.passes_on_sale && !draft.days.some((day) => day.opens && day.closes)) {
    warnings.push('Passes are on sale but no fest day windows are set, so the gate cannot admit anyone.');
  }
  if (draft.tickets_on_dashboard && draft.days.some((day) => !day.opens || !day.closes)) {
    warnings.push('Tickets are shown on the dashboard but not every fest day has its times set. The gate refuses everyone on a day without times.');
  }
  if (draft.passes_on_sale && !draft.accommodation_on_sale) {
    warnings.push(`Accommodation is off: the website sells the pass alone for ₹${discountedPrice(draft, false)}, without a bed and food.`);
  }
  if (draft.accommodation_on_sale && Number(draft.accommodation_price) === 0) {
    warnings.push('Accommodation is on sale but its price is ₹0, so nobody can buy it.');
  }
  if (draft.accommodation_on_sale && !draft.passes_on_sale) {
    warnings.push('Passes are off sale, so accommodation can only be booked with an event registration.');
  }
  return warnings;
};
