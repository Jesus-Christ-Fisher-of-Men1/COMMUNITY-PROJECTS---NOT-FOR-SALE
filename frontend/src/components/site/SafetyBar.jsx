import { Phone, LogOut } from "lucide-react";

export const quickExit = () => {
  window.open("https://weather.com", "_self");
  window.location.replace("https://www.google.com/search?q=weather");
};

export const SafetyBar = () => (
  <div className="bg-ink text-paper" role="region" aria-label="Emergency notice">
    <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-5 py-2 sm:px-10">
      <p className="flex items-center gap-2 text-[13px] leading-snug" data-testid="safety-bar-text">
        <Phone className="h-3.5 w-3.5 shrink-0 text-[#e9b6a5]" aria-hidden="true" />
        <span>
          In immediate danger? <a href="tel:911" className="font-semibold underline underline-offset-2" data-testid="safety-bar-call-911">Call 911 now.</a>
          <span className="hidden sm:inline text-paper/70"> This website does not send emergency help.</span>
        </span>
      </p>
      <button
        type="button"
        onClick={quickExit}
        data-testid="quick-exit-button"
        className="flex shrink-0 items-center gap-1.5 rounded-full bg-clay px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-clay-dark"
        aria-label="Quick exit: leave this site now"
      >
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Quick exit
      </button>
    </div>
  </div>
);
