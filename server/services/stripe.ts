import Stripe from "stripe";

let cachedClient: Stripe | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 1000 * 60 * 30;

type ReplitConnection = {
  settings?: Record<string, unknown>;
};

function getReplitToken(): string | null {
  if (process.env.REPL_IDENTITY) return "repl " + process.env.REPL_IDENTITY;
  if (process.env.WEB_REPL_RENEWAL) return "depl " + process.env.WEB_REPL_RENEWAL;
  return null;
}

async function fetchReplitConnection(): Promise<ReplitConnection | null> {
  const host = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const token = getReplitToken();
  if (!host || !token) return null;
  try {
    const url = `https://${host}/api/v2/connection?include_secrets=true&connector_names=stripe`;
    const resp = await fetch(url, {
      headers: { Accept: "application/json", X_REPLIT_TOKEN: token },
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { items?: ReplitConnection[] };
    return data.items?.[0] ?? null;
  } catch (err) {
    console.warn("[stripe] failed to fetch Replit connection:", (err as Error).message);
    return null;
  }
}

async function fetchStripeSecretKey(): Promise<string | null> {
  if (process.env.STRIPE_SECRET_KEY) return process.env.STRIPE_SECRET_KEY;
  const conn = await fetchReplitConnection();
  if (!conn?.settings) return null;
  const s = conn.settings as Record<string, string | undefined>;
  return s.api_key || s.secret_key || s.STRIPE_SECRET_KEY || null;
}

export async function getStripeWebhookSecret(): Promise<string | null> {
  if (process.env.STRIPE_WEBHOOK_SECRET) return process.env.STRIPE_WEBHOOK_SECRET;
  const conn = await fetchReplitConnection();
  if (!conn?.settings) return null;
  const s = conn.settings as Record<string, string | undefined>;
  return s.webhook_secret || s.STRIPE_WEBHOOK_SECRET || null;
}

export async function getStripePublishableKey(): Promise<string | null> {
  if (process.env.STRIPE_PUBLISHABLE_KEY) return process.env.STRIPE_PUBLISHABLE_KEY;
  const conn = await fetchReplitConnection();
  if (!conn?.settings) return null;
  const s = conn.settings as Record<string, string | undefined>;
  return s.publishable_key || s.STRIPE_PUBLISHABLE_KEY || null;
}

export async function getStripeClient(): Promise<Stripe | null> {
  if (cachedClient && Date.now() - cachedAt < CACHE_TTL_MS) return cachedClient;
  const secret = await fetchStripeSecretKey();
  if (!secret) return null;
  // Intentionally omit `apiVersion` so we always pin to the SDK's compiled
  // `LatestApiVersion`. This is the type-safe path: the Stripe SDK's
  // `StripeConfig.apiVersion` only accepts that literal, and any older
  // string requires unsound casts. The SDK version itself is pinned in
  // package.json, so this is just as deterministic but stays in-types.
  cachedClient = new Stripe(secret, {
    typescript: true,
    appInfo: { name: "PickRV Marketplace", version: "1.0.0", url: "https://pickrv.com" },
  });
  cachedAt = Date.now();
  return cachedClient;
}

export async function requireStripeClient(): Promise<Stripe> {
  const c = await getStripeClient();
  if (!c) {
    const err = new Error(
      "Stripe is not configured. Connect the Stripe integration in Replit or set STRIPE_SECRET_KEY.",
    );
    (err as Error & { status?: number }).status = 503;
    throw err;
  }
  return c;
}

export async function isStripeConfigured(): Promise<boolean> {
  return (await getStripeClient()) !== null;
}

/**
 * Build the public callback URL Stripe redirects vendors back to after
 * Connect Express onboarding completes (or is refreshed).
 */
export function getPublicBaseUrl(): string {
  if (process.env.PUBLIC_APP_URL) return process.env.PUBLIC_APP_URL;
  const domains = process.env.REPLIT_DOMAINS?.split(",").map((d) => d.trim()).filter(Boolean);
  if (domains && domains[0]) return `https://${domains[0]}`;
  if (process.env.REPLIT_DEV_DOMAIN) return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  return "http://localhost:5000";
}
