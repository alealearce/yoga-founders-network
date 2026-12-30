export type ListingType = 'studio' | 'teacher' | 'school' | 'retreat' | 'product' | 'workshop';

/** One row of data/listings.json: exactly what the public pages show. */
export interface Listing {
  id: string;
  slug: string;
  type: ListingType;
  name: string;
  tagline: string | null;
  description: string | null;
  long_description: string | null;
  logo_url: string | null;
  images: string[];
  website: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  yoga_styles: string[];
  experience_levels: string[];
  languages: string[];
  price_range: string | null;
  social_instagram: string | null;
  social_facebook: string | null;
  social_youtube: string | null;
  social_tiktok: string | null;
  is_featured: boolean;
  is_verified: boolean;
  rating_avg: number;
  rating_count: number;
  yoga_alliance_id: string | null;
  created_at: string;
  updated_at: string;
  /** Slug of this listing's published Member Spotlight, if it has one. */
  story_slug: string | null;
  /** Show images after the first as a Photos section on the listing page.
      Set by hand, one listing at a time, when an owner sends photos. */
  gallery?: boolean;
}

/** What lists and cards need. Long text stays out of list pages. */
export type ListingCardData = Pick<
  Listing,
  | 'id' | 'slug' | 'type' | 'name' | 'tagline' | 'city' | 'country' | 'logo_url' | 'images'
  | 'latitude' | 'longitude' | 'yoga_styles' | 'experience_levels' | 'price_range'
  | 'is_featured' | 'is_verified' | 'rating_avg' | 'rating_count'
>;

/** One row of data/posts.json. */
export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  author: string;
  cover_image: string | null;
  tags: string[];
  reading_time_minutes: number | null;
  category: string | null;
  city: string | null;
  meta_title: string | null;
  meta_description: string | null;
  pull_quote: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PostCard = Omit<BlogPost, 'content'>;
