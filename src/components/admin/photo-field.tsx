"use client";

import Image from "next/image";
import { useState } from "react";
import { PhotoUploadButton } from "@/components/admin/photo-upload-button";
import { isPhotoUrl } from "@/lib/photo-url";

/** A photo for a form: upload one from this computer or phone, or paste an image link. */
export function PhotoField({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string | null }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const valid = isPhotoUrl(url);
  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="flex gap-4">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-mist ring-1 ring-hairline">
          {valid && <Image src={url} alt="" fill sizes="80px" className="object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
            <PhotoUploadButton onUploaded={(p) => setUrl(p.url)} />
            {url && (
              <button type="button" onClick={() => setUrl("")} className="py-1.5 text-[13px] text-muted underline underline-offset-2 hover:text-ink">
                Remove
              </button>
            )}
          </div>
          <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} className="field mt-2 text-[14px]" placeholder="…or paste an image link (https://…)" />
          {url && !valid && <p className="mt-1.5 text-[12px] text-danger">This doesn&apos;t look like a photo link. Links start with https://</p>}
        </div>
      </div>
    </div>
  );
}
