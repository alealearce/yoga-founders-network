import { MapPin } from "lucide-react";
import YogaSilhouette from "@/components/ui/YogaSilhouette";
import type { Submission } from "@/lib/listing-submit";

/** The member's page taking shape while they fill in the form. */
export default function ListingPreview({ form, noun }: { form: Submission; noun: string }) {
  const place = [form.city, form.country].filter(Boolean).join(", ");
  return (
    <div className="border border-outline-variant rounded-[2px] bg-surface-card overflow-hidden" aria-hidden="true">
      <div className="aspect-[4/5] bg-surface-low flex items-center justify-center">
        {form.images[0] ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={form.images[0]} alt="" className="w-full h-full object-cover" />
        ) : (
          <YogaSilhouette pose="lotus" size={96} color="#231E17" />
        )}
      </div>
      <div className="p-5">
        <p className="font-sans text-[11px] font-bold tracking-[0.14em] uppercase text-accent-text mb-2">{noun}</p>
        <p className={`font-serif text-2xl leading-tight break-words ${form.name ? "text-on-surface" : "text-on-surface-variant/50"}`}>
          {form.name || "Your name here"}
        </p>
        {place && (
          <p className="flex items-center gap-1.5 font-sans text-sm text-on-surface-variant mt-2">
            <MapPin size={13} className="shrink-0" /> {place}
          </p>
        )}
        {form.yoga_styles.length > 0 && (
          <p className="font-sans text-sm text-on-surface mt-3">{form.yoga_styles.join(" · ")}</p>
        )}
        {form.description && (
          <p className="font-sans text-sm text-on-surface-variant leading-relaxed mt-3 line-clamp-5 whitespace-pre-line break-words">
            {form.description}
          </p>
        )}
      </div>
    </div>
  );
}
