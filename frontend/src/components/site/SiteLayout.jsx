import { Link, Outlet } from "react-router-dom";
import { SafetyBar } from "@/components/site/SafetyBar";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ORG_NAME } from "@/lib/labels";

const SiteFooter = () => (
  <footer className="mt-24 border-t border-line bg-paper-deep">
    <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 sm:px-10 md:grid-cols-[1.4fr_1fr_1fr]">
      <div>
        <p className="text-[12px] font-bold tracking-[0.16em]">{ORG_NAME}</p>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-muted" data-testid="footer-disclaimer">
          This service receives concerns and passes them to trained people for review. It is not a court, an emergency
          service, or a law-enforcement agency. A submission is not proof, and nothing here is published.
        </p>
        <p className="mt-4 inline-block rounded-full border border-clay/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-clay" data-testid="footer-prelaunch-badge">
          Pre-launch · policies under legal &amp; safeguarding review
        </p>
      </div>
      <div className="flex flex-col gap-2 text-sm">
        <p className="eyebrow mb-1">Get help</p>
        <Link to="/emergency" className="hover:text-clay" data-testid="footer-emergency-link">Emergency Help</Link>
        <Link to="/resources" className="hover:text-clay" data-testid="footer-resources-link">Resources</Link>
        <Link to="/accessibility" className="hover:text-clay" data-testid="footer-accessibility-link">Accessibility Help</Link>
      </div>
      <div className="flex flex-col gap-2 text-sm">
        <p className="eyebrow mb-1">Already filed?</p>
        <Link to="/status" className="hover:text-clay" data-testid="footer-status-link">Check a case status</Link>
        <Link to="/staff/login" className="text-slate-muted hover:text-clay" data-testid="footer-staff-link">Staff sign-in</Link>
      </div>
    </div>
  </footer>
);

export default function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link" data-testid="skip-to-content-link">Skip to main content</a>
      <div className="sticky top-0 z-40">
        <SafetyBar />
        <SiteHeader />
      </div>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
