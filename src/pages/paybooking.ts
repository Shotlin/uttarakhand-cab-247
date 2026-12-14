import "./pay.css";

type Result = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Booking = { payable?: boolean; amount_paise?: number; currency?: string; route?: string; status?: string; error?: string };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open(): void } } }

const inr = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const post = async (url: string, body: object) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Payment service unavailable");
  return data;
};
async function checkout() {
  if (!window.Razorpay) {
    await new Promise<void>((ok, bad) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      const t = setTimeout(bad, 15000);
      s.onload = () => { clearTimeout(t); ok(); };
      s.onerror = () => { clearTimeout(t); bad(); };
      document.head.append(s);
    });
  }
  if (!window.Razorpay) throw new Error("Checkout unavailable");
  return window.Razorpay;
}

/** /pay/booking/<token>: the payment link the CRM sends for one confirmed booking */
export default function setupBookingPayment() {
  const token = location.pathname.split("/").filter(Boolean)[2] || "";
  const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
  const route = $("#route"), amt = $("#amt"), error = $("#error"), btn = $<HTMLButtonElement>("#go"), status = $(".pay-status");
  const fail = (m: string) => { route.textContent = "This payment link can’t be used"; amt.textContent = ""; error.textContent = m; btn.hidden = true; };

  if (!/^[0-9a-f-]{36}$/i.test(token)) { fail("The payment link looks incomplete. Please ask us to resend it."); return; }
  fetch("/api/payment-request?token=" + encodeURIComponent(token), { signal: AbortSignal.timeout(15000) })
    .then(async (r) => ({ ok: r.ok, d: (await r.json().catch(() => ({}))) as Booking }))
    .then(({ ok, d }) => {
      if (!ok || d.error) return fail(d.error || "We couldn’t load this booking.");
      route.textContent = d.route || "Cab booking";
      if (!d.payable || !d.amount_paise) return fail(d.status === "paid" ? "This booking is already paid. Thank you!" : "This booking has no payment pending.");
      amt.textContent = inr(d.amount_paise);
      btn.disabled = false;
    })
    .catch(() => fail("We couldn’t load this booking. Please refresh, or call us."));

  btn.addEventListener("click", async () => {
    if (btn.disabled) return;
    error.textContent = status.textContent = "";
    btn.disabled = true; btn.textContent = "Opening Razorpay…";
    const reset = () => { btn.disabled = false; btn.textContent = "Pay with Razorpay →"; };
    try {
      const Razorpay = await checkout();
      const o = await post("/api/create-order", { booking_token: token });
      new Razorpay({
        key: o.key, order_id: o.order_id, amount: o.amount, currency: o.currency,
        name: "Uttarakhand Cab 24/7", description: o.route || "Cab booking", theme: { color: "#1e4a38" },
        modal: { ondismiss() { reset(); status.textContent = "Checkout closed."; } },
        handler(result: Result) {
          btn.textContent = "Checking payment…";
          post("/api/verify-payment", result).then((v) => {
            btn.textContent = String(o.key).startsWith("rzp_test_") ? "Test payment successful ✓" : "Payment received ✓";
            status.textContent = (v.booking_confirmed === false ? "Paid. Our team will confirm your booking shortly. " : "Booking confirmed. ") + "Reference: " + result.razorpay_payment_id;
          }).catch(() => { status.textContent = "Payment unconfirmed. Please don’t pay again. Reference: " + result.razorpay_payment_id; btn.textContent = "Contact us"; btn.disabled = true; });
        },
      }).open();
    } catch (e) { reset(); error.textContent = e instanceof Error && e.message ? e.message : "Razorpay couldn’t open. Please try again."; }
  });
}
