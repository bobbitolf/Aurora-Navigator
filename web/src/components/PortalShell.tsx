import { type ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import clsx from "clsx";
import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

export function PortalShell({
  brand,
  nav,
  badge,
}: {
  brand: { title: string; subtitle: string };
  nav: NavItem[];
  badge?: ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/5 bg-arcticNight/40 px-4 py-6 backdrop-blur-xl md:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-aurora-green to-aurora-blue text-midnight shadow-glow">
            <span className="font-display text-lg font-bold">P</span>
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-base font-bold leading-tight">
              {brand.title}
            </div>
            <div className="truncate text-[10px] uppercase tracking-widest text-frost">
              {brand.subtitle}
            </div>
          </div>
        </div>

        {badge ? <div className="mb-4 px-1">{badge}</div> : null}

        <nav className="flex flex-col gap-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx("nav-link", isActive && "nav-link-active")
              }
            >
              <span className="opacity-80">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto pt-6">
          <div className="glass-card p-3">
            <div className="truncate text-sm font-semibold">
              {user?.fullName ?? user?.email}
            </div>
            <div className="truncate text-xs text-frost">{user?.email}</div>
            <div className="mt-1 text-[10px] uppercase tracking-widest text-aurora-green">
              {user?.role}
            </div>
            <button
              onClick={onLogout}
              className="btn-secondary mt-3 w-full !py-1.5 text-xs"
            >
              <LogOut size={14} />
              Log out
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <div className="flex items-center justify-between border-b border-white/5 bg-arcticNight/60 px-4 py-3 backdrop-blur-xl md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-aurora-green to-aurora-blue text-midnight">
              <span className="font-display text-sm font-bold">P</span>
            </div>
            <div className="font-display text-sm font-semibold">
              {brand.title}
            </div>
          </div>
          <button onClick={onLogout} className="btn-secondary !px-2 !py-1">
            <LogOut size={14} />
          </button>
        </div>

        {/* Mobile nav scroller */}
        <div className="flex gap-2 overflow-x-auto border-b border-white/5 px-4 py-2 md:hidden">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  "flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-frost",
                  isActive && "border-aurora-green bg-aurora-green/10 text-aurora-green",
                )
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="flex-1 overflow-x-hidden px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
