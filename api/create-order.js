// POST /api/create-order: same contract as the original site.
// Body: { amount (paise), currency: "INR" } for a free-amount payment, or { booking_token } for a CRM booking link,
// in which case the amount comes from the CRM payment service and cannot be changed by the browser.
// Returns { order_id, amount, currency, booking, route, key } and sets the signed order cookie for /api/verify-payment.
import { randomUUID } from "node:crypto";
import { json, readJson, credentials, rateLimit, clientIp, bookingPayment, razorpayOrder, createSession, setOrderCookie, UUID_RE, MINIMUM_AMOUNT } from "./_lib/payments.js";

export default async function createOrder(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  const rl = rateLimit("payment-order:" + clientIp(req));
  if (!rl.allowed) return json(res, 429, { error: "Too many payment attempts. Please try again shortly." }, { "Retry-After": String(rl.retryAfter) });
  let body;
  try { body = (await readJson(req)) ?? {}; } catch { return json(res, 400, { error: "Please enter a valid payment amount." }); }
  const creds = credentials();
  if (!creds) return json(res, 500, { error: "Online payments are temporarily unavailable. Please contact us for assistance." });

  const token = typeof body.booking_token === "string" ? body.booking_token.trim() : null;
  if (token && !UUID_RE.test(token)) return json(res, 400, { error: "Invalid booking payment link." });
  let amount, route = null;
  if (token) {
    try {
      const { ok, data } = await bookingPayment(token);
      if (!ok || !data) throw new Error(data?.error || "Unable to load this booking payment.");
      if (!data.payable) throw new Error("This booking payment is no longer pending.");
      if (!Number.isSafeInteger(data.amount_paise) || data.amount_paise < MINIMUM_AMOUNT || data.currency !== "INR") throw new Error("This booking payment has an invalid amount.");
      amount = data.amount_paise;
      route = typeof data.route === "string" ? data.route : "Cab booking";
    } catch (e) { return json(res, 409, { error: e instanceof Error ? e.message : "Unable to load this booking payment." }); }
  } else {
    const currency = typeof body.currency === "string" ? body.currency.toUpperCase() : "INR";
    if (!Number.isSafeInteger(body.amount) || body.amount < MINIMUM_AMOUNT) return json(res, 400, { error: "Payment amount must be at least ₹1.00." });
    if (currency !== "INR") return json(res, 400, { error: "Only INR payments are supported." });
    amount = body.amount;
  }
  try {
    const order = await razorpayOrder(creds, {
      amount, currency: "INR", receipt: `uc247_${randomUUID().replace(/-/g, "").slice(0, 28)}`,
      notes: token ? { source: "uc247_crm_booking", booking_token: token } : { source: "uttarakhand.cab" },
    });
    if (!order?.id) throw new Error("Razorpay did not return an order ID.");
    setOrderCookie(res, createSession(order.id, token, creds.keySecret), 15 * 60);
    return json(res, 200, { order_id: order.id, amount, currency: "INR", booking: Boolean(token), route, key: creds.keyId });
  } catch (e) {
    if (e?.statusCode === 401) return json(res, 401, { error: "Payment service authentication failed. Please contact us for assistance." });
    return json(res, 500, { error: "Unable to start the payment right now. Please try again or contact us." });
  }
}
