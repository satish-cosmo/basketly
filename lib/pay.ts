type Result = { razorpay_payment_id: string; razorpay_signature: string };
export async function checkout(config: object) {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.append(script);
  });
  const Razorpay = (
    window as unknown as { Razorpay: new (c: object) => { open: () => void } }
  ).Razorpay;
  return new Promise<Result>((resolve, reject) =>
    new Razorpay({
      ...config,
      handler: resolve,
      modal: { ondismiss: reject },
    }).open(),
  );
}
