import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiError } from "../api/client";
import { homeFor } from "../utils/format";
import AuthLayout from "../components/AuthLayout";
import Icon from "../components/Icon";

const AREAS = [
  "Gulshan-e-Iqbal",
  "Gulistan-e-Johar",
  "North Nazimabad",
  "Saddar",
  "Clifton",
  "DHA",
  "PECHS",
  "FB Area",
  "Nazimabad",
  "Malir",
  "Korangi",
];

const ROLES = [
  { value: "customer", label: "Customer", desc: "Book services", icon: "user" },
  { value: "provider", label: "Provider", desc: "Offer services", icon: "tools" },
];

export default function Register() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      role: "customer",
      city: "Karachi",
      preferredLanguage: "English",
      area: "Gulshan-e-Iqbal",
    },
  });

  const role = watch("role");

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const user = await registerUser(values);
      navigate(role === "provider" ? "/provider/apply" : homeFor(user.role), { replace: true });
    } catch (err) {
      setServerError(apiError(err, "Unable to register"));
    }
  };

  return (
    <AuthLayout
      badge="Create account"
      title="Join Sahulat"
      subtitle="Book services as a customer, or join as a provider."
      footer={
        <p className="text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="link-subtle">
            Login
          </Link>
        </p>
      }
    >
      {serverError && (
        <div role="alert" className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <span className="label">I am a</span>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map((r) => {
              const active = role === r.value;
              return (
                <label
                  key={r.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition ${
                    active
                      ? "border-sahulat-green bg-sahulat-green/5 ring-2 ring-sahulat-green/20"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <input type="radio" value={r.value} className="sr-only" {...register("role")} />
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-xl ${
                      active ? "bg-sahulat-green text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Icon name={r.icon} size={18} />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-sm font-semibold text-sahulat-ink">{r.label}</span>
                    <span className="block text-xs text-slate-500">{r.desc}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">
              Full name
            </label>
            <input
              id="name"
              className="input"
              placeholder="Ayesha Khan"
              autoComplete="name"
              {...register("name", { required: "Name is required" })}
            />
            {errors.name && <p className="error">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="phone">
              Phone
            </label>
            <input
              id="phone"
              className="input"
              placeholder="03XX-XXXXXXX"
              autoComplete="tel"
              {...register("phone")}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="input"
            placeholder="you@example.pk"
            autoComplete="email"
            {...register("email", { required: "Email is required" })}
          />
          {errors.email && <p className="error">{errors.email.message}</p>}
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              className="input pr-12"
              placeholder="At least 6 characters"
              autoComplete="new-password"
              {...register("password", {
                required: "Password is required",
                minLength: { value: 6, message: "Minimum 6 characters" },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              <Icon name="eye" size={18} />
            </button>
          </div>
          {errors.password && <p className="error">{errors.password.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="area">
              Area
            </label>
            <select id="area" className="input" {...register("area")}>
              {AREAS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="city">
              City
            </label>
            <select id="city" className="input" {...register("city")}>
              <option>Karachi</option>
            </select>
          </div>
        </div>

        {role === "customer" && (
          <div>
            <label className="label" htmlFor="preferredLanguage">
              Preferred language
            </label>
            <select id="preferredLanguage" className="input" {...register("preferredLanguage")}>
              <option>English</option>
              <option>Roman Urdu</option>
              <option>Urdu</option>
            </select>
            <p className="mt-1.5 text-xs text-slate-400">
              New customers get a simulated PKR 25,000 wallet for the demo.
            </p>
          </div>
        )}

        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Create account"}
          {!isSubmitting && <Icon name="arrowRight" size={17} />}
        </button>
      </form>
    </AuthLayout>
  );
}
