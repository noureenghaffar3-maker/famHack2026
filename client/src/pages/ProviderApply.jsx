import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import api, { apiError } from "../api/client";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";

export default function ProviderApply() {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  useEffect(() => {
    (async () => {
      try {
        const svc = await api.get("/services");
        setServices(svc.data.services || []);
        try {
          const me = await api.get("/providers/me");
          setProfile(me.data.profile);
        } catch {
          setProfile(null);
        }
      } catch (err) {
        setServerError(apiError(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const form = new FormData();
      form.append("serviceId", values.serviceId);
      form.append("yearsExperience", values.yearsExperience || 0);
      form.append("bio", values.bio || "");
      form.append("areasServed", values.areasServed || "");
      const files = values.documents;
      if (files && files.length) {
        Array.from(files).forEach((f) => form.append("documents", f));
      }
      await api.post("/providers/apply", form);
      setDone(true);
      setTimeout(() => navigate("/provider"), 1200);
    } catch (err) {
      setServerError(apiError(err, "Could not submit application"));
    }
  };

  if (loading) return <Spinner />;

  if (profile?.status === "verified") {
    return (
      <div className="container-page max-w-xl py-12">
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-600">
            <Icon name="check" size={28} strokeWidth={2.6} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-sahulat-ink">
            You are a verified provider
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your profile is live. Customers can now book your services.
          </p>
          <Link to="/provider" className="btn-primary mt-5">
            Go to provider dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page max-w-2xl py-8">
      <h1 className="text-2xl font-extrabold text-sahulat-ink">Become a Sahulat provider</h1>
      <p className="text-sm text-slate-500">
        Submit your service details and verification documents. An admin reviews every application.
      </p>

      {profile?.status === "pending" && (
        <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Your application is pending review. You can update it below and re-submit.
        </div>
      )}
      {profile?.status === "rejected" && (
        <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Your last application was rejected: {profile.rejectionReason}. Please re-apply with valid documents.
        </div>
      )}
      {done && (
        <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Application submitted. Redirecting to your dashboard...
        </div>
      )}
      {serverError && (
        <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{serverError}</div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-5 space-y-5 p-6">
        <div>
          <label className="label">Service you provide</label>
          <select
            className="input"
            defaultValue={profile?.service?._id || ""}
            {...register("serviceId", { required: "Select a service" })}
          >
            <option value="">Select a service</option>
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} — {s.category}
              </option>
            ))}
          </select>
          {errors.serviceId && <p className="error">{errors.serviceId.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Years of experience</label>
            <input
              type="number"
              min="0"
              className="input"
              defaultValue={profile?.yearsExperience || 0}
              {...register("yearsExperience")}
            />
          </div>
          <div>
            <label className="label">Areas you serve</label>
            <input
              className="input"
              placeholder="Gulshan-e-Iqbal, DHA, Clifton"
              defaultValue={(profile?.areasServed || []).join(", ")}
              {...register("areasServed", { required: "List at least one area" })}
            />
            {errors.areasServed && <p className="error">{errors.areasServed.message}</p>}
          </div>
        </div>

        <div>
          <label className="label">Short bio</label>
          <textarea
            rows="3"
            className="input"
            placeholder="Tell customers about your experience..."
            defaultValue={profile?.bio || ""}
            {...register("bio")}
          />
        </div>

        <div>
          <label className="label">Verification documents (JPG, PNG, WEBP or PDF)</label>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="block w-full rounded-xl border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-sahulat-cream file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-sahulat-greenDark"
            {...register("documents", {
              validate: (files) =>
                (files && files.length > 0) ||
                (profile?.documents?.length > 0) ||
                "Upload at least one document",
            })}
          />
          {errors.documents && <p className="error">{errors.documents.message}</p>}
          {profile?.documents?.length > 0 && (
            <p className="mt-1 text-xs text-slate-400">
              {profile.documents.length} document(s) already on file. New uploads are added.
            </p>
          )}
        </div>

        <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
          All providers must pass ID checks. Only <strong>Verified</strong> providers are shown to
          customers.
        </div>

        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Submit application"}
        </button>
      </form>
    </div>
  );
}
