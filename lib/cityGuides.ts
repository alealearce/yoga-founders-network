/**
 * Access to the generated city guides in data/city-guides/.
 *
 * Built by scripts/build-city-guides.mjs and committed, so the pages render
 * from the repo with no request-time database read. Rebuild after listings
 * change:
 *
 *   node scripts/build-city-guides.mjs --write
 */

import index from "@/data/city-guides/index.json";
import g0 from "@/data/city-guides/yoga-studios-new-york.json";
import g1 from "@/data/city-guides/yoga-studios-seattle.json";
import g2 from "@/data/city-guides/yoga-studios-toronto.json";
import g3 from "@/data/city-guides/yoga-studios-los-angeles.json";
import g4 from "@/data/city-guides/yoga-studios-ottawa.json";
import g5 from "@/data/city-guides/yoga-studios-portland.json";
import g6 from "@/data/city-guides/yoga-studios-vancouver.json";
import g7 from "@/data/city-guides/yoga-studios-san-diego.json";
import g8 from "@/data/city-guides/yoga-studios-washington.json";
import g9 from "@/data/city-guides/yoga-studios-san-francisco.json";
import g10 from "@/data/city-guides/yoga-studios-calgary.json";
import g11 from "@/data/city-guides/yoga-studios-chicago.json";
import g12 from "@/data/city-guides/yoga-studios-phoenix.json";
import g13 from "@/data/city-guides/yoga-studios-montreal.json";
import type { CityGuideData } from "@/components/guides/CityGuide";

const GUIDES = [g0, g1, g2, g3, g4, g5, g6, g7, g8, g9, g10, g11, g12, g13] as CityGuideData[];

export type CityGuideSummary = {
  slug: string;
  city: string;
  country: string;
  title: string;
  studioCount: number;
  generatedAt: string;
};

export const CITY_GUIDES = index as CityGuideSummary[];

export function getCityGuide(slug: string): CityGuideData | null {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}

/** The guide covering a city, for cross-linking from listing pages. */
export function guideForCity(city: string | null | undefined): CityGuideSummary | undefined {
  if (!city) return undefined;
  return CITY_GUIDES.find((g) => g.city.toLowerCase() === city.toLowerCase());
}
