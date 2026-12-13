"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { uploadPhoto } from "@/app/admin/upload-action";
import { preparePhoto } from "@/lib/prepare-photo";
import { cn } from "@/lib/utils";

export type UploadedPhoto = { url: string; width: number; height: number; filename: string };

/** Uploads a photo from this computer or phone; calls onUploaded with its address once stored. */
export function PhotoUploadButton({
  onUploaded,
  label = "Upload photo",
  className,
}: {
  onUploaded: (photo: UploadedPhoto) => void;
  label?: string;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"idle" | "preparing" | "uploading">("idle");
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    setStep("preparing");
    try {
      const photo = await preparePhoto(file);
      setStep("uploading");
      const ext = photo.type === "image/webp" ? "webp" : "jpg";
      const fd = new FormData();
      fd.set("large", photo.large, `photo.${ext}`);
      fd.set("small", photo.small, `photo-sm.${ext}`);
      fd.set("width", String(photo.width));
      fd.set("height", String(photo.height));
      fd.set("filename", file.name);
      const result = await uploadPhoto(fd);
      if (result.ok) onUploaded(result);
      else setError(result.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload didn't finish. Please try again.");
    } finally {
      setStep("idle");
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className={className}>
      {/* No name: the file itself is never sent with the surrounding form. */}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
        }}
      />
      <button type="button" disabled={step !== "idle"} onClick={() => input.current?.click()} className={cn("btn btn-outline btn-sm", step !== "idle" && "opacity-60")}>
        <Upload className="h-3.5 w-3.5" />
        {step === "preparing" ? "Preparing…" : step === "uploading" ? "Uploading…" : label}
      </button>
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
