"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

export type ActionState = { ok: boolean; message?: string; at?: number };

/** Form wired to a server action returning ActionState; shows inline feedback. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, { ok: false });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state.message && (
        <p
          key={state.at}
          role="status"
          className={cn("animate-fade-up mt-4 rounded-xl px-4 py-2.5 text-[14px]", state.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}

/** Submit button that asks for confirmation first — use for destructive actions. */
export function ConfirmSubmitButton({
  children,
  message,
  className,
  pendingLabel = "Deleting…",
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

export function SubmitButton({ children, className, pendingLabel = "Saving…" }: { children: React.ReactNode; className?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn("btn btn-primary", className)}>
      {pending ? pendingLabel : children}
    </button>
  );
}
