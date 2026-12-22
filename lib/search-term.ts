// Tidies a visitor's search words: letters, numbers, spaces and a few joining
// marks, capped at 100 characters.
export function cleanSearchTerm(raw: string | null | undefined): string {
  return (raw ?? "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s'&.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}
