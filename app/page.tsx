"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Shield,
  ArrowRight,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Clock,
} from "lucide-react";

// Single-file Next.js page (Tailwind assumed).
// Replace the submit handler to send to your backend/CRM (HubSpot, Zapier, custom API, etc.).

const steps = [
  {
    id: "goal",
    title: "What are you looking to do?",
    fields: [
      {
        name: "goal",
        label: "Goal",
        type: "radio",
        options: [
          { value: "purchase", label: "Buy a home" },
          { value: "refi", label: "Refinance" },
          { value: "heloc", label: "HELOC / Cash-out" },
          { value: "rate", label: "Just comparing rates" },
        ],
      },
      {
        name: "timeline",
        label: "Timeline",
        type: "select",
        options: [
          { value: "0-30", label: "0–30 days" },
          { value: "31-90", label: "31–90 days" },
          { value: "3-6", label: "3–6 months" },
          { value: "6+", label: "6+ months" },
        ],
      },
    ],
  },
  {
    id: "property",
    title: "Tell us about the property",
    fields: [
      { name: "state", label: "State", type: "text", placeholder: "NY" },
      { name: "zip", label: "ZIP code", type: "text", placeholder: "11550" },
      {
        name: "price",
        label: "Target price / estimated value",
        type: "number",
        placeholder: "650000",
      },
      {
        name: "downPayment",
        label: "Down payment (or equity) %",
        type: "select",
        options: [
          { value: "0-3", label: "0–3%" },
          { value: "3-5", label: "3–5%" },
          { value: "5-10", label: "5–10%" },
          { value: "10-20", label: "10–20%" },
          { value: "20+", label: "20%+" },
        ],
      },
      {
        name: "occupancy",
        label: "Occupancy",
        type: "radio",
        options: [
          { value: "primary", label: "Primary" },
          { value: "second", label: "Second home" },
          { value: "investment", label: "Investment" },
        ],
      },
    ],
  },
  {
    id: "borrower",
    title: "Borrower snapshot",
    fields: [
      {
        name: "creditBand",
        label: "Estimated credit",
        type: "select",
        options: [
          { value: "760+", label: "760+" },
          { value: "720-759", label: "720–759" },
          { value: "680-719", label: "680–719" },
          { value: "640-679", label: "640–679" },
          { value: "under-640", label: "Under 640" },
          { value: "not-sure", label: "Not sure" },
        ],
      },
      {
        name: "employment",
        label: "Employment type",
        type: "select",
        options: [
          { value: "w2", label: "W-2" },
          { value: "self", label: "Self-employed" },
          { value: "1099", label: "1099" },
          { value: "retired", label: "Retired" },
          { value: "other", label: "Other" },
        ],
      },
      {
        name: "income",
        label: "Household income (annual)",
        type: "select",
        options: [
          { value: "<75", label: "Under $75k" },
          { value: "75-125", label: "$75k–$125k" },
          { value: "125-200", label: "$125k–$200k" },
          { value: "200-350", label: "$200k–$350k" },
          { value: "350+", label: "$350k+" },
        ],
      },
      {
        name: "assets",
        label: "Liquid funds available",
        type: "select",
        options: [
          { value: "<10", label: "Under $10k" },
          { value: "10-25", label: "$10k–$25k" },
          { value: "25-75", label: "$25k–$75k" },
          { value: "75-150", label: "$75k–$150k" },
          { value: "150+", label: "$150k+" },
        ],
      },
    ],
  },
  {
    id: "contact",
    title: "Where should we send your options?",
    fields: [
      { name: "firstName", label: "First name", type: "text", placeholder: "James" },
      { name: "lastName", label: "Last name", type: "text", placeholder: "C." },
      { name: "email", label: "Email", type: "email", placeholder: "you@email.com" },
      { name: "phone", label: "Phone", type: "tel", placeholder: "(555) 555-5555" },
      {
        name: "consent",
        label:
          "I agree to be contacted about my request (calls/texts/email). Message & data rates may apply.",
        type: "checkbox",
      },
    ],
  },
] as const;

function cn(...classes: Array<string | false | undefined | null>) {
  return classes.filter(Boolean).join(" ");
}

function formatMoney(n: number) {
  return n.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function estimateMonthlyPayment(params: {
  price: string;
  downPayment: string;
  goal: string;
}) {
  // Rough illustrative estimate (NOT a quote). Assumes 30yr fixed, 7.00% rate.
  const p = Number(params.price);
  if (!p || Number.isNaN(p)) return null;

  const dp = params.downPayment;
  const dpPct =
    dp === "0-3"
      ? 0.03
      : dp === "3-5"
      ? 0.05
      : dp === "5-10"
      ? 0.1
      : dp === "10-20"
      ? 0.15
      : dp === "20+"
      ? 0.2
      : 0.1;

  const loan = params.goal === "purchase" ? p * (1 - dpPct) : p * 0.75;
  const r = 0.07 / 12;
  const n = 30 * 12;
  const payment = (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  return { loan, payment };
}

export default function Page() {
  const [stepIndex, setStepIndex] = useState(0);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState("");

  const [form, setForm] = useState({
    goal: "purchase",
    timeline: "31-90",
    state: "NY",
    zip: "",
    price: "",
    downPayment: "5-10",
    occupancy: "primary",
    creditBand: "720-759",
    employment: "w2",
    income: "125-200",
    assets: "25-75",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    consent: false,
  });

  const currentStep = steps[stepIndex];
  const progress = Math.round(((stepIndex + 1) / steps.length) * 100);

  const paymentEstimate = useMemo(
    () => estimateMonthlyPayment(form),
    [form]
  );

  function update(name: string, value: any) {
    setForm((p) => ({ ...p, [name]: value }));
  }

  function validateStep(idx: number) {
    const s = steps[idx];
    const missing: string[] = [];
    for (const f of s.fields) {
      if (f.type === "checkbox") {
        if (f.name === "consent" && idx === steps.length - 1 && !form.consent)
          missing.push("consent");
        continue;
      }
      if (!String((form as any)[f.name] ?? "").trim()) {
        if (f.name === "lastName") continue;
        missing.push(f.name);
      }
    }
    return missing;
  }

  function next() {
    const missing = validateStep(stepIndex);
    if (missing.length) {
      setErrorMsg("Please complete the required fields to continue.");
      return;
    }
    setErrorMsg("");
    setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  }

  function back() {
    setErrorMsg("");
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  async function submit() {
    const missing = validateStep(stepIndex);
    if (missing.length) {
      setErrorMsg("Please accept the consent and complete the required fields.");
      return;
    }

    setStatus("submitting");
    setErrorMsg("");

    try {
      // Demo delay — replace later with Formspree/Zapier/API
      await new Promise((r) => setTimeout(r, 900));
      setStatus("success");
    } catch (e) {
      setStatus("error");
      setErrorMsg("Something went wrong submitting your request. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 text-slate-100">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-slate-800/70 ring-1 ring-white/10" />
          <div>
            <div className="text-sm font-semibold tracking-wide">YourBrand Mortgage</div>
            <div className="text-xs text-slate-300">
              Fast pre-qual • Smart matching • Local expertise
            </div>
          </div>
        </div>
        <div className="hidden items-center gap-4 text-xs text-slate-300 md:flex">
          <span className="inline-flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Secure
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4" />
            ~60 seconds
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            US-wide
          </span>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-5 pb-16 pt-2 md:grid-cols-2 md:pt-6">
        <section className="space-y-6">
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="text-3xl font-semibold leading-tight md:text-5xl"
          >
            Get matched to the right loan—
            <span className="text-slate-300"> not a random quote.</span>
          </motion.h1>

          <p className="max-w-xl text-base text-slate-300 md:text-lg">
            Answer a few questions and we’ll build a profile to recommend your best path.
            No spammy chaos—just a clean intake and clear next steps.
          </p>

          <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
            <Feature
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="Better fit"
              desc="We match based on your goals, timeline, and profile."
            />
            <Feature
              icon={<Clock className="h-5 w-5" />}
              title="Fast"
              desc="60-second intake with instant next-step guidance."
            />
            <Feature
              icon={<Shield className="h-5 w-5" />}
              title="Consent-first"
              desc="You control contact preferences and sharing."
            />
            <Feature
              icon={<MapPin className="h-5 w-5" />}
              title="Local-ready"
              desc="Start local, expand later—your choice."
            />
          </div>

          <div className="rounded-3xl bg-slate-900/50 p-5 ring-1 ring-white/10">
            <div className="text-sm font-semibold">Quick estimate (illustrative)</div>
            <div className="mt-2 text-sm text-slate-300">
              Enter a price to see a rough payment and loan amount. This is not a quote.
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-950/40 p-4 ring-1 ring-white/10">
                <div className="text-xs text-slate-400">Estimated loan</div>
                <div className="mt-1 text-lg font-semibold">
                  {paymentEstimate ? formatMoney(paymentEstimate.loan) : "—"}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950/40 p-4 ring-1 ring-white/10">
                <div className="text-xs text-slate-400">Principal & interest</div>
                <div className="mt-1 text-lg font-semibold">
                  {paymentEstimate ? `${formatMoney(paymentEstimate.payment)}/mo` : "—"}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Optional call
            </span>
            <span className="inline-flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email summary
            </span>
            <span className="inline-flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Data minimized
            </span>
          </div>
        </section>

        <section>
          <div className="rounded-3xl bg-slate-900/60 p-6 ring-1 ring-white/10 backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Your profile</div>
                <div className="text-xs text-slate-300">
                  Step {stepIndex + 1} of {steps.length}
                </div>
              </div>
              <div className="text-xs text-slate-300">{progress}%</div>
            </div>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-950/40 ring-1 ring-white/10">
              <div className="h-full bg-slate-200/80" style={{ width: `${progress}%` }} />
            </div>

            <div className="mt-6">
              <AnimatePresence mode="wait">
                {status === "success" ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="rounded-2xl bg-emerald-500/10 p-5 ring-1 ring-emerald-400/20"
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-300" />
                      <div>
                        <div className="text-base font-semibold">Submitted.</div>
                        <div className="mt-1 text-sm text-slate-200/80">
                          We’ll review your profile and send next steps shortly.
                        </div>
                        <button
                          onClick={() => {
                            setStatus("idle");
                            setStepIndex(0);
                            setForm((p) => ({
                              ...p,
                              firstName: "",
                              lastName: "",
                              email: "",
                              phone: "",
                              consent: false,
                            }));
                          }}
                          className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900"
                        >
                          New profile <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={currentStep.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="text-lg font-semibold">{currentStep.title}</div>
                    <div className="mt-4 space-y-4">
                      {currentStep.fields.map((f: any) => (
                        <Field
                          key={f.name}
                          field={f}
                          value={(form as any)[f.name]}
                          onChange={update}
                        />
                      ))}
                    </div>

                    {errorMsg ? (
                      <div className="mt-4 rounded-2xl bg-rose-500/10 p-3 text-sm text-rose-200 ring-1 ring-rose-400/20">
                        {errorMsg}
                      </div>
                    ) : null}

                    <div className="mt-6 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={back}
                        disabled={stepIndex === 0 || status === "submitting"}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold ring-1 ring-white/10",
                          stepIndex === 0
                            ? "opacity-40"
                            : "bg-slate-950/40 hover:bg-slate-950/60"
                        )}
                      >
                        <ArrowLeft className="h-4 w-4" /> Back
                      </button>

                      {stepIndex < steps.length - 1 ? (
                        <button
                          type="button"
                          onClick={next}
                          disabled={status === "submitting"}
                          className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900"
                        >
                          Continue <ArrowRight className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={submit}
                          disabled={status === "submitting"}
                          className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900"
                        >
                          {status === "submitting" ? "Submitting…" : "Submit"}{" "}
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="mt-5 text-xs leading-relaxed text-slate-400">
                      By submitting, you acknowledge this is an inquiry and not a loan
                      commitment. Your information is used to personalize next steps.
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-4 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} YourBrand Mortgage • Privacy-first intake
          </div>
        </section>
      </main>
    </div>
  );
}

function Feature(props: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-3xl bg-slate-900/40 p-4 ring-1 ring-white/10">
      <div className="flex items-center gap-2">
        <div className="grid h-9 w-9 place-items-center rounded-2xl bg-slate-950/40 ring-1 ring-white/10">
          {props.icon}
        </div>
        <div className="text-sm font-semibold">{props.title}</div>
      </div>
      <div className="mt-2 text-sm text-slate-300">{props.desc}</div>
    </div>
  );
}

function Field(props: {
  field: any;
  value: any;
  onChange: (name: string, value: any) => void;
}) {
  const { field, value, onChange } = props;
  const id = `field_${field.name}`;

  if (field.type === "radio") {
    return (
      <div className="space-y-2">
        <div className="text-sm font-medium text-slate-200">{field.label}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {field.options.map((opt: any) => (
            <label
              key={opt.value}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-2xl p-3 ring-1 ring-white/10",
                value === opt.value
                  ? "bg-slate-100 text-slate-900"
                  : "bg-slate-950/40 hover:bg-slate-950/60"
              )}
            >
              <input
                type="radio"
                name={field.name}
                value={opt.value}
                checked={value === opt.value}
                onChange={(e) => onChange(field.name, (e.target as HTMLInputElement).value)}
                className="sr-only"
              />
              <span
                className={cn(
                  "text-sm font-semibold",
                  value === opt.value ? "text-slate-900" : "text-slate-100"
                )}
              >
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div className="space-y-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-200">
          {field.label}
        </label>
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(field.name, (e.target as HTMLSelectElement).value)}
          className="w-full rounded-2xl bg-slate-950/40 px-3 py-3 text-sm text-slate-100 ring-1 ring-white/10 outline-none focus:ring-2 focus:ring-slate-200/40"
        >
          {field.options.map((opt: any) => (
            <option key={opt.value} value={opt.value} className="bg-slate-950">
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (field.type === "checkbox") {
    return (
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-slate-950/40 p-3 ring-1 ring-white/10">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(field.name, (e.target as HTMLInputElement).checked)}
          className="mt-1 h-4 w-4 rounded border-white/20 bg-transparent"
        />
        <span className="text-xs leading-relaxed text-slate-300">{field.label}</span>
      </label>
    );
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-slate-200">
        {field.label}
      </label>
      <input
        id={id}
        type={field.type}
        placeholder={field.placeholder}
        value={value}
        onChange={(e) => onChange(field.name, (e.target as HTMLInputElement).value)}
        className="w-full rounded-2xl bg-slate-950/40 px-3 py-3 text-sm text-slate-100 ring-1 ring-white/10 outline-none focus:ring-2 focus:ring-slate-200/40"
      />
    </div>
  );
}
