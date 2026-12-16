import type { EditableValues } from "./EditListingForm";

// Null-safe copy of a listing row's editable columns for the form.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toEditableValues(l: any): EditableValues {
  return {
    description: l.description ?? "",
    tagline: l.tagline ?? "",
    yoga_styles: l.yoga_styles ?? [],
    experience_levels: l.experience_levels ?? [],
    languages: l.languages ?? [],
    yoga_alliance_id: l.yoga_alliance_id ?? "",
    website: l.website ?? "",
    phone: l.phone ?? "",
    address: l.address ?? "",
    social_instagram: l.social_instagram ?? "",
    social_facebook: l.social_facebook ?? "",
    social_youtube: l.social_youtube ?? "",
    social_tiktok: l.social_tiktok ?? "",
    images: l.images ?? [],
  };
}

export const EDIT_COLUMNS =
  "id, name, slug, type, status, owner_id, description, tagline, yoga_styles, experience_levels, languages, yoga_alliance_id, website, phone, address, " +
  "social_instagram, social_facebook, social_youtube, social_tiktok, images";
