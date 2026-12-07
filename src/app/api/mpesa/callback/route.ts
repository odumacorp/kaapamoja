import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { settlePayment } from "@/lib/boost";

type Item = { Name: string; Value?: string | number };
type Callback = { Body?: { stkCallback?: { CheckoutRequestID?: string; ResultCode?: number; ResultDesc?: string; CallbackMetadata?: { Item?: Item[] } } } };

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Safaricom posts the payment result here. The URL carries a secret so strangers cannot fake a payment. */
export async function POST(req: Request) {
  const secret = process.env.MPESA_CALLBACK_SECRET;
  const given = new URL(req.url).searchParams.get("s") ?? "";
  if (!secret || !same(given, secret)) return NextResponse.json({ ResultCode: 1, ResultDesc: "Rejected" }, { status: 403 });

  const body = (await req.json().catch(() => null)) as Callback | null;
  const cb = body?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return NextResponse.json({ ResultCode: 1, ResultDesc: "Bad request" }, { status: 400 });

  const items = cb.CallbackMetadata?.Item ?? [];
  const get = (n: string) => items.find((i) => i.Name === n)?.Value;
  await settlePayment(cb.CheckoutRequestID, {
    ok: cb.ResultCode === 0,
    receipt: get("MpesaReceiptNumber") ? String(get("MpesaReceiptNumber")) : undefined,
    amount: get("Amount") != null ? Number(get("Amount")) : undefined,
    reason: cb.ResultDesc,
    cancelled: cb.ResultCode === 1032,
  });
  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
