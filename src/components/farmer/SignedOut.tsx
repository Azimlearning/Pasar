"use client";

import { ArrowRight, CloudRain, Lock, MessageCircle, Sprout } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Labu } from "@/components/art/Labu";
import { useStore } from "@/components/providers/StoreProvider";
import { Button } from "@/components/ui/Button";
import { describe, Field, inputClass } from "@/components/ui/Field";
import { districts, states } from "@/lib/districts";
import { checkRegistration, type Errors, type RegistrationDraft, type RegistrationField } from "@/lib/forms";
import { storeKind } from "@/lib/store";

const blank: RegistrationDraft = { name: "", farmName: "", districtId: "", whatsapp: "", email: "", password: "" };

function RegisterForm({ firebase }: { firebase: boolean }) {
  const { store } = useStore();
  const [draft, setDraft] = useState(blank);
  const [errors, setErrors] = useState<Errors<RegistrationField>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: RegistrationField, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { input, errors: found } = checkRegistration(draft, firebase);
    setErrors(found);
    setFailure(null);
    if (!input) {
      const first = Object.keys(found)[0];
      document.getElementById(`reg-${first}`)?.focus();
      return;
    }
    if (!store) return;
    setBusy(true);
    try {
      await store.register(input);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field id="reg-name" label="Your name" error={errors.name}>
        <input {...describe("reg-name", errors.name)} autoComplete="name" value={draft.name} onChange={(e) => set("name", e.target.value)} className={inputClass(!!errors.name)} />
      </Field>
      <Field id="reg-farmName" label="Farm name" error={errors.farmName}>
        <input {...describe("reg-farmName", errors.farmName)} value={draft.farmName} onChange={(e) => set("farmName", e.target.value)} className={inputClass(!!errors.farmName)} />
      </Field>
      <Field id="reg-districtId" label="District" hint="Where the farm is. Buyers see this, and it sets your weather risk." error={errors.districtId}>
        <select {...describe("reg-districtId", errors.districtId, true)} value={draft.districtId} onChange={(e) => set("districtId", e.target.value)} className={inputClass(!!errors.districtId)}>
          <option value="">Choose your district</option>
          {states.map((s) => (
            <optgroup key={s} label={s}>
              {districts
                .filter((d) => d.state === s)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <Field id="reg-whatsapp" label="WhatsApp number" optional hint="Buyers message you here to order. For example 012-345 6789." error={errors.whatsapp}>
        <input
          {...describe("reg-whatsapp", errors.whatsapp, true)}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={draft.whatsapp}
          onChange={(e) => set("whatsapp", e.target.value)}
          className={inputClass(!!errors.whatsapp)}
        />
      </Field>
      {firebase && (
        <>
          <Field id="reg-email" label="Email" error={errors.email}>
            <input {...describe("reg-email", errors.email)} type="email" autoComplete="email" value={draft.email} onChange={(e) => set("email", e.target.value)} className={inputClass(!!errors.email)} />
          </Field>
          <Field id="reg-password" label="Password" hint="At least 6 letters or numbers." error={errors.password}>
            <input
              {...describe("reg-password", errors.password, true)}
              type="password"
              autoComplete="new-password"
              value={draft.password}
              onChange={(e) => set("password", e.target.value)}
              className={inputClass(!!errors.password)}
            />
          </Field>
        </>
      )}
      {failure && (
        <p role="alert" className="rounded-control bg-danger-soft p-3 text-sm font-medium text-danger-ink">
          {failure}
        </p>
      )}
      <Button type="submit" variant="forest" disabled={busy || !store} className="w-full min-h-12 text-base">
        {busy ? "Saving..." : "Register my farm"}
      </Button>
    </form>
  );
}

function SignInForm() {
  const { store } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!store) return;
    if (!email.trim() || !password) {
      setFailure("Enter your email and password.");
      return;
    }
    setBusy(true);
    setFailure(null);
    try {
      await store.signIn(email.trim(), password);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Could not sign in. Please try again.");
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field id="in-email" label="Email">
        <input id="in-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass(false)} />
      </Field>
      <Field id="in-password" label="Password">
        <input id="in-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass(false)} />
      </Field>
      {failure && (
        <p role="alert" className="rounded-control bg-danger-soft p-3 text-sm font-medium text-danger-ink">
          {failure}
        </p>
      )}
      <Button type="submit" variant="forest" disabled={busy || !store} className="w-full min-h-12 text-base">
        {busy ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}

export function SignedOut() {
  const { store } = useStore();
  const firebase = storeKind() === "firebase";
  const [mode, setMode] = useState<"register" | "signin">("register");
  const [demoFailure, setDemoFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function demo() {
    if (!store) return;
    setBusy(true);
    try {
      await store.continueAsDemo();
    } catch (error) {
      setDemoFailure(error instanceof Error ? error.message : "The demo is not available right now.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-10">
      <div className="grid gap-8 md:grid-cols-[1fr_440px] md:gap-12">
        <div>
          <Labu mood="happy" size={120} />
          <h1 className="mt-3 font-display text-4xl leading-tight font-bold text-forest md:text-5xl">Sell your harvest before the rain does</h1>
          <p className="mt-3 max-w-xl text-lg text-ink">
            List your produce in a minute. Buyers near you order on WhatsApp, and you see this week&apos;s flood risk for your district, so you know when to sell early.
          </p>
          <ul className="mt-6 space-y-4 text-base">
            <li className="flex gap-3">
              <Sprout size={24} className="shrink-0 text-leaf-ink" aria-hidden />
              <span>
                <b>Sell direct.</b> No middleman. You set the price.
              </span>
            </li>
            <li className="flex gap-3">
              <CloudRain size={24} className="shrink-0 text-leaf-ink" aria-hidden />
              <span>
                <b>Know the weather risk.</b> A simple score from the rain forecast and the river.
              </span>
            </li>
            <li className="flex gap-3">
              <MessageCircle size={24} className="shrink-0 text-leaf-ink" aria-hidden />
              <span>
                <b>Orders come on WhatsApp.</b> The app you already use.
              </span>
            </li>
          </ul>
          {!firebase && (
            <div className="mt-8 rounded-card border border-line bg-card p-4">
              <p className="font-semibold">Just looking?</p>
              <p className="mt-1 text-muted">Step in as Cik Labu, a demo farmer in Kota Bharu. No form to fill in.</p>
              <Button data-tour="farmer-demo" onClick={demo} disabled={busy || !store} className="mt-3 min-h-12 text-base">
                Try it as a demo farmer <ArrowRight size={18} aria-hidden />
              </Button>
              {demoFailure && (
                <p role="alert" className="mt-2 text-sm text-danger-ink">
                  {demoFailure}
                </p>
              )}
            </div>
          )}
        </div>

        <section aria-labelledby="register-heading" className="overflow-hidden rounded-card border border-line bg-card">
          <div className="awning-edge" aria-hidden />
          <div className="p-5 sm:p-6">
            {firebase && (
              <div className="mb-5 grid grid-cols-2 gap-1 rounded-control bg-paper p-1" role="group" aria-label="Choose">
                {(["register", "signin"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={`min-h-11 rounded-control font-semibold ${mode === m ? "bg-card text-forest shadow-sm" : "text-muted"}`}
                  >
                    {m === "register" ? "New farmer" : "I have an account"}
                  </button>
                ))}
              </div>
            )}
            <h2 id="register-heading" className="font-display text-2xl font-bold text-forest">
              {mode === "register" ? "Register your farm" : "Sign in"}
            </h2>
            {firebase ? (
              <p className="mt-1 mb-4 text-sm text-muted">Your account keeps your listings safe on any phone.</p>
            ) : (
              <p className="mt-1 mb-4 flex gap-1.5 text-sm text-muted">
                <Lock size={15} className="mt-0.5 shrink-0" aria-hidden />
                Everything you enter stays in this browser. Nothing is sent anywhere.
              </p>
            )}
            {mode === "register" ? <RegisterForm firebase={firebase} /> : <SignInForm />}
          </div>
        </section>
      </div>
    </div>
  );
}
