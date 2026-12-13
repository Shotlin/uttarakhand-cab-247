import "./pay.css";

type Result = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open(): void };
  }
}

async function api(data?: object) {
  const response = await fetch("/api/payment", {
    method: data ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Payment service unavailable");
  return response.json();
}

async function checkout() {
  if (!window.Razorpay) {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(reject, 15000);
      script.onload = () => { clearTimeout(timeout); resolve(); };
      script.onerror = () => { clearTimeout(timeout); reject(); };
      document.head.append(script);
    });
  }
  if (!window.Razorpay) throw new Error("Checkout unavailable");
  return window.Razorpay;
}

export default function setupPayment() {
  const form = document.querySelector<HTMLFormElement>(".pay-ticket")!;
  const input = form.querySelector("input")!;
  const button = form.querySelector("button")!;
  const error = form.querySelector<HTMLElement>("#error")!;
  const status = form.querySelector<HTMLElement>(".pay-status")!;
  const help = form.querySelector<HTMLElement>("#help")!;
  const label = button.textContent;
  let retry: (() => Promise<void>) | undefined;

  function reset() {
    button.disabled = input.readOnly = false;
    button.textContent = label;
  }
  api().then(({ test }) => {
    if (test) help.textContent = "Test mode · Minimum ₹1 · No money will move";
    reset();
  }).catch(() => {
    error.textContent = "Razorpay is unavailable. Refresh the page to try again.";
  });

  input.addEventListener("input", () => {
    error.textContent = "";
    input.removeAttribute("aria-invalid");
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled) return;
    if (retry) return retry();
    const value = input.value.trim();
    const [rupees, fraction = ""] = value.split(".");
    const amount = Number(rupees + fraction.padEnd(2, "0"));
    if (!/^\d+(\.\d{1,2})?$/.test(value) || !Number.isSafeInteger(amount) || amount < 100) {
      error.textContent = "Enter at least ₹1 using digits and up to two decimal places.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    error.textContent = status.textContent = "";
    button.disabled = input.readOnly = true;
    button.textContent = "Opening Razorpay…";
    try {
      const Razorpay = await checkout();
      const { key, order, token } = await api({ action: "create", amount });
      const modal = new Razorpay({
        key, order_id: order, amount, currency: "INR",
        name: "Uttarakhand Cab 24/7", description: "Cab fare or booking advance",
        theme: { color: "#1e4a38" },
        modal: { ondismiss() {
          if (retry) return;
          reset();
          status.textContent = "Checkout closed.";
        } },
        handler(result: Result) {
          retry = async () => {
            button.disabled = true;
            button.textContent = "Checking payment…";
            status.textContent = "";
            try {
              const { captured } = await api({ ...result, action: "verify", amount, order, token });
              if (captured) {
                button.textContent = key.startsWith("rzp_test_") ? "Test payment successful ✓" : "Payment received ✓";
                status.textContent = "₹" + value + " · " + result.razorpay_payment_id;
                return;
              }
            } catch { /* Keep the same payment reference for a recheck. */ }
            status.textContent = "Payment unconfirmed. Please don’t pay again. Reference: " + result.razorpay_payment_id;
            button.textContent = "Check payment status";
            button.disabled = false;
          };
          void retry();
        },
      });
      modal.open();
    } catch {
      reset();
      error.textContent = "Razorpay couldn’t open. Please try again.";
    }
  });
}
