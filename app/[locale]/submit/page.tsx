"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ImagePlus, X } from "lucide-react";
import type { ListingTypeId } from "@/lib/config/site";
import { YOGA_CATEGORIES, SCHOOL_CERTIFICATIONS, PRODUCT_CATEGORIES, LISTING_LANGUAGES } from "@/lib/config/categories";
import CountrySelect from "@/components/ui/CountrySelect";
import ListingPreview from "@/components/submit/ListingPreview";
import SubmitSuccess, { type SubmitResult } from "@/components/submit/SubmitSuccess";
import { compressImage } from "@/lib/utils/compressImage";
import { LISTING_LIMITS } from "@/lib/utils/listing-limits";
import { DRAFT_KEY } from "@/lib/utils/submitStorage";
import { EMPTY_SUBMISSION, type Submission } from "@/lib/listing-submit";

const MAX_PHOTOS = 6;

// Teachers first: they are who the directory is about.
const KINDS: { id: ListingTypeId; choice: string; noun: string; name: string; about: string; hint: string; photo: string }[] = [
  { id: "teacher",  choice: "I'm a teacher",   noun: "Yoga teacher", name: "Your name",     about: "About you",          photo: "A clear photo of your face works best.", hint: "Who do you teach, and what is a class with you like? Two or three sentences." },
  { id: "studio",   choice: "I run a studio",  noun: "Yoga studio",  name: "Studio name",   about: "About the studio",   photo: "Your teachers, your room, or a class.",  hint: "What do you teach, and who comes? Two or three sentences." },
  { id: "school",   choice: "I run a school",  noun: "Yoga school",  name: "School name",   about: "About the school",   photo: "Your teachers, your students, or the place.", hint: "Which trainings do you run, and who teaches them? Two or three sentences." },
  { id: "retreat",  choice: "I host retreats", noun: "Yoga retreat", name: "Retreat name",  about: "About the retreat",  photo: "The place, or the people who lead it.",  hint: "Where is it, who leads it, and what are the days like? Two or three sentences." },
  { id: "workshop", choice: "I run a workshop", noun: "Yoga workshop", name: "Workshop name", about: "About the workshop", photo: "You, or a past workshop.",            hint: "What will people learn, and who leads it? Two or three sentences." },
  { id: "product",  choice: "I make a product", noun: "Yoga product", name: "Product or brand name", about: "About the product", photo: "The product, in use if you can.",   hint: "What is it, and who is it for? Two or three sentences." },
];

const PRICE_RANGES = [
  { value: "$",   label: "$ (budget-friendly)" },
  { value: "$$",  label: "$$ (mid-range)" },
  { value: "$$$", label: "$$$ (premium)" },
];

const LABEL = "block font-sans text-sm font-semibold text-on-surface mb-2";
const INPUT = "w-full px-4 py-3 rounded-[2px] border border-outline-variant bg-surface-card font-sans text-base text-on-surface placeholder:text-on-surface-variant/60 outline-none focus:ring-2 focus:ring-primary/20";

type ListKey = "yoga_styles" | "experience_levels" | "languages";
type TextKey = { [K in keyof Submission]: Submission[K] extends string ? K : never }[keyof Submission];

export default function SubmitPage() {
  const [form, setForm] = useState<Submission>(EMPTY_SUBMISSION);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const restored = useRef(false);

  // A refresh loses nothing; /submit?type=teacher opens on that choice.
  useEffect(() => {
    let next = EMPTY_SUBMISSION;
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (saved) next = { ...EMPTY_SUBMISSION, ...JSON.parse(saved) };
    } catch {}
    const asked = new URLSearchParams(window.location.search).get("type");
    if (KINDS.some((k) => k.id === asked)) next = { ...next, type: asked as string };
    setForm(next);
    restored.current = true;
  }, []);

  useEffect(() => {
    if (!restored.current || result || form === EMPTY_SUBMISSION) return;
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form)); } catch {}
  }, [form, result]);

  const kind = KINDS.find((k) => k.id === form.type);

  const set = (key: TextKey, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const toggle = (key: ListKey, value: string) =>
    setForm((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value] }));
  const choose = (id: string) =>
    // Certification hours and product categories share a column; do not carry one into the other.
    setForm((f) => (f.type === id ? f : { ...f, type: id, experience_levels: [] }));

  const handlePhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError("");
    const batch = Array.from(files).slice(0, MAX_PHOTOS - form.images.length);
    setUploading(true);
    try {
      for (let file of batch) {
        if (file.size > 3.5 * 1024 * 1024) file = await compressImage(file);
        const fd = new FormData();
        fd.append("file", file);
        const res  = await fetch("/api/business/upload-photo", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setUploadError(data.error ?? "That photo did not upload. Please try again.");
          continue;
        }
        setForm((f) => ({ ...f, images: [...f.images, data.url].slice(0, MAX_PHOTOS) }));
      }
    } catch {
      setUploadError("That photo did not upload. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/business/submit", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
      setResult({ name: form.name.trim(), slug: data.slug, token: data.token, url: data.live && data.url ? data.url : null });
      window.scrollTo(0, 0);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (result) return <SubmitSuccess result={result} />;

  const text = (key: TextKey, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={key} className={LABEL}>{label}</label>
      <input id={key} type="text" value={form[key]} onChange={(e) => set(key, e.target.value)} className={INPUT} {...props} />
    </div>
  );

  const chips = (key: ListKey, label: string, options: readonly string[]) => (
    <fieldset>
      <legend className={LABEL}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = form[key].includes(o);
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => toggle(key, o)}
              className={`px-3.5 py-2 rounded-[2px] border font-sans text-sm transition-colors ${
                on ? "bg-primary border-primary text-white" : "bg-surface-card border-outline-variant text-on-surface hover:border-primary"
              }`}>
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <section className="pt-32 pb-24 bg-bg">
      <div className="max-w-5xl mx-auto px-6 lg:px-8">
        <h1 className="font-serif text-display-md text-on-surface mb-4 text-balance">Come and be found.</h1>
        <p className="font-sans text-lg text-on-surface-variant leading-relaxed mb-10">
          Your own page in the network. It is free, and most pages go live right away.
        </p>

        <form onSubmit={handleSubmit}>
          <fieldset className="mb-10">
            <legend className={LABEL}>Which one are you?</legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {KINDS.map((k) => {
                const on = form.type === k.id;
                return (
                  <button key={k.id} type="button" aria-pressed={on} onClick={() => choose(k.id)}
                    className={`px-4 py-4 rounded-[2px] border text-left font-sans text-sm sm:text-base font-semibold transition-colors ${
                      on ? "bg-primary border-primary text-white" : "bg-surface-card border-outline-variant text-on-surface hover:border-primary"
                    }`}>
                    {k.choice}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {kind && (
            <div className="grid lg:grid-cols-[1fr_300px] gap-12 items-start">
              <div className="space-y-7 min-w-0">
                {text("name", kind.name, { required: true, minLength: 2, maxLength: LISTING_LIMITS.name, autoComplete: kind.id === "teacher" ? "name" : "organization" })}
                <div>
                  {text("email", "Email", { type: "email", required: true, autoComplete: "email" })}
                  <p className="font-sans text-sm text-on-surface-variant mt-2">We send your private edit link here. Students see it on your page.</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-5">
                  {text("city", "City", { required: true, minLength: 2, maxLength: 100, placeholder: "Or “Online”" })}
                  <div>
                    <span className={LABEL}>Country</span>
                    <CountrySelect required value={form.country} onChange={(v) => set("country", v)} placeholder="Choose a country" />
                  </div>
                </div>

                <div>
                  <span className={LABEL}>Photo</span>
                  <p className="font-sans text-sm text-on-surface-variant mb-3">{kind.photo} The first one leads your page.</p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {form.images.map((url, i) => (
                      <div key={url} className="relative aspect-square rounded-[2px] overflow-hidden border border-outline-variant">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                        <button type="button" aria-label={`Remove photo ${i + 1}`}
                          onClick={() => setForm((f) => ({ ...f, images: f.images.filter((u) => u !== url) }))}
                          className="absolute top-1 right-1 p-2 rounded-[2px] bg-primary text-white">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    {form.images.length < MAX_PHOTOS && (
                      <button type="button" disabled={uploading} onClick={() => fileInputRef.current?.click()}
                        className="aspect-square rounded-[2px] border border-dashed border-on-surface-variant/50 bg-surface-card flex flex-col items-center justify-center gap-2 font-sans text-sm font-semibold text-on-surface hover:border-primary disabled:opacity-60">
                        {uploading
                          ? <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          : <><ImagePlus size={20} /> Add a photo</>}
                      </button>
                    )}
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden"
                    onChange={(e) => handlePhotos(e.target.files)} />
                  {uploadError && <p role="alert" className="font-sans text-sm text-red-700 mt-3">{uploadError}</p>}
                </div>

                {kind.id === "school" && chips("experience_levels", "Certification hours", SCHOOL_CERTIFICATIONS)}
                {kind.id === "product"
                  ? chips("experience_levels", "Product category", PRODUCT_CATEGORIES)
                  : chips("yoga_styles", kind.id === "teacher" ? "What do you teach?" : "Styles", YOGA_CATEGORIES.map((c) => c.label))}

                <div>
                  <label htmlFor="description" className={LABEL}>{kind.about}</label>
                  <p className="font-sans text-sm text-on-surface-variant mb-3">{kind.hint}</p>
                  <textarea id="description" required minLength={30} rows={5} maxLength={LISTING_LIMITS.description}
                    value={form.description} onChange={(e) => set("description", e.target.value)} className={INPUT} />
                </div>

                <div className="border-t border-b border-outline-variant">
                  <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)}
                    className="w-full flex items-center justify-between gap-4 py-5 text-left">
                    <span>
                      <span className="block font-sans text-base font-semibold text-on-surface">Add more now, or later</span>
                      <span className="block font-sans text-sm text-on-surface-variant mt-1">Website, social links, languages, phone, prices</span>
                    </span>
                    <ChevronDown size={18} className={`shrink-0 transition-transform ${more ? "rotate-180" : ""}`} />
                  </button>
                  {more && (
                    <div className="space-y-6 pb-8">
                      {text("website", "Website", { inputMode: "url", placeholder: "yoursite.com", maxLength: 300, autoCapitalize: "none" })}
                      <div className="grid sm:grid-cols-2 gap-5">
                        {text("social_instagram", "Instagram", { placeholder: "@yourname", maxLength: 300, autoCapitalize: "none" })}
                        {text("social_facebook", "Facebook", { placeholder: "Page name or link", maxLength: 300, autoCapitalize: "none" })}
                        {text("social_youtube", "YouTube", { placeholder: "@yourchannel", maxLength: 300, autoCapitalize: "none" })}
                        {text("social_tiktok", "TikTok", { placeholder: "@yourname", maxLength: 300, autoCapitalize: "none" })}
                        {text("phone", "Phone", { type: "tel", maxLength: 30 })}
                        {text("address", "Street address", { maxLength: 200 })}
                        {text("yoga_alliance_id", "Yoga Alliance designation", { placeholder: "E-RYT 500, RYS 200", maxLength: 60 })}
                        <div>
                          <label htmlFor="price_range" className={LABEL}>Prices</label>
                          <select id="price_range" value={form.price_range} onChange={(e) => set("price_range", e.target.value)} className={INPUT}>
                            <option value="">Not shown</option>
                            {PRICE_RANGES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                          </select>
                        </div>
                      </div>
                      {chips("languages", "Languages", LISTING_LANGUAGES)}
                      <div>
                        <label htmlFor="notes" className={LABEL}>A note to our team (not on your page)</label>
                        <textarea id="notes" rows={3} maxLength={2000} value={form.notes} onChange={(e) => set("notes", e.target.value)} className={INPUT} />
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:hidden">
                  <p className={LABEL}>Your page so far</p>
                  <div className="max-w-xs"><ListingPreview form={form} noun={kind.noun} /></div>
                </div>

                {error && <p role="alert" className="font-sans text-sm text-red-700 border border-red-700 rounded-[2px] px-4 py-3">{error}</p>}

                <button type="submit" disabled={busy || uploading}
                  className="w-full py-4 rounded-[2px] bg-primary font-sans text-base font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed">
                  {busy ? "Publishing your page..." : uploading ? "Photo still uploading..." : "Publish my page"}
                </button>
                <p className="font-sans text-sm text-on-surface-variant">
                  By publishing, you agree to our <a href="/terms" className="underline">Terms of Use</a> and{" "}
                  <a href="/privacy" className="underline">Privacy Policy</a>. A few pages wait for a quick review first.
                </p>
              </div>

              <aside className="hidden lg:block sticky top-28">
                <p className={LABEL}>Your page so far</p>
                <ListingPreview form={form} noun={kind.noun} />
              </aside>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
