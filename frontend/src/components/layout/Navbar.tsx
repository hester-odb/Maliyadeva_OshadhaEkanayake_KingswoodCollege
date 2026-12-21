import React, { useEffect, useState } from "react";
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  Snowflake,
  Sprout,
  Store,
  UserCircle2,
  X,
} from "lucide-react";
import { ConnectionMode, httpClient } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { Badge } from "../ui/Badge";

export type AppPage = "home" | "marketplace" | "prices" | "storage" | "dashboard" | "auth";

interface NavbarProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
}

const NAV_ITEMS: { id: AppPage; label: string; icon: React.ReactNode }[] = [
  { id: "home", label: "Overview", icon: <Sprout className="h-4 w-4" /> },
  { id: "prices", label: "DEC Prices & Optimizer", icon: <BarChart3 className="h-4 w-4" /> },
  { id: "marketplace", label: "Harvest Market", icon: <Store className="h-4 w-4" /> },
  { id: "storage", label: "Cold-Storage Hub", icon: <Snowflake className="h-4 w-4" /> },
];

export const Navbar: React.FC<NavbarProps> = ({ activePage, onNavigate }) => {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>(
    httpClient.getConnectionMode()
  );

  useEffect(() => httpClient.subscribeConnectionMode(setConnectionMode), []);

  const go = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => go("home")}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-paddy-600 text-white shadow-sm">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-900">
              GoviLink
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Sri Lanka Agri-Chain
            </span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-paddy-50 text-paddy-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
          {user && (
            <button
              type="button"
              onClick={() => go("dashboard")}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                activePage === "dashboard"
                  ? "bg-paddy-50 text-paddy-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Workspace
            </button>
          )}
        </nav>

        {/* Auth Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Badge
            variant={connectionMode === "live" ? "green" : "amber"}
            className="hidden lg:inline-flex"
          >
            {connectionMode === "live" ? "SQLite API Live" : "Local Offline Mode"}
          </Badge>
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                <UserCircle2 className="h-4 w-4 text-paddy-600" />
                <div className="text-left">
                  <p className="max-w-[140px] truncate text-xs font-bold text-slate-800">
                    {user.full_name}
                  </p>
                  <Badge variant="green" className="mt-0.5 text-[10px]">
                    {user.role.replace("_", " ")}
                  </Badge>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  go("home");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => go("auth")}
              className="rounded-xl bg-paddy-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-paddy-700"
            >
              Sign in / Register
            </button>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="rounded-xl border border-slate-200 p-2 text-slate-600 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  activePage === item.id
                    ? "bg-paddy-50 text-paddy-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
            {user && (
              <button
                type="button"
                onClick={() => go("dashboard")}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  activePage === "dashboard"
                    ? "bg-paddy-50 text-paddy-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                My Workspace
              </button>
            )}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">{user.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {user.role.replace("_", " ")} • {user.district}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    go("home");
                  }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => go("auth")}
                className="w-full rounded-xl bg-paddy-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Sign in / Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
