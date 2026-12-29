import React from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import { ACCOMMODATION_LABEL, PASS_LABEL } from '@/lib/festConstants';
import { formatINR } from '@/lib/festFormat';
import { MAX_GROUP_PEOPLE, MIN_GROUP_PEOPLE, TICKETS, discountedPrice, nextGroupPrice, type ConfigDraft, type DraftErrors, type GroupPriceDraft, type TicketFields } from './configDraft';
import { StatusPill } from '../StatusPill';
import { festGhostButton, festInput, festLabel, festMuted } from '../styles';

interface PricingEditorProps {
  value: ConfigDraft;
  errors: DraftErrors;
  dark: boolean;
  disabled: boolean;
  onChange: (value: Partial<ConfigDraft>) => void;
}

function PriceField({ label, hint, value, error, dark, disabled, optional = false, onChange }: { label: string; hint: string; value: string; error?: string; dark: boolean; disabled: boolean; optional?: boolean; onChange: (value: string) => void }) {
  return (
    <div>
      <label className={`${festLabel} ${optional ? '' : 'needed'}`}>{label}</label>
      <div className="relative">
        <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold ${festMuted(dark)}`}>₹</span>
        <input
          aria-required={!optional}
          aria-label={label}
          type="number"
          min={0}
          max={100000}
          step="1"
          inputMode="decimal"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className={festInput(dark, { invalid: Boolean(error), icon: true })}
        />
      </div>
      {error ? <p className="text-xs font-semibold text-rose-500 mt-1">{error}</p> : <p className={`text-xs mt-1 ${festMuted(dark)}`}>{hint}</p>}
    </div>
  );
}

interface GroupPricesProps {
  idPrefix: string;
  rows: GroupPriceDraft[];
  single: number;
  errors: DraftErrors;
  dark: boolean;
  disabled: boolean;
  onChange: (rows: GroupPriceDraft[]) => void;
}

function GroupPrices({ idPrefix, rows, single, errors, dark, disabled, onChange }: GroupPricesProps) {
  const patch = (id: number, update: Partial<GroupPriceDraft>) => onChange(rows.map((row) => (row.id === id ? { ...row, ...update } : row)));
  return (
    <div>
      <h4 className="text-sm font-semibold">Group prices</h4>
      <p className={`mt-0.5 text-xs ${festMuted(dark)}`}>
        When one person pays for {MIN_GROUP_PEOPLE} to {MAX_GROUP_PEOPLE} people. Each price counts from that many people up to the next row.
      </p>
      {rows.length > 0 && (
        <ul className="mt-3 space-y-3">
          {rows.map((row) => {
            const people = Number(row.min_people);
            const price = Number(row.price);
            const error = errors[`${idPrefix}-${row.id}`];
            return (
              <li key={row.id}>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-3 sm:max-w-xl">
                  <div>
                    <label htmlFor={`${idPrefix}-people-${row.id}`} className={festLabel}>From how many people</label>
                    <input
                      id={`${idPrefix}-people-${row.id}`}
                      type="number"
                      min={MIN_GROUP_PEOPLE}
                      max={MAX_GROUP_PEOPLE}
                      value={row.min_people}
                      disabled={disabled}
                      onChange={(event) => patch(row.id, { min_people: event.target.value })}
                      className={festInput(dark, { invalid: Boolean(error) })}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${idPrefix}-price-${row.id}`} className={festLabel}>Price per person (₹)</label>
                    <input
                      id={`${idPrefix}-price-${row.id}`}
                      type="number"
                      min={1}
                      max={100000}
                      value={row.price}
                      disabled={disabled}
                      onChange={(event) => patch(row.id, { price: event.target.value })}
                      className={festInput(dark, { invalid: Boolean(error) })}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange(rows.filter((entry) => entry.id !== row.id))}
                    className={festGhostButton(dark)}
                    aria-label={`Remove the price for ${row.min_people} people`}
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
                {error && <p className="mt-1 text-xs font-semibold text-rose-500">{error}</p>}
                {!error && people > 0 && price > 0 && (
                  <p className={`mt-1 text-xs ${festMuted(dark)}`}>
                    {people} people pay {formatINR(people * price)} together{single > price ? `, ${formatINR(single - price)} less each` : ''}.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        disabled={disabled || rows.length >= MAX_GROUP_PEOPLE - 1}
        onClick={() => onChange([...rows, nextGroupPrice(rows)])}
        className={`${festGhostButton(dark)} mt-3`}
      >
        <FiPlus size={14} /> Add a group price
      </button>
    </div>
  );
}

function TicketPricing({ ticket, value, errors, dark, disabled, onChange }: PricingEditorProps & { ticket: TicketFields }) {
  const single = discountedPrice(value, ticket.accommodation);
  return (
    <div className="space-y-4 border-t border-line pt-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold">{ticket.accommodation ? 'With accommodation and food' : 'Pass only'}</h3>
        {value.accommodation_on_sale === ticket.accommodation && <StatusPill tone="emerald" label="Used now" />}
      </div>
      <p className="text-sm">
        Discounted price: <strong className="tabular-nums">{formatINR(single)}</strong> per person.
      </p>
      <div className="sm:max-w-xs">
        <PriceField
          label="Actual price"
          hint="Shown crossed out on the website. Leave empty to hide it."
          value={value[ticket.actual]}
          error={errors[ticket.actual]}
          dark={dark}
          disabled={disabled}
          optional
          onChange={(price) => onChange({ [ticket.actual]: price })}
        />
      </div>
      <GroupPrices
        idPrefix={ticket.key}
        rows={value[ticket.groups]}
        single={single}
        errors={errors}
        dark={dark}
        disabled={disabled}
        onChange={(rows) => onChange({ [ticket.groups]: rows })}
      />
    </div>
  );
}

export default function PricingEditor(props: PricingEditorProps) {
  const { value, errors, dark, disabled, onChange } = props;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PriceField
          label={PASS_LABEL}
          hint="The only pass. It covers all three days."
          value={value.pass_price}
          error={errors.pass_price}
          dark={dark}
          disabled={disabled}
          onChange={(pass_price) => onChange({ pass_price })}
        />
        <PriceField
          label={`${ACCOMMODATION_LABEL} and food`}
          hint="Added to the pass price while accommodation is on."
          value={value.accommodation_price}
          error={errors.accommodation_price}
          dark={dark}
          disabled={disabled}
          onChange={(accommodation_price) => onChange({ accommodation_price })}
        />
      </div>
      {TICKETS.map((ticket) => (
        <TicketPricing key={ticket.key} ticket={ticket} {...props} />
      ))}
    </div>
  );
}
