// POST /api/verify-payment: same contract as the original site.
// Checks Razorpay's signature against the signed order cookie; for CRM booking links it then sends a
// signed payment proof to the CRM payment service, which marks the booking paid in the dashboard.
import { createHmac, timingSafeEqual } from "node:crypto";
import { json, readJson, cookie, setOrderCookie, parseSession, signProof, bookingPayment, PAYMENT_SERVICE_URL, ORDER_COOKIE_NAME } from "./_lib/payments.js";

const valid = (v) => typeof v === "string" && v.length > 0 && v.length <= 256;
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

export default async function verifyPayment(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  let body;
  try { body = (await readJson(req)) ?? {}; } catch { return json(res, 400, { error: "Invalid payment verification request." }); }
  const { razorpay_payment_id: paymentId, razorpay_order_id: orderId, razorpay_signature: signature } = body;
  if (!valid(paymentId) || !valid(orderId) || !valid(signature)) return json(res, 400, { error: "Missing or invalid payment verification details." });
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) return json(res, 500, { error: "Online payments are temporarily unavailable. Please contact us for assistance." });

  const session = parseSession(cookie(req, ORDER_COOKIE_NAME), secret);
  if (!session || session.order_id !== orderId) { setOrderCookie(res, "", 0); return json(res, 400, { error: "This payment session has expired. Please start a new payment." }); }
  const expected = createHmac("sha256", secret).update(`${session.order_id}|${paymentId}`).digest("hex");
  if (!same(expected, signature)) { setOrderCookie(res, "", 0); return json(res, 400, { error: "Payment verification failed. Please contact us before trying again." }); }

  let bookingConfirmed, dealId, crmSyncError;
  if (session.booking_token) {
    try {
      const { ok, data } = await bookingPayment(session.booking_token);
      if (!ok || !data || !Number.isSafeInteger(data.amount_paise) || data.amount_paise < 100 || data.currency !== "INR") throw new Error(data?.error || "Unable to resolve the booking payment amount.");
      const payload = { token: session.booking_token, order_id: session.order_id, payment_id: paymentId, amount_paise: data.amount_paise, currency: "INR", verified_at: new Date().toISOString() };
      const r = await fetch(PAYMENT_SERVICE_URL, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ action: "confirm", ...payload, proof: signProof(payload, secret) }), signal: AbortSignal.timeout(10000),
      });
      const c = await r.json().catch(() => null);
      if (!r.ok || !c?.confirmed) throw new Error(c?.error || "CRM booking confirmation failed.");
      bookingConfirmed = true; dealId = c.deal_id;
    } catch (e) {
      bookingConfirmed = false;
      crmSyncError = e instanceof Error ? e.message : "CRM booking confirmation failed.";
      console.error("Razorpay payment verified but CRM sync failed.", crmSyncError);
    }
  }
  setOrderCookie(res, "", 0);
  return json(res, 200, {
    verified: true, payment_id: paymentId, order_id: session.order_id,
    ...(bookingConfirmed !== undefined ? { booking_confirmed: bookingConfirmed } : {}),
    ...(dealId ? { deal_id: dealId } : {}),
    ...(crmSyncError ? { crm_sync_pending: true } : {}),
  });
}
