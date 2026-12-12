"use client";

import { useState, useTransition } from "react";
import { retryDepositPayment } from "../../actions";

export function RetryPaymentButton({ reference, label }: { reference: string; label: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="btn btn-primary btn-lg"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await retryDepositPayment(reference);
            if (res.ok) window.location.assign(res.url);
            else setError(res.error);
          })
        }
      >
        {pending ? "Redirecting…" : label}
      </button>
      {error && <p className="mt-3 text-[14px] text-danger">{error}</p>}
    </div>
  );
}
