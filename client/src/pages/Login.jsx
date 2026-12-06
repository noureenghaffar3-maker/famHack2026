import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiError } from "../api/client";
import { homeFor } from "../utils/format";
import AuthLayout from "../components/AuthLayout";
import Icon from "../components/Icon";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = location.state?.prefill;
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: prefill?.email || "", password: prefill?.password || "" },
  });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const user = await login(values.email, values.password);
      const from = location.state?.from;
      const dest = from ? `${from.pathname}${from.search || ""}` : homeFor(user.role);
      navigate(dest, { replace: true });
    } catch (err) {
      setServerError(apiError(err, "Unable to login"));
    }
  };

  return (
    <AuthLayout
      badge="Welcome back"
      title="Login to Sahulat"
      subtitle="Manage your bookings, jobs and wallet in one place."
      footer={
        <div className="space-y-1 text-center text-sm text-slate-500">
          <p>
            New here?{" "}
            <Link to="/register" className="link-subtle">
              Create an account
            </Link>
          </p>
          <p className="text-xs text-slate-400">
            Admin?{" "}
            <Link to="/admin-register" className="font-semibold text-sahulat-blue hover:underline">
              Register with an invite code
            </Link>
          </p>
        </div>
      }
    >
      {serverError && (
        <div role="alert" className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <div className="relative">
            <Icon
              name="mail"
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="input pl-11"
              placeholder="you@example.pk"
              {...register("email", { required: "Email is required" })}
            />
          </div>
          {errors.email && <p className="error">{errors.email.message}</p>}
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <Icon
              name="lock"
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              className="input pl-11 pr-12"
              placeholder="••••••••"
              {...register("password", { required: "Password is required" })}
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

        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Login"}
          {!isSubmitting && <Icon name="arrowRight" size={17} />}
        </button>
      </form>

      <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
        <p className="font-semibold text-slate-600">Demo accounts</p>
        <p className="mt-1">customer@sahulat.pk · provider@sahulat.pk · admin@sahulat.pk</p>
        <p>Password pattern: Role@123</p>
      </div>
    </AuthLayout>
  );
}
