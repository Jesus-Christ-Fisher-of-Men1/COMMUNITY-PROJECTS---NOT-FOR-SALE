export const ChoiceGroup = ({ legend, name, options, value, onChange, hint, columns = 1, testid }) => (
  <fieldset className="space-y-3" data-testid={testid}>
    <legend className="text-[15px] font-medium text-ink">{legend}</legend>
    {hint && <p className="text-sm text-slate-muted">{hint}</p>}
    <div className={`grid gap-2 ${columns === 2 ? "sm:grid-cols-2" : columns === 3 ? "sm:grid-cols-3" : ""}`}>
      {options.map((o) => {
        const checked = value === o.value;
        return (
          <label
            key={o.value}
            className={`flex cursor-pointer items-start gap-3 rounded-md border px-4 py-3 text-[15px] transition-colors ${
              checked ? "border-clay bg-clay-light/70" : "border-line bg-white/50 hover:border-ink/30"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={checked}
              onChange={() => onChange(o.value)}
              className="mt-1 accent-[#a74e35]"
              data-testid={`${testid}-${o.value}`}
            />
            <span>
              {o.label}
              {o.hint && <span className="block text-sm text-slate-muted">{o.hint}</span>}
            </span>
          </label>
        );
      })}
    </div>
  </fieldset>
);

export const CheckRow = ({ checked, onChange, children, testid, id }) => (
  <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[15px] leading-relaxed">
    <input
      id={id}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-1.5 h-4 w-4 shrink-0 accent-[#a74e35]"
      data-testid={testid}
    />
    <span>{children}</span>
  </label>
);
