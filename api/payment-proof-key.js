// GET /api/payment-proof-key: the public key the CRM payment service uses to check payment proofs.
import { json, proofPublicJwk } from "./_lib/payments.js";

export default function paymentProofKey(req, res) {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) return json(res, 503, { error: "Payment verification key unavailable." });
  try { return json(res, 200, { algorithm: "ECDSA_P256_SHA256", key: proofPublicJwk(secret) }); }
  catch { return json(res, 503, { error: "Payment verification key unavailable." }); }
}
