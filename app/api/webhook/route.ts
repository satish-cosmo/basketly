import { host, signed } from "../../../lib/hosted";
export async function POST(req: Request) {
  const raw = await req.text(),
    event = req.headers.get("x-razorpay-event-id");
  if (
    process.env.BASKETLY_LIVE !== "true" ||
    !event ||
    !signed(
      raw,
      process.env.RAZORPAY_WEBHOOK_SECRET!,
      req.headers.get("x-razorpay-signature") || "",
    )
  )
    return new Response(null, { status: 403 });
  const data = JSON.parse(raw);
  if (data.event === "payment.captured") {
    const p = data.payload.payment.entity;
    if (p.currency !== "INR" || p.status !== "captured")
      return new Response(null, { status: 400 });
    await host()
      .rpc("capture_order", {
        event_id: event,
        provider_id: p.order_id,
        paise: p.amount,
      })
      .throwOnError();
  }
  return Response.json({ ok: true });
}
