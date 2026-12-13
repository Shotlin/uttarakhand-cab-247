import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";

export default async function payment(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const send = (status, data = {}) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  const { RAZORPAY_KEY_ID: key, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (!key || !secret) return send(503);
  if (req.method === "GET") return send(200, { test: key.startsWith("rzp_test_") });
  if (req.method !== "POST") return send(405);
  if (req.headers["content-type"] !== "application/json") return send(415);
  let body;
  try {
    body = req.body;
    if (body === undefined) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 2048) return send(413);
      }
      body = JSON.parse(raw);
    }
  } catch { return send(400); }
  const { action, amount, order, token, razorpay_order_id, razorpay_payment_id: id, razorpay_signature } = body ?? {};
  if (!Number.isSafeInteger(amount) || amount < 100) return send(400);

  const sign = value => createHmac("sha256", secret).update(value).digest("hex");
  const matches = (value, signature) => typeof signature === "string" &&
    /^[a-f0-9]{64}$/.test(signature) && timingSafeEqual(Buffer.from(sign(value)), Buffer.from(signature));
  async function razorpay(path, data) {
    const response = await fetch("https://api.razorpay.com/v1/" + path, {
      method: data ? "POST" : "GET",
      headers: {
        Authorization: "Basic " + Buffer.from(key + ":" + secret).toString("base64"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Razorpay request failed");
    const result = await response.json();
    if (result.amount !== amount || result.currency !== "INR") throw new Error("Fare mismatch");
    return result;
  }

  try {
    if (action === "create") {
      const { id } = await razorpay("orders", { amount, currency: "INR", receipt: randomUUID() });
      if (!/^order_[a-zA-Z0-9]+$/.test(id)) return send(502);
      // Bind the original order and amount across stateless function invocations.
      return send(200, { key, order: id, token: sign("fare:" + id + ":" + amount) });
    }
    if (action !== "verify") return send(400);
    if (typeof order !== "string" || typeof id !== "string" || !/^pay_[a-zA-Z0-9]+$/.test(id) ||
        order !== razorpay_order_id || !matches("fare:" + order + ":" + amount, token) ||
        !matches(order + "|" + id, razorpay_signature)) return send(403);
    const result = await razorpay("payments/" + id);
    if (result.order_id !== order || result.id !== id) return send(403);
    return send(200, { captured: result.status === "captured" && result.captured === true });
  } catch { return send(502); }
}
