type NavSearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
};

export function NavSearchField({
  value,
  onChange,
  placeholder = "Search properties",
  className = "",
  inputClassName = "",
}: NavSearchFieldProps) {
  return (
    <div
      className={[
        "flex h-11 items-center gap-2 overflow-hidden rounded-full border border-slate-200 bg-white pl-4 pr-1.5 shadow-sm",
        "ring-1 ring-slate-100 transition-all duration-300",
        "focus-within:border-brand-600/40 focus-within:shadow-md focus-within:ring-2 focus-within:ring-brand-600/12",
        className,
      ].join(" ")}
    >
      <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-slate-400" aria-hidden="true">
        <path
          d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="M16.5 16.5 21 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={[
          "min-w-0 flex-1 bg-transparent text-[0.95rem] text-slate-800 placeholder:text-slate-400",
          "focus:outline-none",
          inputClassName,
        ].join(" ")}
      />
      <button
        type="submit"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-900 text-white shadow-sm transition-all duration-300 hover:bg-brand-800 hover:shadow-md active:scale-95"
        aria-label="Submit search"
      >
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
          <path
            d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M16.5 16.5 21 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
