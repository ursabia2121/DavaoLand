import {
  formatPesoShort,
  RENT_MONTHLY_MAX,
  RENT_MONTHLY_MIN,
  SALE_PRICE_MAX,
  SALE_PRICE_MIN,
  type MinCountFilter,
} from "../../lib/listingFilters";

type Accent = "blue" | "violet";

const accentClasses: Record<
  Accent,
  { active: string; button: string; ring: string; apply: string }
> = {
  blue: {
    active: "bg-brand-50 text-brand-900 ring-1 ring-brand-600/20",
    button: "bg-brand-900 hover:bg-brand-800",
    ring: "accent-brand-700",
    apply: "bg-brand-900 hover:bg-brand-800",
  },
  violet: {
    active: "bg-accent-100 text-brand-900 ring-1 ring-accent-500/30",
    button: "bg-brand-900 hover:bg-brand-800",
    ring: "accent-brand-700",
    apply: "bg-brand-900 hover:bg-brand-800",
  },
};

const BED_OPTIONS: { label: string; value: MinCountFilter }[] = [
  { label: "Any", value: null },
  { label: "1+", value: 1 },
  { label: "2+", value: 2 },
  { label: "3+", value: 3 },
  { label: "4+", value: 4 },
  { label: "5+", value: 5 },
];

const BATH_OPTIONS: { label: string; value: MinCountFilter }[] = [
  { label: "Any", value: null },
  { label: "1+", value: 1 },
  { label: "2+", value: 2 },
  { label: "3+", value: 3 },
  { label: "4+", value: 4 },
];

type PriceMenuProps = {
  accent: Accent;
  label: string;
  min: number;
  max: number;
  absMin: number;
  absMax: number;
  onMinChange: (v: number) => void;
  onMaxChange: (v: number) => void;
  onApply: () => void;
};

export function PriceRangeFilterMenu({
  accent,
  label,
  min,
  max,
  absMin,
  absMax,
  onMinChange,
  onMaxChange,
  onApply,
}: PriceMenuProps) {
  const a = accentClasses[accent];
  const safeMin = Math.min(min, max);
  const safeMax = Math.max(min, max);

  return (
    <div>
      <div className="text-sm font-semibold text-slate-800">{label}</div>
      <p className="mt-1 text-xs text-slate-500">
        {formatPesoShort(safeMin)} – {formatPesoShort(safeMax)}
      </p>
      <div className="mt-4 space-y-4">
        <div>
          <label className="mb-1 flex justify-between text-xs font-medium text-slate-600">
            <span>Minimum</span>
            <span>{formatPesoShort(safeMin)}</span>
          </label>
          <input
            type="range"
            min={absMin}
            max={absMax}
            step={accent === "blue" ? 50_000 : 500}
            value={safeMin}
            onChange={(e) => onMinChange(Number(e.target.value))}
            className={`w-full ${a.ring}`}
          />
        </div>
        <div>
          <label className="mb-1 flex justify-between text-xs font-medium text-slate-600">
            <span>Maximum</span>
            <span>{formatPesoShort(safeMax)}</span>
          </label>
          <input
            type="range"
            min={absMin}
            max={absMax}
            step={accent === "blue" ? 50_000 : 500}
            value={safeMax}
            onChange={(e) => onMaxChange(Number(e.target.value))}
            className={`w-full ${a.ring}`}
          />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <input
          type="number"
          min={absMin}
          max={absMax}
          value={safeMin}
          onChange={(e) => onMinChange(Number(e.target.value) || absMin)}
          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
          aria-label="Minimum price"
        />
        <input
          type="number"
          min={absMin}
          max={absMax}
          value={safeMax}
          onChange={(e) => onMaxChange(Number(e.target.value) || absMax)}
          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
          aria-label="Maximum price"
        />
      </div>
      <button
        type="button"
        onClick={onApply}
        className={`mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${a.apply}`}
      >
        Apply
      </button>
    </div>
  );
}

export function SalePriceFilterMenu(props: Omit<PriceMenuProps, "label" | "absMin" | "absMax">) {
  return (
    <PriceRangeFilterMenu
      {...props}
      label="List price range"
      absMin={SALE_PRICE_MIN}
      absMax={SALE_PRICE_MAX}
    />
  );
}

export function RentMonthlyFilterMenu(props: Omit<PriceMenuProps, "label" | "absMin" | "absMax">) {
  return (
    <PriceRangeFilterMenu
      {...props}
      label="Monthly rent range"
      absMin={RENT_MONTHLY_MIN}
      absMax={RENT_MONTHLY_MAX}
    />
  );
}

type BedsBathsProps = {
  accent: Accent;
  minBedrooms: MinCountFilter;
  minBathrooms: MinCountFilter;
  onBedrooms: (v: MinCountFilter) => void;
  onBathrooms: (v: MinCountFilter) => void;
  onApply: () => void;
};

export function BedsBathsFilterMenu({
  accent,
  minBedrooms,
  minBathrooms,
  onBedrooms,
  onBathrooms,
  onApply,
}: BedsBathsProps) {
  const a = accentClasses[accent];

  function chipClass(selected: boolean) {
    return [
      "rounded-lg border border-slate-200 px-2 py-2 text-slate-800 hover:bg-slate-50",
      selected ? a.active : "bg-white",
    ].join(" ");
  }

  return (
    <div>
      <div className="text-sm font-semibold text-slate-800">Number of bedrooms</div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold sm:grid-cols-6">
        {BED_OPTIONS.map((opt) => (
          <button
            key={`bed-${opt.label}`}
            type="button"
            className={chipClass(minBedrooms === opt.value)}
            onClick={() => onBedrooms(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="mt-4 text-sm font-semibold text-slate-800">Number of bathrooms</div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold sm:grid-cols-5">
        {BATH_OPTIONS.map((opt) => (
          <button
            key={`bath-${opt.label}`}
            type="button"
            className={chipClass(minBathrooms === opt.value)}
            onClick={() => onBathrooms(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onApply}
        className={`mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${a.apply}`}
      >
        Apply
      </button>
    </div>
  );
}

type PropertyTypeMenuProps = {
  accent: Accent;
  types: readonly string[];
  selected: Set<string>;
  onToggle: (type: string) => void;
  onDeselectAll: () => void;
  onApply: () => void;
};

export function PropertyTypeFilterMenu({
  accent,
  types,
  selected,
  onToggle,
  onDeselectAll,
  onApply,
}: PropertyTypeMenuProps) {
  const a = accentClasses[accent];

  return (
    <div>
      <div className="text-sm font-semibold text-slate-800">Property type</div>
      <button
        type="button"
        className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:underline"
        onClick={onDeselectAll}
      >
        {selected.size === 0 ? "Showing all types" : "Clear selection (show all)"}
      </button>
      <p className="mt-1 text-xs text-slate-500">Select one or more types to narrow results.</p>
      <div className="mt-3 max-h-48 space-y-2 overflow-y-auto text-sm">
        {types.map((t) => (
          <label key={t} className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={selected.has(t)}
              onChange={() => onToggle(t)}
              className={`size-4 ${a.ring}`}
            />
            <span className="text-slate-800">{t}</span>
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={onApply}
        className={`mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${a.apply}`}
      >
        Apply
      </button>
    </div>
  );
}
