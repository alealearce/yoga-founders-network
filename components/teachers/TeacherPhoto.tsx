"use client";

import { useState } from "react";
import Image from "next/image";
import YogaSilhouette from "@/components/ui/YogaSilhouette";

interface Props {
  src: string | null;
  alt: string;
  focus?: string;
  sizes: string;
  priority?: boolean;
}

/** Fills its parent. Resized by next/image; the original if that fails; the silhouette if there is no photo. */
export default function TeacherPhoto({ src, alt, focus = "50% 30%", sizes, priority }: Props) {
  const [step, setStep] = useState<"resized" | "original" | "none">(src ? "resized" : "none");

  if (!src || step === "none") {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-surface-low">
        <YogaSilhouette pose="lotus" size={96} color="#8C7B60" />
      </div>
    );
  }
  return (
    <Image
      key={step}
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      unoptimized={step === "original"}
      className="object-cover"
      style={{ objectPosition: focus }}
      onError={() => setStep(step === "resized" ? "original" : "none")}
    />
  );
}
