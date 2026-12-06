import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import api, { apiError } from "../api/client";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";
import CategoryIcon from "../components/CategoryIcon";
import { pkr } from "../utils/format";

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

const TIMES = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

export default function BookService() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serviceId, setServiceId] = useState(params.get("service") || "");
  const [category, setCategory] = useState(params.get("category") || "");
  const [provider, setProvider] = useState(null);
  const [slots, setSlots] = useState([]);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { date: tomorrow(), time: "10:00" } });

  useEffect(() => {
    (async () => {
      try {
        const [svc, prov] = await Promise.all([
          api.get("/services"),
          api.get("/providers"),
        ]);
        setServices(svc.data.services || []);
        setProviders(prov.data.providers || []);
      } catch (err) {
        setServerError(apiError(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const categories = useMemo(() => [...new Set(services.map((s) => s.category))], [services]);
  const availableServices = useMemo(
    () => (category ? services.filter((s) => s.category === category) : services),
    [services, category]
  );

  const filteredProviders = useMemo(() => {
    return providers.filter((p) => {
      if (serviceId) return p.service?._id === serviceId;
      if (category) return p.service?.category === category;
      return true;
    });
  }, [providers, serviceId, category]);

  const pickCategory = (cat) => {
    setCategory(cat);
    setServiceId("");
    setProvider(null);
  };

  const pickService = (value) => {
    setServiceId(value);
    const svc = services.find((s) => s._id === value);
    if (svc) setCategory(svc.category);
    setProvider(null);
  };

  useEffect(() => {
    if (!provider) return;
    setValue("area", provider.areasServed?.[0] || "Gulshan-e-Iqbal");
    if (provider.service) {
      setValue("quotedPrice", Math.round((provider.service.minPrice + provider.service.maxPrice) / 2));
    }
    api
      .get(`/providers/${provider.id}/availability`)
      .then(({ data }) => setSlots((data.slots || []).filter((s) => s.available)))
      .catch(() => setSlots([]));
  }, [provider, setValue]);

  const selectedService = services.find((s) => s._id === serviceId);
  const priceRange = provider?.service || selectedService;

  const onSubmit = async (values) => {
    setServerError("");
    if (!provider) {
      setServerError("Please choose a provider.");
      return;
    }
    try {
      const scheduledFor = new Date(`${values.date}T${values.time}:00`).toISOString();
      const { data } = await api.post("/bookings", {
        providerId: provider.userId,
        serviceId: provider.service?._id || serviceId,
        area: values.area,
        address: values.address,
        scheduledFor,
        quotedPrice: Number(values.quotedPrice),
        notes: values.notes || "",
        channel: "Web",
      });
      navigate(`/bookings/${data.booking.id}`);
    } catch (err) {
      setServerError(apiError(err, "Could not create booking"));
    }
  };

  const applySlot = (slot) => {
    setValue("date", slot.date);
    setValue("time", slot.slot);
  };

  if (loading) return <Spinner />;

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold text-sahulat-ink">Book a service</h1>
      <p className="text-sm text-slate-500">Pick a service, choose a verified provider, then confirm the details.</p>

      {serverError && (
        <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{serverError}</div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <div className="card p-5">
            <label className="label">1. Choose a category / service</label>
            <div className="mb-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => pickCategory("")}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  !category ? "bg-sahulat-green text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => pickCategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    category === cat
                      ? "bg-sahulat-green text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <select className="input" value={serviceId} onChange={(e) => pickService(e.target.value)}>
              <option value="">All services{category ? ` in ${category}` : ""}</option>
              {[...new Set(availableServices.map((s) => s.category))].map((cat) => (
                <optgroup key={cat} label={cat}>
                  {availableServices
                    .filter((s) => s.category === cat)
                    .map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({pkr(s.minPrice)} - {pkr(s.maxPrice)})
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            {category && (
              <p className="mt-2 text-xs text-slate-400">
                Showing {filteredProviders.length} verified provider(s) for {category}.
              </p>
            )}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <label className="label mb-0">2. Choose a verified provider</label>
              <span className="text-xs text-slate-400">{filteredProviders.length} available</span>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {filteredProviders.map((p) => {
                const active = provider?.id === p.id;
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setProvider(p)}
                    className={`rounded-xl border p-4 text-left transition ${
                      active
                        ? "border-sahulat-green bg-sahulat-cream ring-2 ring-sahulat-green/30"
                        : "border-slate-200 hover:border-sahulat-green/50 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <CategoryIcon category={p.service?.category} size={18} tile={false} />
                        <div>
                          <p className="font-semibold text-slate-800">{p.user?.name}</p>
                          <p className="text-xs text-slate-500">{p.service?.name}</p>
                        </div>
                      </div>
                      <span className="badge bg-emerald-100 text-emerald-700">Verified</span>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-0.5 text-amber-500">
                        <Icon name="star" size={13} strokeWidth={2} className="fill-amber-400" />
                        {p.ratingAvg || "new"}
                      </span>
                      <span>({p.ratingCount})</span>
                      <span>&middot;</span>
                      <span>{p.yearsExperience} yrs</span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                      {p.areasServed?.slice(0, 3).join(", ")}
                    </p>
                  </button>
                );
              })}
              {filteredProviders.length === 0 && (
                <p className="col-span-2 py-6 text-center text-sm text-slate-400">
                  No verified providers for this service yet.
                </p>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card h-fit p-5">
          <label className="label">3. Booking details</label>

          {priceRange && (
            <div className="mb-4 rounded-xl bg-sahulat-cream px-3 py-2 text-xs text-sahulat-greenDark">
              Price range for {priceRange.name}: {pkr(priceRange.minPrice)} - {pkr(priceRange.maxPrice)}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="label">Area</label>
              {provider?.areasServed?.length ? (
                <select className="input" {...register("area")}>
                  {provider.areasServed.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              ) : (
                <input className="input" placeholder="Gulshan-e-Iqbal" {...register("area", { required: "Area is required" })} />
              )}
              {errors.area && <p className="error">{errors.area.message}</p>}
            </div>

            <div>
              <label className="label">Full address</label>
              <input
                className="input"
                placeholder="House 12, Street 4, Block B"
                {...register("address", { required: "Address is required" })}
              />
              {errors.address && <p className="error">{errors.address.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Date</label>
                <input
                  type="date"
                  min={tomorrow()}
                  className="input"
                  {...register("date", { required: true })}
                />
              </div>
              <div>
                <label className="label">Time</label>
                <select className="input" {...register("time", { required: true })}>
                  {TIMES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            {slots.length > 0 && (
              <div>
                <p className="label mb-1">Provider availability</p>
                <div className="flex flex-wrap gap-1.5">
                  {slots.slice(0, 10).map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => applySlot(s)}
                      className="rounded-lg border border-sahulat-green/40 px-2 py-1 text-[11px] font-medium text-sahulat-greenDark hover:bg-sahulat-cream"
                    >
                      {s.date.slice(5)} {s.slot}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="label">Quoted price (PKR)</label>
              <input
                type="number"
                className="input"
                {...register("quotedPrice", {
                  required: "Price is required",
                  min: 0,
                  valueAsNumber: true,
                })}
              />
              <p className="mt-1 text-xs text-slate-400">
                The provider confirms the final quote before starting work.
              </p>
            </div>

            <div>
              <label className="label">Notes (optional)</label>
              <textarea
                rows="2"
                className="input"
                placeholder="Any special instructions?"
                {...register("notes")}
              />
            </div>

            <button type="submit" className="btn-primary w-full" disabled={isSubmitting || !provider}>
              {isSubmitting ? "Creating booking..." : "Confirm booking"}
            </button>
            {!provider && (
              <p className="text-center text-xs text-slate-400">Select a provider to continue</p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
