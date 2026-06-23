export function PaymentTestModeBanner() {
  const isSandbox = import.meta.env.DEV || import.meta.env.VITE_PAYPAL_CLIENT_ID === "sb" || !import.meta.env.VITE_PAYPAL_CLIENT_ID;
  if (!isSandbox) return null;

  return (
    <div className="w-full bg-amber-500/10 border-b border-amber-500/25 px-4 py-2 text-center text-xs text-amber-500 font-medium">
      Payments are in Sandbox mode. Log in with a PayPal Sandbox buyer account to test.
    </div>
  );
}
