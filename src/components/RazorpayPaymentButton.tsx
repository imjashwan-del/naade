"use client";

export function RazorpayPaymentButton({
  url = "https://razorpay.me/@mohammadubaidurrehaman",
  amount,
  label = "Pay via Razorpay",
}: {
  url?: string;
  amount?: number;
  label?: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="btn s w-full text-center justify-center flex items-center gap-2 py-3.5 my-3 text-xs font-semibold tracking-wider"
    >
      <span>{label} {amount ? `(₹${amount.toLocaleString("en-IN")})` : ""}</span>
      <span>&rarr;</span>
    </a>
  );
}

export default RazorpayPaymentButton;
