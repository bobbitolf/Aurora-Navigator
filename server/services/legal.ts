import * as fs from "fs";
import * as path from "path";

const LEGAL_DIR = path.resolve(process.cwd(), "shared/legal");

export type LegalDoc = {
  slug: string;
  title: string;
  version: string;
  effectiveDate: string;
  summary?: string;
  body: string;
};

export type LegalDocSummary = Omit<LegalDoc, "body">;

const META_RE = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/;

function parseDoc(slug: string, raw: string): LegalDoc {
  const m = raw.match(META_RE);
  if (!m) {
    return { slug, title: slug, version: "1", effectiveDate: "", body: raw };
  }
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i <= 0) continue;
    const key = line.slice(0, i).trim();
    const val = line
      .slice(i + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    meta[key] = val;
  }
  return {
    slug,
    title: meta.title ?? slug,
    version: meta.version ?? "1",
    effectiveDate: meta.effectiveDate ?? "",
    summary: meta.summary,
    body: m[2].trim(),
  };
}

export function listLegalDocs(): LegalDocSummary[] {
  if (!fs.existsSync(LEGAL_DIR)) return [];
  return fs
    .readdirSync(LEGAL_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.replace(/\.md$/, "");
      const raw = fs.readFileSync(path.join(LEGAL_DIR, f), "utf-8");
      const { body: _omit, ...rest } = parseDoc(slug, raw);
      return rest;
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

export function getLegalDoc(slug: string): LegalDoc | null {
  // Whitelist to safe filename chars to prevent traversal.
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const filePath = path.join(LEGAL_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  return parseDoc(slug, raw);
}
