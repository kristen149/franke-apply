import { resolvePaddlePrice } from "@/utils/payments.functions";

const clientToken = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN as string | undefined;

declare global {
  interface Window {
    Paddle: any;
  }
}

export function getPaddleEnvironment(): "sandbox" | "live" {
  return clientToken?.startsWith("test_") ? "sandbox" : "live";
}

let paddleInitialized = false;

export async function initializePaddle(onCheckoutCompleted?: (data: any) => void) {
  if (!clientToken) {
    throw new Error("Payments client token is not set");
  }
  if (paddleInitialized) return;

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://cdn.paddle.com/paddle/v2/paddle.js"]',
    );
    if (existing && window.Paddle) return resolve();
    const script = existing ?? document.createElement("script");
    if (!existing) {
      script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
      document.head.appendChild(script);
    }
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Paddle.js"));
  });

  const paddleJsEnv = getPaddleEnvironment() === "sandbox" ? "sandbox" : "production";
  window.Paddle.Environment.set(paddleJsEnv);
  window.Paddle.Initialize({
    token: clientToken,
    eventCallback: (event: any) => {
      if (event?.name === "checkout.completed" && onCheckoutCompleted) {
        onCheckoutCompleted(event.data);
      }
    },
  });
  paddleInitialized = true;
}

export async function getPaddlePriceId(priceId: string): Promise<string> {
  const environment = getPaddleEnvironment();
  return resolvePaddlePrice({ data: { priceId, environment } });
}
