import Image from "next/image";
import { Search } from "lucide-react";
import { COPY } from "@/lib/config/site";

interface HeroSectionProps {
  listingCount: number;
  countryCount: number;
}

// Stock: Marea Wellness on Unsplash (free licence), unsplash.com/photos/IvtDTZQM8tQ.
// She is not a listed teacher, so never put a name or a quote beside this photo.
const HERO_PHOTO = "/images/hero-teacher-class.jpg";

/** A teacher in front of the class, and the search. */
export default function HeroSection({ listingCount, countryCount }: HeroSectionProps) {
  return (
    <section className="border-b border-outline-variant bg-bg">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-24 lg:pt-28 pb-14 lg:pb-20 grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-16 items-end">
        <div className="relative aspect-square lg:aspect-[4/5] lg:order-2 min-w-0 overflow-hidden rounded-[2px] bg-surface-low">
          <Image
            src={HERO_PHOTO}
            alt="A yoga teacher, seen from behind with both arms raised, leads a class outdoors"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 600px"
            className="object-cover object-[50%_55%]"
          />
        </div>

        <div className="min-w-0 lg:order-1">
          <h1 className="font-serif text-[clamp(3.25rem,8vw,6.5rem)] leading-[0.98] tracking-[-0.01em] text-on-surface [text-wrap:balance]">
            {COPY.hero.headline}
          </h1>
          <p className="font-sans text-lg text-on-surface-variant leading-relaxed mt-6 max-w-md">{COPY.hero.subheadline}</p>

          {/* Plain GET form so the hero stays a server component. */}
          <form action="/search" method="get" className="mt-10 flex items-center gap-4 border-b-2 border-on-surface pb-3.5">
            <Search size={22} className="flex-shrink-0 text-on-surface" aria-hidden="true" />
            <input
              type="text"
              name="q"
              placeholder={COPY.searchPlaceholder}
              aria-label="Search the directory"
              className="flex-1 min-w-0 bg-transparent font-serif text-[clamp(1.125rem,2.2vw,1.5rem)] text-on-surface placeholder:text-on-surface-variant outline-none"
            />
            <button type="submit" className="flex-shrink-0 px-6 py-3 rounded-[2px] font-sans text-sm font-bold bg-primary text-primary-on hover:bg-primary-container transition-colors duration-300">
              Search
            </button>
          </form>
          <p className="font-sans text-sm text-on-surface-variant mt-4 tabular-nums">
            {listingCount.toLocaleString("en-US")} listings in {countryCount} countries
          </p>
        </div>
      </div>
    </section>
  );
}
