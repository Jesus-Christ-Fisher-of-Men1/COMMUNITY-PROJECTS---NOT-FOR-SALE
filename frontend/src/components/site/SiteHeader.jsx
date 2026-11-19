import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { ORG_NAME } from "@/lib/labels";

export const NAV = [
  { to: "/", label: "Home", id: "home" },
  { to: "/report", label: "Submit a Report", id: "report" },
  { to: "/confessions", label: "Confessions", id: "confessions" },
  { to: "/resources", label: "Resources", id: "resources" },
  { to: "/prayer", label: "Prayer Requests", id: "prayer" },
  { to: "/about", label: "About", id: "about" },
  { to: "/accessibility", label: "Accessibility Help", id: "accessibility" },
];

const linkCls = ({ isActive }) =>
  `text-[13.5px] font-medium transition-colors hover:text-clay ${isActive ? "text-clay" : "text-ink/80"}`;

const Brand = () => (
  <Link to="/" className="group flex flex-col leading-none" data-testid="site-brand-link">
    <span className="text-[12px] font-bold tracking-[0.16em] text-ink">{ORG_NAME}</span>
    <span className="mt-1 font-serif text-[15px] italic text-slate-muted group-hover:text-clay">Community concerns &amp; support</span>
  </Link>
);

const EmergencyLink = ({ onClick }) => (
  <Link
    to="/emergency"
    onClick={onClick}
    data-testid="nav-emergency-link"
    className="whitespace-nowrap rounded-full border border-clay px-3 py-1.5 text-[12.5px] font-semibold text-clay transition-colors hover:bg-clay hover:text-white"
  >
    Emergency Help
  </Link>
);

export const SiteHeader = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-5 py-4 sm:px-10">
        <Brand />
        <nav aria-label="Main" className="hidden items-center gap-5 xl:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} className={linkCls} data-testid={`nav-${n.id}-link`}>
              {n.label}
            </NavLink>
          ))}
          <EmergencyLink />
        </nav>
        <div className="flex items-center gap-3 xl:hidden">
          <EmergencyLink />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button className="rounded-md border border-line p-2" aria-label="Open menu" data-testid="mobile-menu-button">
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-paper">
              <SheetTitle className="font-serif text-lg">Menu</SheetTitle>
              <nav aria-label="Mobile" className="mt-6 flex flex-col gap-4">
                {NAV.map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.to === "/"} onClick={() => setOpen(false)} className={linkCls} data-testid={`mobile-nav-${n.id}-link`}>
                    {n.label}
                  </NavLink>
                ))}
                <NavLink to="/status" onClick={() => setOpen(false)} className={linkCls} data-testid="mobile-nav-status-link">Check a case status</NavLink>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};
