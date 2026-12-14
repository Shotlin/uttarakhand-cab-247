// GET /api/payment-request?token=<uuid>: the booking a CRM payment link points to (route, amount, status).
import { json, bookingPayment, UUID_RE } from "./_lib/payments.js";

export default async function paymentRequest(req, res) {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
  const token = new URL(req.url, "http://x").searchParams.get("token")?.trim() ?? "";
  if (!UUID_RE.test(token)) return json(res, 400, { error: "Invalid booking payment link." });
  try {
    const { status, data } = await bookingPayment(token);
    return json(res, status, data ?? { error: "Invalid payment service response." });
  } catch { return json(res, 503, { error: "Unable to load this booking payment right now." }); }
}
