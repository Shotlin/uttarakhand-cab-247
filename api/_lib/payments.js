// Shared by the payment endpoints. Ported from the original uttarakhand.cab (Next.js) code so the
// client's CRM keeps working unchanged: the same Supabase payment service, the same signed order
// cookie, and the same ECDSA payment proof (its key is derived from RAZORPAY_KEY_SECRET exactly
// as before, so /api/payment-proof-key returns the identical public key).
import { createECDH, createHash, createHmac, createPrivateKey, sign, timingSafeEqual } from "node:crypto";

export const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL || "https://kciafkplatwxvaevrayd.supabase.co/functions/v1/uc247-payment";
export const ORDER_COOKIE_NAME = "uc247_rzp_order";
export const ORDER_COOKIE_PATH = "/api/verify-payment";
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const MINIMUM_AMOUNT = 100; // ₹1.00 in paise

export function credentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return keyId && keySecret ? { keyId, keySecret } : null;
}

/* ---------- tiny response + body helpers (plain Node functions on Vercel and in Vite dev) ---------- */
export function json(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}
export async function readJson(req, limit = 4096) {
  if (req.body !== undefined && typeof req.body !== "string") return req.body;
  let raw = typeof req.body === "string" ? req.body : "";
  if (!raw) for await (const chunk of req) { raw += chunk; if (raw.length > limit) throw new Error("too large"); }
  return JSON.parse(raw || "null");
}
export function cookie(req, name) {
  const m = String(req.headers.cookie || "").split(/;\s*/).find((c) => c.startsWith(name + "="));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : undefined;
}
export function setOrderCookie(res, value, maxAge) {
  const secure = process.env.VERCEL || process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `${ORDER_COOKIE_NAME}=${value}; Path=${ORDER_COOKIE_PATH}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`);
}
export const clientIp = (req) => String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || "unknown";

/* ---------- per-instance rate limit (same limits as the original) ---------- */
const buckets = new Map();
export function rateLimit(key, max = 30, windowMs = 600000) {
  const now = Date.now(), b = buckets.get(key);
  if (!b || now - b.start > windowMs) { if (buckets.size > 5000) buckets.clear(); buckets.set(key, { n: 1, start: now }); return { allowed: true }; }
  if (b.n >= max) return { allowed: false, retryAfter: Math.max(1, Math.ceil((b.start + windowMs - now) / 1000)) };
  b.n++;
  return { allowed: true };
}

/* ---------- signed order cookie (lib/payment-session.ts) ---------- */
const sessionSig = (secret, payload) => createHmac("sha256", secret).update(payload).digest("base64url");
export function createSession(orderId, bookingToken, secret) {
  const payload = Buffer.from(JSON.stringify({ order_id: orderId, booking_token: bookingToken }), "utf8").toString("base64url");
  return `${payload}.${sessionSig(secret, payload)}`;
}
export function parseSession(value, secret) {
  if (!value) return null;
  const i = value.lastIndexOf(".");
  if (i <= 0) return null;
  const payload = value.slice(0, i), got = Buffer.from(value.slice(i + 1)), want = Buffer.from(sessionSig(secret, payload));
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof p.order_id !== "string" || !p.order_id || p.order_id.length > 256) return null;
    if (p.booking_token !== null && typeof p.booking_token !== "string") return null;
    return { order_id: p.order_id, booking_token: p.booking_token ?? null };
  } catch { return null; }
}

/* ---------- ECDSA payment proof (lib/payment-proof.ts) ---------- */
function deriveKeyMaterial(secret) {
  let priv = createHash("sha256").update(`uc247-payment-proof-v1|${secret}`).digest();
  const ecdh = createECDH("prime256v1");
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try { ecdh.setPrivateKey(priv); break; } catch { priv = createHash("sha256").update(priv).update(String(attempt + 1)).digest(); }
  }
  const pub = ecdh.getPublicKey(undefined, "uncompressed");
  if (pub.length !== 65 || pub[0] !== 4) throw new Error("Unable to derive payment proof public key.");
  return { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33, 65).toString("base64url"), d: priv.toString("base64url") };
}
export function proofPublicJwk(secret) {
  const { d: _private, ...pub } = deriveKeyMaterial(secret);
  return pub;
}
export function signProof(payload, secret) {
  const key = createPrivateKey({ key: deriveKeyMaterial(secret), format: "jwk" });
  return sign("sha256", Buffer.from(JSON.stringify(payload), "utf8"), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");
}

/* ---------- the CRM's payment service and Razorpay ---------- */
export async function bookingPayment(token) {
  const r = await fetch(`${PAYMENT_SERVICE_URL}?token=${encodeURIComponent(token)}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
  const data = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, data };
}
export async function razorpayOrder({ keyId, keySecret }, body) {
  const r = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64"), "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) { const e = new Error("Razorpay order failed"); e.statusCode = r.status; throw e; }
  return data;
}
