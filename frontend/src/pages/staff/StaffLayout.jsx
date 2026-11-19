import { Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Inbox, HandHeart, ScrollText, Users, BookOpen, UserCog, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ORG_NAME, ROLE_LABELS } from "@/lib/labels";

const LINKS = [
  { to: "/staff", label: "Case queue", icon: Inbox, roles: ["admin", "safeguarding_lead", "reviewer"], id: "cases", end: true },
  { to: "/staff/prayer", label: "Prayer moderation", icon: HandHeart, roles: ["admin", "prayer_moderator"], id: "prayer" },
  { to: "/staff/audit", label: "Audit log", icon: ScrollText, roles: ["admin"], id: "audit" },
  { to: "/staff/team", label: "Team & roles", icon: Users, roles: ["admin"], id: "team" },
  { to: "/staff/scripture", label: "Scripture list", icon: BookOpen, roles: ["admin"], id: "scripture" },
  { to: "/staff/account", label: "My account", icon: UserCog, roles: ["admin", "safeguarding_lead", "reviewer", "prayer_moderator"], id: "account" },
];

export const RoleGate = ({ roles, children }) => {
  const { user } = useAuth();
  if (!roles.includes(user.role)) return <p className="p-10 text-slate-muted" data-testid="staff-forbidden">Your role does not have access to this area.</p>;
  return children;
};

export default function StaffLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (user === null) return <div className="p-10 text-slate-muted" data-testid="staff-loading">Checking your session…</div>;
  if (!user) return <Navigate to="/staff/login" replace />;
  const links = LINKS.filter((l) => l.roles.includes(user.role));

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="bg-ink text-paper lg:sticky lg:top-0 lg:h-screen lg:overflow-auto">
        <div className="flex h-full flex-col gap-6 p-5">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] text-paper/80">{ORG_NAME}</p>
            <p className="mt-1 font-serif text-lg italic">{user.role === "prayer_moderator" ? "Prayer moderation" : user.role === "admin" ? "Admin dashboard" : "Reviewer dashboard"}</p>
          </div>
          <nav aria-label="Staff" className="flex flex-wrap gap-1 lg:flex-col">
            {links.map(({ to, label, icon: Icon, id, end }) => (
              <NavLink key={to} to={to} end={end} data-testid={`staff-nav-${id}`}
                className={({ isActive }) => `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors ${isActive ? "bg-paper/15 text-white" : "text-paper/75 hover:bg-paper/10"}`}>
                <Icon className="h-4 w-4" /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto border-t border-paper/15 pt-4 text-sm">
            <p className="font-medium" data-testid="staff-user-name">{user.name}</p>
            <p className="text-paper/60" data-testid="staff-user-role">{ROLE_LABELS[user.role]}</p>
            <button onClick={async () => { await logout(); nav("/staff/login"); }} className="mt-3 flex items-center gap-2 text-paper/80 hover:text-white" data-testid="staff-logout-button">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 bg-paper px-5 py-8 sm:px-10">
        <Outlet />
      </main>
    </div>
  );
}
