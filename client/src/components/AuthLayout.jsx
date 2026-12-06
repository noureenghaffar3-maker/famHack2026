import { Link } from "react-router-dom";
import Icon from "./Icon";

const POINTS = [
  "Admin-verified providers only",
  "Live booking status tracking",
  "Secure, idempotent wallet payments",
];

export default function AuthLayout({ badge, title, subtitle, children, footer }) {
  return (
    <div className="container-page py-8 lg:py-14">
      <div className="grid overflow-hidden rounded-[2rem] border border-white/70 bg-white/75 shadow-card backdrop-blur lg:grid-cols-2">
        <div className="relative hidden flex-col bg-sahulat-ink p-10 text-white lg:flex">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25">
              <Icon name="sparkles" size={22} strokeWidth={2} />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight">Sahulat</span>
          </Link>

          <div className="relative mt-auto pt-14">
            <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight">
              Everyday services,
              <br />
              made effortless.
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/75">
              Book trusted home and health services across Karachi, track every job live, and pay
              safely from one wallet.
            </p>

            <ul className="mt-6 space-y-3">
              {POINTS.map((p) => (
                <li key={p} className="flex items-center gap-2.5 text-sm font-medium text-white/90">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-white/15">
                    <Icon name="check" size={14} strokeWidth={2.6} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>

            <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <div className="flex items-center gap-1 text-amber-300">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Icon key={i} name="star" size={14} strokeWidth={2} className="fill-amber-300" />
                ))}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                &ldquo;Booked an AC technician in minutes and tracked the whole job live.&rdquo;
              </p>
              <p className="mt-2 text-xs font-semibold text-white/60">Ayesha K. · Clifton, Karachi</p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <div className="mx-auto w-full max-w-lg">
            {badge && <span className="eyebrow">{badge}</span>}
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
              {title}
            </h1>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
