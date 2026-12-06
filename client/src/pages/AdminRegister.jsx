import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiError } from "../api/client";
import AuthLayout from "../components/AuthLayout";
import Icon from "../components/Icon";

export default function AdminRegister() {
  const { adminRegister } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (values) => {
    setServerError("");
    try {
      await adminRegister(values);
      navigate("/admin", { replace: true });
    } catch (err) {
      setServerError(apiError(err, "Unable to register admin"));
    }
  };

  return (
    <AuthLayout
      badge="Restricted access"
      title="Admin registration"
      subtitle="Admin accounts can only be created with the invite code issued by Saylani IT."
      footer={
        <p className="text-center text-sm text-slate-500">
          <Link to="/login" className="link-subtle">
            Back to login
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
          <label className="label" htmlFor="name">
            Full name
          </label>
          <input
            id="name"
            className="input"
            autoComplete="name"
            {...register("name", { required: "Name is required" })}
          />
          {errors.name && <p className="error">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="input"
            autoComplete="email"
            {...register("email", { required: "Email is required" })}
          />
          {errors.email && <p className="error">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input"
            autoComplete="new-password"
            {...register("password", {
              required: "Password is required",
              minLength: { value: 6, message: "Minimum 6 characters" },
            })}
          />
          {errors.password && <p className="error">{errors.password.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="inviteCode">
            Admin invite code
          </label>
          <div className="relative">
            <Icon
              name="shield"
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="inviteCode"
              className="input pl-11"
              placeholder="SAHULAT-ADMIN-2026"
              {...register("inviteCode", { required: "Invite code is required" })}
            />
          </div>
          {errors.inviteCode && <p className="error">{errors.inviteCode.message}</p>}
        </div>
        <button type="submit" className="btn-blue w-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating admin..." : "Create admin account"}
          {!isSubmitting && <Icon name="arrowRight" size={17} />}
        </button>
      </form>
    </AuthLayout>
  );
}
