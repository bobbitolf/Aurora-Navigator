/**
 * Local file storage for generated marketplace artifacts (invoice PDFs,
 * commission statements, refund credit notes, etc.).
 *
 * Files are written to `uploads/<bucket>/<id>.pdf`. The returned URL is
 * an opaque, site-relative storage handle that callers persist into the
 * DB (e.g. `invoices.pdf_url`). The `uploads/` directory is *not*
 * exposed as public static — files are served only through authorized
 * API routes that call `resolveStoredPdfPath()` + `res.sendFile()` after
 * access checks. Swap this module for an S3/Cloud Storage adapter later
 * without touching call sites.
 */
import { promises as fs } from "fs";
import path from "path";

const UPLOADS_ROOT = path.resolve(process.cwd(), "uploads");

export type StorageBucket = "invoices" | "statements" | "credit-notes";

function bucketDir(bucket: StorageBucket): string {
  return path.join(UPLOADS_ROOT, bucket);
}

async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

/**
 * Persist a PDF buffer to disk and return the site-relative URL the file
 * is served from. Overwrites any existing file with the same id (so we
 * can regenerate on reissue without leaking stale rows).
 */
export async function savePdf(opts: {
  bucket: StorageBucket;
  id: string;
  data: Buffer;
}): Promise<string> {
  if (!/^[A-Za-z0-9_-]+$/.test(opts.id)) {
    throw new Error(`Unsafe storage id: ${opts.id}`);
  }
  const dir = bucketDir(opts.bucket);
  await ensureDir(dir);
  const fullPath = path.join(dir, `${opts.id}.pdf`);
  await fs.writeFile(fullPath, opts.data);
  return `/uploads/${opts.bucket}/${opts.id}.pdf`;
}

/**
 * Resolve a stored PDF back to an absolute filesystem path so request
 * handlers can stream the file. Returns null if the URL doesn't match
 * the expected `/uploads/<bucket>/<id>.pdf` shape or the file is missing.
 */
export async function resolveStoredPdfPath(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  const match = url.match(/^\/uploads\/(invoices|statements|credit-notes)\/([A-Za-z0-9_-]+)\.pdf$/);
  if (!match) return null;
  const fullPath = path.join(UPLOADS_ROOT, match[1], `${match[2]}.pdf`);
  try {
    await fs.access(fullPath);
    return fullPath;
  } catch {
    return null;
  }
}

export function getUploadsRoot(): string {
  return UPLOADS_ROOT;
}
