"use client";

import { useActionState } from "react";
import { REQUEST_COPY, REQUEST_FIELDS, type RequestType } from "@/lib/request-forms";
import { type RequestState, submitRequest } from "./actions";

export function RequestForm({ type, services, serviceId }: { type: RequestType; services: { id: string; name: string }[]; serviceId: string | null }) {
  const [state, action, pending] = useActionState<RequestState, FormData>(submitRequest, { ok: false });
  const copy = REQUEST_COPY[type];

  if (state.ok) {
    return (
      <div className="tile bg-mist p-10 text-center md:p-14">
        <p className="display text-5xl">Thank you.</p>
        <p className="mx-auto mt-4 max-w-md text-muted">{copy.thanks}</p>
      </div>
    );
  }
  const v = (k: string) => state.values?.[k];
  const err = (k: string) => state.fieldErrors?.[k] && <p className="mt-1.5 text-[13px] text-danger">{state.fieldErrors[k]}</p>;
  const optional = <span className="text-faint">(optional)</span>;

  return (
    // Remount with the returned values so dropdowns keep their choice too (React resets forms after an action).
    <form key={JSON.stringify(state.values ?? {})} action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <input type="hidden" name="type" value={type} />
      {services.length > 1 || !serviceId ? (
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="serviceId">Service</label>
          <select id="serviceId" name="serviceId" className="field" defaultValue={v("serviceId") ?? serviceId ?? ""}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      ) : (
        <input type="hidden" name="serviceId" value={serviceId} />
      )}
      <div>
        <label className="field-label" htmlFor="name">Name</label>
        <input id="name" name="name" className="field" autoComplete="name" required defaultValue={v("name")} />
        {err("name")}
      </div>
      <div>
        <label className="field-label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="field" autoComplete="email" required defaultValue={v("email")} />
        {err("email")}
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="phone">Phone {optional}</label>
        <input id="phone" name="phone" type="tel" className="field" autoComplete="tel" defaultValue={v("phone")} />
      </div>
      {REQUEST_FIELDS[type].map((f) => (
        <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : undefined}>
          <label className="field-label" htmlFor={f.key}>
            {f.label} {!f.required && optional}
          </label>
          {f.type === "select" ? (
            <select id={f.key} name={f.key} className="field" defaultValue={v(f.key) ?? ""}>
              <option value="" disabled>
                Choose…
              </option>
              {f.options!.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : (
            <input id={f.key} name={f.key} className="field" placeholder={f.placeholder} defaultValue={v(f.key)} />
          )}
          {err(f.key)}
        </div>
      ))}
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="message">{copy.messageLabel}</label>
        <textarea id="message" name="message" className="field" rows={5} placeholder={copy.messagePlaceholder} required defaultValue={v("message")} />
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
          {pending ? "Sending…" : copy.submit}
        </button>
      </div>
    </form>
  );
}
