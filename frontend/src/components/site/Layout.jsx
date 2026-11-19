export const PageHeader = ({ eyebrow, title, intro, testid }) => (
  <div className="mx-auto max-w-[1240px] px-5 pt-14 pb-10 sm:px-10 md:pt-20 fade-up">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl" data-testid={testid}>
      {title}
    </h1>
    {intro && <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-muted md:text-lg">{intro}</p>}
  </div>
);

export const Container = ({ children, className = "" }) => (
  <div className={`mx-auto max-w-[1240px] px-5 sm:px-10 ${className}`}>{children}</div>
);

export const Callout = ({ children, tone = "clay", testid, title }) => {
  const tones = {
    clay: "border-clay bg-clay-light/60",
    ink: "border-ink bg-paper-deep",
    sage: "border-sage bg-sage-light",
  };
  return (
    <aside className={`rounded-r-lg border-l-4 p-5 sm:p-6 ${tones[tone]}`} data-testid={testid}>
      {title && <p className="font-sans text-[15px] font-semibold text-ink">{title}</p>}
      <div className={`text-[15px] leading-relaxed text-ink/90 ${title ? "mt-2" : ""}`}>{children}</div>
    </aside>
  );
};

export const Field = ({ label, htmlFor, hint, children, optional }) => (
  <div className="space-y-2">
    <label htmlFor={htmlFor} className="block text-[15px] font-medium text-ink">
      {label} {optional && <span className="font-normal text-slate-muted">(optional)</span>}
    </label>
    {hint && <p id={`${htmlFor}-hint`} className="text-sm leading-relaxed text-slate-muted">{hint}</p>}
    {children}
  </div>
);

export const FormSection = ({ number, title, children, description, id }) => (
  <section id={id} className="scroll-mt-36 grid gap-6 border-t border-line py-10 md:grid-cols-[220px_minmax(0,1fr)] md:gap-12">
    <div>
      <p className="font-serif text-3xl text-clay/80">{number}</p>
      <h2 className="mt-1 font-sans text-base font-semibold md:text-lg">{title}</h2>
      {description && <p className="mt-2 text-sm leading-relaxed text-slate-muted">{description}</p>}
    </div>
    <div className="space-y-6">{children}</div>
  </section>
);
