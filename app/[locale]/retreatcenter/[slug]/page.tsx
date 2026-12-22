export { default, generateMetadata } from "@/app/[locale]/listing/[slug]/page";

// Route settings cannot be re-exported; each route states it.
export const dynamic = "force-dynamic";
