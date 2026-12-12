"use client";

import Image from "next/image";
import { useState } from "react";

/** Image URL input with live preview. (Direct uploads arrive with the gallery system in phase 3.) */
export function ImageUrlField({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string | null }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const valid = /^https?:\/\/.+/.test(url);
  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="flex gap-4">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-mist ring-1 ring-hairline">
          {valid && <Image src={url} alt="" fill sizes="80px" className="object-cover" />}
        </div>
        <div className="flex-1">
          <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} className="field text-[14px]" placeholder="https://…" />
          <p className="mt-1.5 text-[12px] text-faint">Paste an image URL. Direct photo uploads come with the gallery system.</p>
        </div>
      </div>
    </div>
  );
}
