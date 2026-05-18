import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, Trophy, LogOut, Flame, Sparkles, BookOpen } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/", label: "Inicio", labelEn: "Home", icon: Home },
  { to: "/levels", label: "Niveles", labelEn: "Levels", icon: BookOpen },
  { to: "/achievements", label: "Logros", labelEn: "Achievements", icon: Trophy },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user || user === false) return null;

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        data-testid="sidebar"
        className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 w-72 bg-white border-r border-slate-200 px-6 py-8 z-30"
      >
        <NavLink to="/" className="flex items-center gap-2 mb-10" data-testid="sidebar-logo">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white">
            <Sparkles strokeWidth={2.5} size={22} />
          </div>
          <span className="font-display font-bold text-2xl tracking-tight">English Quest</span>
        </NavLink>

        <nav className="flex flex-col gap-2">
          {navItems.map((it) => {
            const Icon = it.icon;
            const active = location.pathname === it.to;
            return (
              <NavLink
                key={it.to}
                to={it.to}
                data-testid={`nav-${it.to.replace("/", "") || "home"}`}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold transition-colors ${
                  active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon strokeWidth={2.5} size={20} />
                <span>{it.label}</span>
                <span className="text-xs text-slate-400 ml-auto">{it.labelEn}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <motion.div
            whileHover={{ y: -2 }}
            className="bg-orange-50 border border-orange-100 rounded-3xl p-4"
            data-testid="streak-card"
          >
            <div className="flex items-center gap-2">
              <Flame className="text-orange-500" strokeWidth={2.5} />
              <span className="font-bold text-orange-600 text-lg">{user.streak || 0}</span>
              <span className="text-sm text-orange-500">días / day streak</span>
            </div>
          </motion.div>
          <div className="flex items-center gap-3 p-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-teal-500 text-white flex items-center justify-center font-bold">
              {(user.name || user.email)[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate" data-testid="sidebar-username">{user.name || user.email}</p>
              <p className="text-xs text-slate-500">{user.xp} XP</p>
            </div>
            <button
              onClick={logout}
              data-testid="logout-button"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-red-600"
              title="Cerrar sesión"
            >
              <LogOut size={18} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav
        data-testid="bottom-nav"
        className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-2 py-2 z-30 flex justify-around"
      >
        {navItems.map((it) => {
          const Icon = it.icon;
          const active = location.pathname === it.to;
          return (
            <NavLink
              key={it.to}
              to={it.to}
              data-testid={`mnav-${it.to.replace("/", "") || "home"}`}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl ${
                active ? "text-indigo-600" : "text-slate-500"
              }`}
            >
              <Icon strokeWidth={2.5} size={22} />
              <span className="text-[10px] font-semibold">{it.label}</span>
            </NavLink>
          );
        })}
        <button
          onClick={logout}
          data-testid="mlogout-button"
          className="flex flex-col items-center gap-1 px-4 py-2 rounded-xl text-slate-500"
        >
          <LogOut strokeWidth={2.5} size={22} />
          <span className="text-[10px] font-semibold">Salir</span>
        </button>
      </nav>
    </>
  );
}
