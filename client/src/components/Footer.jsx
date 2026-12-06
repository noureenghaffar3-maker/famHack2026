import { Link } from "react-router-dom";
import Icon from "./Icon";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { to: "/track", label: "Track a booking" },
      { to: "/book", label: "Book a service" },
      { to: "/customer", label: "Customer dashboard" },
    ],
  },
  {
    title: "Providers",
    links: [
      { to: "/register", label: "Become a provider" },
      { to: "/provider/apply", label: "Submit documents" },
      { to: "/provider", label: "Provider dashboard" },
    ],
  },
  {
    title: "Account",
    links: [
      { to: "/login", label: "Login" },
      { to: "/register", label: "Create account" },
      { to: "/admin-register", label: "Admin invite" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-900/5 bg-white/70 backdrop-blur">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sahulat-greenDark text-white">
              <Icon name="sparkles" size={22} strokeWidth={2} />
            </span>
            <span className="font-display text-lg font-extrabold text-sahulat-ink">Sahulat</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-500">
            Book trusted home, health, bills and education services across Karachi. Track every job
            live and pay safely from your wallet.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="badge bg-sahulat-green/10 text-sahulat-greenDark">
              <Icon name="shield" size={13} /> Secure JWT
            </span>
            <span className="badge bg-sahulat-blue/10 text-sahulat-blue">
              <Icon name="wallet" size={13} /> Wallet payments
            </span>
          </div>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
              {col.title}
            </h3>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    className="text-sm font-medium text-slate-600 transition hover:text-sahulat-greenDark"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-900/5">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} Sahulat &middot; FemHack 2026 &middot; synthetic demo
            data
          </p>
          <p className="flex items-center gap-1.5">
            Built with MERN
            <span className="text-slate-300">|</span>
            <Icon name="mapPin" size={13} /> Karachi, Pakistan
          </p>
        </div>
      </div>
    </footer>
  );
}
