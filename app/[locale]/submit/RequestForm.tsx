"use client";

import { useState } from "react";
import { SITE } from "@/lib/config/site";
import { COUNTRIES } from "@/lib/config/countries";
import { HONEYPOT, LIMITS } from "@/lib/listing-request";

const KINDS = [
  { id: "teacher", label: "Yoga teacher" },
  { id: "studio", label: "Yoga studio" },
  { id: "school", label: "Yoga school or teacher training" },
  { id: "retreat", label: "Retreat" },
  { id: "product", label: "Product" },
  { id: "workshop", label: "Workshop" },
];

const FIELD =
  "w-full px-4 py-3 rounded-[2px] border border-outline-variant bg-surface-card font-sans text-base text-on-surface outline-none focus:border-accent focus:ring-1 focus:ring-accent";
const LABEL = "block font-sans text-sm font-bold text-on-surface mb-1.5";
const LINK = "text-accent-text underline underline-offset-4 break-all";

type State = { step: "idle" | "sending" | "sent" } | { step: "error"; message: string; useEmail: boolean };

export default function RequestForm({ initialType }: { initialType: string }) {
  const [state, setState] = useState<State>({ step: "idle" });

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setState({ step: "sending" });
    try {
      const res = await fetch("/api/list-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) return setState({ step: "sent" });
      const data: { error?: string } = await res.json().catch(() => ({}));
      setState({ step: "error", message: data.error ?? "That did not send.", useEmail: res.status >= 500 });
    } catch {
      setState({ step: "error", message: "That did not send.", useEmail: true });
    }
  }

  if (state.step === "sent") {
    return (
      <div role="status" className="border-t border-outline-variant pt-6">
        <h2 className="font-serif text-2xl text-on-surface mb-2">Your request is sent</h2>
        <p className="font-sans text-base text-on-surface-variant leading-relaxed">
          We add pages by hand, usually within a week. We may email you with a question.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="space-y-5">
      <div>
        <label htmlFor="type" className={LABEL}>What are you listing?</label>
        <select id="type" name="type" required defaultValue={initialType} className={FIELD}>
          <option value="" disabled>Choose one</option>
          {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="name" className={LABEL}>Name of the studio, teacher or business</label>
        <input id="name" name="name" required minLength={2} maxLength={LIMITS.name} autoComplete="organization" className={FIELD} />
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="city" className={LABEL}>City</label>
          <input id="city" name="city" required maxLength={LIMITS.city} autoComplete="address-level2" className={FIELD} />
        </div>
        <div>
          <label htmlFor="country" className={LABEL}>Country</label>
          <select id="country" name="country" required defaultValue="" className={FIELD}>
            <option value="" disabled>Choose one</option>
            {COUNTRIES.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
            <option value="Online">Online</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="link" className={LABEL}>Website or Instagram</label>
        <input id="link" name="link" required minLength={3} maxLength={LIMITS.link} autoCapitalize="none" autoCorrect="off" className={FIELD} />
      </div>
      <div>
        <label htmlFor="email" className={LABEL}>Your email</label>
        <input id="email" name="email" type="email" required maxLength={LIMITS.email} autoComplete="email" aria-describedby="email-hint" className={FIELD} />
        <p id="email-hint" className="font-sans text-sm text-on-surface-variant mt-1.5">So we can reply to you.</p>
      </div>
      <div>
        <label htmlFor="description" className={LABEL}>
          Short description <span className="font-normal text-on-surface-variant">(optional)</span>
        </label>
        <textarea id="description" name="description" rows={4} maxLength={LIMITS.description} className={FIELD} />
      </div>
      <div className="hidden" aria-hidden="true">
        <label htmlFor={HONEYPOT}>Leave this empty</label>
        <input id={HONEYPOT} name={HONEYPOT} tabIndex={-1} autoComplete="off" />
      </div>

      {state.step === "error" && (
        <p role="alert" className="border-l-2 border-accent pl-4 font-sans text-base text-on-surface">
          {state.message}
          {state.useEmail && (
            <> Email the same details to <a href={`mailto:${SITE.email}`} className={LINK}>{SITE.email}</a>.</>
          )}
        </p>
      )}

      <button
        type="submit"
        disabled={state.step === "sending"}
        className="w-full sm:w-auto px-8 py-3.5 rounded-[2px] font-sans text-sm font-bold bg-primary text-primary-on hover:bg-accent transition-colors duration-300 disabled:opacity-60"
      >
        {state.step === "sending" ? "Sending" : "Send request"}
      </button>
      <noscript>
        <p className="font-sans text-sm text-on-surface">This form needs JavaScript. Email your details to {SITE.email}.</p>
      </noscript>
    </form>
  );
}
