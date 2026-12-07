import "server-only";

/**
 * M-Pesa Daraja (Lipa Na M-Pesa Online, STK Push).
 * MPESA_ENV=sandbox uses Safaricom's test environment. MPESA_ENV=production uses live.
 * For local development without a public callback URL, set MPESA_SIMULATE=true:
 * no request is sent to Safaricom and the payment can be confirmed from the boost screen.
 */
const env = process.env.MPESA_ENV === "production" ? "production" : "sandbox";
const base = env === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";

export const mpesa = {
  env,
  simulate: process.env.MPESA_SIMULATE === "true" && env !== "production",
  configured: Boolean(process.env.MPESA_CONSUMER_KEY && process.env.MPESA_CONSUMER_SECRET && process.env.MPESA_SHORTCODE && process.env.MPESA_PASSKEY && process.env.MPESA_CALLBACK_URL && process.env.MPESA_CALLBACK_SECRET),
};

async function token() {
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const res = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${auth}` }, cache: "no-store" });
  if (!res.ok) throw new Error("mpesa_auth_failed");
  return ((await res.json()) as { access_token: string }).access_token;
}

const stamp = () => new Date(Date.now() + 3 * 3600e3).toISOString().replace(/[-:T.Z]/g, "").slice(0, 14); // Nairobi time
const password = (ts: string) => Buffer.from(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${ts}`).toString("base64");

/** phone: 2547XXXXXXXX (no plus). Returns Safaricom's CheckoutRequestID. */
export async function stkPush(opts: { phone: string; amount: number; reference: string; description: string }) {
  const ts = stamp();
  const res = await fetch(`${base}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE, Password: password(ts), Timestamp: ts,
      TransactionType: "CustomerPayBillOnline", Amount: opts.amount, PartyA: opts.phone, PartyB: process.env.MPESA_SHORTCODE, PhoneNumber: opts.phone,
      CallBackURL: `${process.env.MPESA_CALLBACK_URL}?s=${encodeURIComponent(process.env.MPESA_CALLBACK_SECRET!)}`,
      AccountReference: opts.reference.slice(0, 12), TransactionDesc: opts.description.slice(0, 13),
    }),
    cache: "no-store",
  });
  const j = (await res.json()) as { ResponseCode?: string; CheckoutRequestID?: string };
  if (!res.ok || j.ResponseCode !== "0" || !j.CheckoutRequestID) throw new Error("stk_rejected");
  return j.CheckoutRequestID;
}

/** Asks Safaricom for the outcome, in case the callback never arrives. */
export async function stkQuery(checkoutRequestId: string): Promise<{ done: boolean; ok: boolean; reason?: string }> {
  const ts = stamp();
  const res = await fetch(`${base}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: process.env.MPESA_SHORTCODE, Password: password(ts), Timestamp: ts, CheckoutRequestID: checkoutRequestId }),
    cache: "no-store",
  });
  const j = (await res.json()) as { ResultCode?: string; ResultDesc?: string };
  if (j.ResultCode === undefined) return { done: false, ok: false };
  return { done: true, ok: j.ResultCode === "0", reason: j.ResultDesc };
}
