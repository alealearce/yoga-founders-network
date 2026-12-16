"use client";

import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { YOGA_CATEGORIES, SCHOOL_CERTIFICATIONS, PRODUCT_CATEGORIES, LISTING_LANGUAGES } from "@/lib/config/categories";
import { compressImage } from "@/lib/utils/compressImage";
import { LISTING_LIMITS } from "@/lib/utils/listing-limits";

const MAX_PHOTOS = 6;
const SUPPORT_EMAIL = "hello@yogafoundersnetwork.com";

export interface EditableValues {
  description: string;
  tagline: string;
  yoga_styles: string[];
  experience_levels: string[];
  languages: string[];
  yoga_alliance_id: string;
  website: string;
  phone: string;
  address: string;
  social_instagram: string;
  social_facebook: string;
  social_youtube: string;
  social_tiktok: string;
  images: string[];
}

type Props = {
  name: string;
  type: string;
  initial: EditableValues;
} & ({ token: string; slug?: undefined } | { slug: string; token?: undefined });

const INPUT =
  "w-full px-4 py-3 rounded-xl bg-surface-low font-sans text-sm text-on-surface placeholder:text-on-surface-variant/50 outline-none focus:ring-2 focus:ring-primary/20 transition-all";
const LABEL = "block font-sans text-sm font-semibold text-on-surface mb-2";
const CARD = "bg-surface-card rounded-2xl p-8 space-y-6";

export default function EditListingForm({ name, type, initial, token, slug }: Props) {
  const [form, setForm] = useState<EditableValues>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reasons, setReasons] = useState<string[]>([]);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof EditableValues>(key: K, value: EditableValues[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSavedUrl(null);
  };

  const toggle = (key: "yoga_styles" | "experience_levels" | "languages", label: string) =>
    set(key, form[key].includes(label) ? form[key].filter((s) => s !== label) : [...form[key], label]);

  const choices: { key: "yoga_styles" | "experience_levels" | "languages"; title: string; options: readonly string[] }[] = [
    { key: "yoga_styles", title: "Yoga Styles", options: YOGA_CATEGORIES.map((c) => c.label) },
    ...(type === "school" ? [{ key: "experience_levels" as const, title: "Certification Hours", options: SCHOOL_CERTIFICATIONS }] : []),
    ...(type === "product" ? [{ key: "experience_levels" as const, title: "Product Category", options: PRODUCT_CATEGORIES }] : []),
    { key: "languages", title: "Languages", options: LISTING_LANGUAGES },
  ];

  const handlePhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError("");
    const batch = Array.from(files).slice(0, MAX_PHOTOS - form.images.length);
    if (batch.length === 0) {
      setUploadError(`You can have up to ${MAX_PHOTOS} photos.`);
      return;
    }
    setUploading(true);
    try {
      for (let file of batch) {
        if (file.size > 3.5 * 1024 * 1024) file = await compressImage(file);
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/business/upload-photo", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setUploadError(data.error ?? "Upload failed. Please try again.");
          continue;
        }
        setForm((f) => ({ ...f, images: [...f.images, data.url].slice(0, MAX_PHOTOS) }));
        setSavedUrl(null);
      }
    } catch {
      setUploadError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removePhoto = (url: string) => set("images", form.images.filter((u) => u !== url));
  const makeFirst = (url: string) => set("images", [url, ...form.images.filter((u) => u !== url)]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setReasons([]);
    setSavedUrl(null);
    try {
      const res = await fetch("/api/business/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(token ? { token } : { slug }), ...form }),
      });
      const data = await res.json();
      if (res.ok) {
        setSavedUrl(data.url);
      } else {
        setError(data.error ?? "Something went wrong. Please try again.");
        setReasons(Array.isArray(data.reasons) ? data.reasons : []);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const social: [keyof EditableValues, string, string][] = [
    ["social_instagram", "Instagram", "https://instagram.com/yourhandle"],
    ["social_facebook", "Facebook", "https://facebook.com/yourpage"],
    ["social_youtube", "YouTube", "https://youtube.com/@yourchannel"],
    ["social_tiktok", "TikTok", "https://tiktok.com/@yourhandle"],
  ];

  return (
    <div>
      <div className="mb-10">
        <h1 className="font-serif text-display-sm text-on-surface mb-3">{name}</h1>
        <p className="font-sans text-sm text-on-surface-variant">
          To change the name, city or listing type, write to{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary underline">{SUPPORT_EMAIL}</a>.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className={CARD}>
          <div>
            <label className={LABEL}>Description</label>
            <textarea
              rows={7}
              value={form.description}
              maxLength={LISTING_LIMITS.description}
              onChange={(e) => set("description", e.target.value)}
              className={`${INPUT} resize-none`}
            />
            <p className="text-xs text-on-surface-variant mt-1 text-right">
              {form.description.length} / {LISTING_LIMITS.description}
            </p>
          </div>
          <div>
            <label className={LABEL}>Tagline</label>
            <input
              type="text"
              value={form.tagline}
              maxLength={160}
              onChange={(e) => set("tagline", e.target.value)}
              className={INPUT}
            />
          </div>
        </div>

        {choices.map(({ key, title, options }) => (
        <div key={title} className="bg-surface-card rounded-2xl p-8">
          <h2 className="font-serif text-xl text-on-surface mb-2">{title}</h2>
          <p className="font-sans text-sm text-on-surface-variant mb-6">Select all that apply.</p>
          <div className="flex flex-wrap gap-2">
            {options.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => toggle(key, label)}
                className={`px-4 py-2 rounded-[2px] font-sans text-sm font-medium transition-all duration-300 ${
                  form[key].includes(label)
                    ? "bg-primary text-white"
                    : "bg-surface-low text-on-surface-variant hover:bg-secondary-container hover:text-primary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        ))}

        <div className={CARD}>
          <div>
            <label className={LABEL}>Website</label>
            <input type="url" value={form.website} placeholder="https://yourstudio.com"
              onChange={(e) => set("website", e.target.value)} className={INPUT} />
          </div>
          <div>
            <label className={LABEL}>Yoga Alliance designation</label>
            <input type="text" value={form.yoga_alliance_id} maxLength={60} placeholder="RYS 200, E-RYT 500"
              onChange={(e) => set("yoga_alliance_id", e.target.value)} className={INPUT} />
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className={LABEL}>Phone</label>
              <input type="text" value={form.phone} maxLength={40}
                onChange={(e) => set("phone", e.target.value)} className={INPUT} />
            </div>
            <div>
              <label className={LABEL}>Street Address</label>
              <input type="text" value={form.address} maxLength={200}
                onChange={(e) => set("address", e.target.value)} className={INPUT} />
            </div>
          </div>
          {social.map(([key, label, placeholder]) => (
            <div key={key}>
              <label className={LABEL}>{label}</label>
              <input type="url" value={form[key] as string} placeholder={placeholder}
                onChange={(e) => set(key, e.target.value)} className={INPUT} />
            </div>
          ))}
        </div>

        <div className="bg-surface-card rounded-2xl p-8">
          <h2 className="font-serif text-xl text-on-surface mb-2">Photos</h2>
          <p className="font-sans text-sm text-on-surface-variant mb-6">
            Up to {MAX_PHOTOS} photos. The first one is the cover image.
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {form.images.map((url, i) => (
              <div key={url}>
                <div className="relative aspect-square rounded-[2px] overflow-hidden border border-outline-variant">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                  {i === 0 && (
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-[2px] bg-primary text-primary-on font-sans text-[9px] font-extrabold tracking-[0.1em] uppercase">
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removePhoto(url)}
                    aria-label={`Remove photo ${i + 1}`}
                    className="absolute top-1 right-1 p-1 rounded-full bg-primary/80 text-primary-on hover:bg-primary transition-colors"
                  >
                    <X size={12} />
                  </button>
                </div>
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => makeFirst(url)}
                    className="mt-1 font-sans text-[11px] font-semibold text-primary hover:underline"
                  >
                    Make first
                  </button>
                )}
              </div>
            ))}
            {form.images.length < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="aspect-square rounded-[2px] border border-dashed border-outline-variant flex flex-col items-center justify-center gap-1.5 text-on-surface-variant hover:border-primary hover:text-on-surface transition-colors disabled:opacity-60"
              >
                {uploading ? (
                  <span className="w-5 h-5 border-2 border-on-surface-variant border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <ImagePlus size={20} />
                    <span className="font-sans text-[11px] font-semibold">Add photo</span>
                  </>
                )}
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => handlePhotos(e.target.files)}
          />
          {uploadError && <p className="font-sans text-sm text-red-700 mt-4">{uploadError}</p>}
          <p className="font-sans text-xs text-on-surface-variant/60 mt-4">JPEG, PNG, or WebP, up to 5 MB each.</p>
        </div>

        {error && (
          <div role="alert" className="font-sans text-sm text-red-700">
            <p>{error}</p>
            {reasons.length > 0 && (
              <ul className="list-disc pl-5 mt-2 space-y-1">
                {reasons.map((r) => <li key={r}>{r}</li>)}
              </ul>
            )}
          </div>
        )}

        {savedUrl && (
          <p role="status" className="font-sans text-sm text-on-surface">
            Saved. Your listing is updated.{" "}
            <a href={savedUrl} className="text-primary underline">View your listing</a>
          </p>
        )}

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center justify-center px-8 py-3.5 rounded-[2px] font-sans font-semibold text-sm text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{ background: "#231E17" }}
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  );
}
