import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import TeacherPhoto from "@/components/teachers/TeacherPhoto";
import { teacherFocus, teacherPhoto } from "@/lib/config/teachers";
import { getListingUrl } from "@/lib/utils/listingUrl";

interface Props {
  slug: string;
  name: string;
  city?: string | null;
  country?: string | null;
  images?: string[] | null;
  yoga_styles?: string[] | null;
  is_verified?: boolean;
  distance?: string | null;
}

/** A teacher: a tall photo, the name, the place, what they teach. No labels on the photo. */
export default function TeacherCard({ slug, name, city, country, images, yoga_styles, is_verified, distance }: Props) {
  const place = [city, country].filter(Boolean).join(", ");
  return (
    <Link href={getListingUrl("teacher", slug)} className="group block min-w-0">
      <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-surface-low">
        <TeacherPhoto src={teacherPhoto(images)} alt={name} focus={teacherFocus(slug)} sizes="(max-width: 1024px) 50vw, 400px" />
      </div>
      <h3 className="font-serif text-[1.375rem] sm:text-[1.625rem] leading-tight text-on-surface group-hover:text-accent-text transition-colors duration-300 mt-4 break-words line-clamp-3">
        {name}
        {is_verified && <BadgeCheck size={16} role="img" aria-label="Verified" className="inline-block ml-1.5 text-accent-text align-baseline" />}
      </h3>
      {(place || distance) && (
        <p className="font-sans text-sm text-on-surface mt-1">{[place, distance].filter(Boolean).join(" · ")}</p>
      )}
      {!!yoga_styles?.length && (
        <p className="font-sans text-sm text-on-surface-variant mt-0.5">{yoga_styles.slice(0, 3).join(", ")}</p>
      )}
    </Link>
  );
}
