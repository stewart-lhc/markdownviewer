import { randomBytes } from "node:crypto";
import shareIdPatterns from "@/lib/share/share-id-patterns.json";

const currentStoredShareIdPattern = new RegExp(shareIdPatterns.current);
const historicalStoredShareIdPattern = new RegExp(shareIdPatterns.historical);

function slugifyTitle(title: string) {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");

  return slug || "shared-markdown";
}

export function createStoredShareId(title: string) {
  return `s_${randomBytes(12).toString("hex")}_${slugifyTitle(title)}`;
}

export function isStoredShareIdCandidate(value: string) {
  return (
    currentStoredShareIdPattern.test(value) ||
    historicalStoredShareIdPattern.test(value)
  );
}
