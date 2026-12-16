// The teachers shown by hand on the homepage and the About page, and the
// helpers every teacher page and card uses. Pure: tests/teachers.test.ts.

// Each listing's first image is a photo of the teacher, not a stock photo or a
// logo. Names, places and photos come from the live listing, so a teacher who
// leaves the directory leaves these pages too. `focus` keeps the face in frame.
export const FEATURED_TEACHERS: { slug: string; focus: string; name?: string }[] = [
  { slug: "susan-horning-unity-yoga-vancouver",      focus: "50% 30%" },
  { slug: "ryan-leier-yoga-vancouver",               focus: "72% 50%" },
  { slug: "heartway-yoga-ana-brites-ericeira-haln8", focus: "50% 30%", name: "Ana Brites" },
  { slug: "annette-bailey-yoga-vancouver",           focus: "50% 30%" },
  { slug: "natasha-samson-yoga-vancouver",           focus: "50% 30%" },
  { slug: "rachel-scott-yoga-vancouver",             focus: "45% 50%" },
  { slug: "jessica-wampler-yoga-vancouver",          focus: "28% 50%" },
];

export function teacherFocus(slug: string): string {
  return FEATURED_TEACHERS.find((t) => t.slug === slug)?.focus ?? "50% 30%";
}

// Exact words from each teacher's published Member Spotlight. A quote shows
// only while its spotlight is published.
export const LEAD_STORY = {
  listing: "susan-horning-unity-yoga-vancouver",
  slug: "welcome-susan-horning-unity-yoga-vancouver",
  quote: "When my father was diagnosed with a brain tumour, my mat was the place that held me up as I grieved, grew, and changed.",
  homeQuote: "I left my corporate job to open a yoga centre after watching the tragic passing of my father.",
  name: "Susan Horning",
  place: "Unity Yoga Teahouse, Vancouver",
};

export const STORIES = [
  {
    slug: "welcome-veda-yogshala-rishikesh-uoxdx",
    quote: "My journey into yoga began when I was 13 years old, when I moved to Parmarth Niketan Ashram in Rishikesh.",
    name: "Yogacharya Pushpa Ji",
    place: "Veda Yogshala, Rishikesh",
  },
  {
    slug: "welcome-yoga-kawa-toronto-2tmse",
    quote: "Teaching travellers on a beach in Goa is when I realized I didn’t just want to practice yoga, I wanted to share it.",
    name: "The founder of Yoga Kawa",
    place: "Toronto",
  },
  {
    slug: "welcome-live-like-a-lotus-children-s-yoga-mindfulness-canton-usd37-2",
    quote: "I’ve had kids come up to me at 13 and tell me how much our time together meant to them when they were four, and how it changed the way they handle things today.",
    name: "The founder of Live Like A Lotus",
    place: "Children’s yoga, Canton",
  },
];

/** The first photo that is theirs. A stock photo under a real person's name is not them, so it never counts. */
export function teacherPhoto(images: string[] | null | undefined): string | null {
  return images?.find((url) => !!url && !/^https?:\/\/images\.unsplash\.com\//i.test(url)) ?? null;
}

/** "Susan" for "Susan Horning"; null when the listing is named after a business. */
export function teacherFirstName(name: string): string | null {
  const words = name.trim().split(/\s+/);
  if (words.length < 2 || words.length > 3) return null;
  if (!words.every((w) => /^\p{Lu}[\p{L}'’.-]*$/u.test(w))) return null;
  const business = /^(the|yoga|yogi|yogis|yogshala|studio|school|me|walking|mat|retreats?|center|centre|wellness|shala|taichi|flow|meditation|pilates|healing|with|by)$/i;
  return words.some((w) => business.test(w)) ? null : words[0];
}
