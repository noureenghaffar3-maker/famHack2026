import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";
import { homeFor } from "../utils/format";
import Icon from "./Icon";

const linkClass = ({ isActive }) =>
  `inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
    isActive
      ? "bg-sahulat-green/10 text-sahulat-greenDark"
      : "text-slate-600 hover:bg-slate-100 hover:text-sahulat-ink"
  }`;

function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="Sahulat home">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sahulat-greenDark text-white">
        <Icon name="sparkles" size={22} strokeWidth={2} />
      </span>
      <span className="leading-tight">
        <span className="block font-display text-lg font-extrabold tracking-tight text-sahulat-ink">
          Sahulat
        </span>
        <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Everyday services
        </span>
      </span>
    </Link>
  );
}

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return undefined;
    }
    let active = true;
    const load = async () => {
      try {
        const { data } = await api.get("/notifications/unread-count");
        if (active) setUnread(data.unread);
      } catch {
        /* ignore */
      }
    };
    load();
    const id = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [user]);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  const links = (
    <>
      <NavLink to="/" className={linkClass} end onClick={() => setOpen(false)}>
        Home
      </NavLink>
      <NavLink to="/track" className={linkClass} onClick={() => setOpen(false)}>
        Track
      </NavLink>
      {user?.role === "customer" && (
        <>
          <NavLink to="/customer" className={linkClass} onClick={() => setOpen(false)}>
            Dashboard
          </NavLink>
          <NavLink to="/book" className={linkClass} onClick={() => setOpen(false)}>
            Book Service
          </NavLink>
          <NavLink to="/wallet" className={linkClass} onClick={() => setOpen(false)}>
            Wallet
          </NavLink>
        </>
      )}
      {user?.role === "provider" && (
        <NavLink to="/provider" className={linkClass} onClick={() => setOpen(false)}>
          Provider
        </NavLink>
      )}
      {user?.role === "admin" && (
        <>
          <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>
            Admin
          </NavLink>
          <NavLink to="/admin/providers" className={linkClass} onClick={() => setOpen(false)}>
            Applications
          </NavLink>
        </>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-900/5 bg-white/75 backdrop-blur-xl supports-[backdrop-filter]:bg-white/65">
      <div className="container-page flex h-16 items-center justify-between gap-3 sm:h-[72px]">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links}
        </nav>

        <div className="flex items-center gap-1.5">
          {user && (
            <Link to="/notifications" className="icon-btn relative" aria-label="Notifications">
              <Icon name="bell" size={20} />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to={homeFor(user.role)}
                className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/80 py-1 pl-1 pr-3 transition hover:border-sahulat-green/30 hover:shadow-sm"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-sahulat-greenDark text-xs font-bold text-white">
                  {initials(user.name)}
                </span>
                <span className="leading-tight">
                  <span className="block max-w-[120px] truncate text-sm font-semibold text-sahulat-ink">
                    {user.name}
                  </span>
                  <span className="block text-[10px] font-bold uppercase tracking-wide text-sahulat-green">
                    {user.role}
                  </span>
                </span>
              </Link>
              <button onClick={handleLogout} className="icon-btn" aria-label="Logout">
                <Icon name="logout" size={19} />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-outline btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn-primary btn-sm">
                Get started
              </Link>
            </div>
          )}

          <button
            className="icon-btn lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            <Icon name={open ? "close" : "menu"} size={22} />
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-900/5 bg-white/95 backdrop-blur-xl lg:hidden">
          <div className="container-page flex flex-col gap-1 py-3" onClick={() => setOpen(false)}>
            {links}
            <div className="mt-2 border-t border-slate-100 pt-3">
              {user ? (
                <button onClick={handleLogout} className="btn-outline w-full">
                  <Icon name="logout" size={18} />
                  Logout
                </button>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" className="btn-outline flex-1">
                    Login
                  </Link>
                  <Link to="/register" className="btn-primary flex-1">
                    Get started
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
