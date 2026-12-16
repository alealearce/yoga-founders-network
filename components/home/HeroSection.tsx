import Link from "next/link";
import { Search } from "lucide-react";
import TeacherPhoto from "@/components/teachers/TeacherPhoto";
import { COPY } from "@/lib/config/site";

export interface HeroTeacher {
  name: string;
  place: string;
  href: string;
  photo: string;
  focus: string;
  quote: string | null;
}

interface HeroSectionProps {
  listingCount: number;
  countryCount: number;
  teacher: HeroTeacher | null;
}

/** One real teacher, and the search. */
export default function HeroSection({ listingCount, countryCount, teacher }: HeroSectionProps) {
  return (
    <section className="border-b border-outline-variant bg-bg">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-24 lg:pt-28 pb-14 lg:pb-20 grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-16 items-end">
        {teacher && (
          <Link href={teacher.href} className="group block lg:order-2 min-w-0">
            <div className="relative aspect-square lg:aspect-[4/5] overflow-hidden rounded-[2px] bg-surface-low">
              <TeacherPhoto src={teacher.photo} alt={teacher.name} focus={teacher.focus} sizes="(max-width: 1024px) 100vw, 600px" priority />
            </div>
            {teacher.quote && (
              <p className="font-serif text-[1.5rem] lg:text-[1.625rem] leading-[1.2] text-on-surface mt-5 [text-wrap:balance]">“{teacher.quote}”</p>
            )}
            <p className="font-sans text-[15px] text-on-surface mt-3">
              <b>{teacher.name}</b>, {teacher.place}.{" "}
              <span className="whitespace-nowrap text-accent-text underline underline-offset-4">Meet {teacher.name.split(" ")[0]}</span>
            </p>
          </Link>
        )}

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
