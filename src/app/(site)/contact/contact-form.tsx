"use client";

import { useActionState } from "react";
import { submitInquiry, type InquiryState } from "./actions";

export function ContactForm({ services }: { services: string[] }) {
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, { ok: false });

  if (state.ok) {
    return (
      <div className="tile bg-mist p-10 text-center md:p-14">
        <p className="display text-5xl">Thank you.</p>
        <p className="mx-auto mt-4 max-w-sm text-muted">Your message is on its way. I personally reply to every enquiry within two business days.</p>
      </div>
    );
  }

  const err = (k: string) => state.fieldErrors?.[k] && <p className="mt-1.5 text-[13px] text-danger">{state.fieldErrors[k]}</p>;

  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <div>
        <label className="field-label" htmlFor="name">Name</label>
        <input id="name" name="name" className="field" autoComplete="name" required />
        {err("name")}
      </div>
      <div>
        <label className="field-label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="field" autoComplete="email" required />
        {err("email")}
      </div>
      <div>
        <label className="field-label" htmlFor="phone">Phone <span className="text-faint">(optional)</span></label>
        <input id="phone" name="phone" type="tel" className="field" autoComplete="tel" />
      </div>
      <div>
        <label className="field-label" htmlFor="service">Session type</label>
        <select id="service" name="service" className="field" defaultValue="">
          <option value="">Not sure yet</option>
          {services.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="eventDate">Preferred date <span className="text-faint">(optional)</span></label>
        <input id="eventDate" name="eventDate" className="field" placeholder="e.g. a weekend in March" />
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="message">Message</label>
        <textarea id="message" name="message" className="field" rows={5} placeholder="Tell me a little about what you have in mind…" required />
        {err("message")}
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="sm:col-span-2">
        {state.error && (
          <p role="alert" className="mb-4 rounded-xl bg-danger-soft px-4 py-3 text-[14px] text-danger">
            {state.error}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  );
}
