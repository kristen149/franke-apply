const getEnv = (key: string): string => {
  const value =
    process.env[key] || (typeof import.meta !== "undefined" && (import.meta as any).env?.[key]);
  if (!value) throw new Error(`${key} is not configured`);
  return value;
};

export function getPayPalBaseUrl(): string {
  const env =
    process.env.PAYPAL_ENV ||
    (typeof import.meta !== "undefined" && (import.meta as any).env?.PAYPAL_ENV) ||
    "sandbox";
  return env === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getPayPalAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) {
    return cachedToken.token;
  }

  const clientId =
    process.env.VITE_PAYPAL_CLIENT_ID ||
    (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_PAYPAL_CLIENT_ID) ||
    "sb";
  const clientSecret = getEnv("PAYPAL_SECRET_KEY");
  const baseUrl = getPayPalBaseUrl();

  // Basic auth header robustly encoded for server environment
  const auth =
    typeof Buffer !== "undefined"
      ? Buffer.from(`${clientId}:${clientSecret}`).toString("base64")
      : btoa(`${clientId}:${clientSecret}`);

  const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${auth}`,
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("Failed to get PayPal access token:", errText);
    throw new Error(`PayPal authentication failed: ${response.statusText}`);
  }

  const data = await response.json();

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return data.access_token;
}

export async function createOrderOnPayPal(): Promise<string> {
  const accessToken = await getPayPalAccessToken();
  const baseUrl = getPayPalBaseUrl();

  const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: {
            currency_code: "EUR",
            value: "7.99",
          },
          description: "frankeApply Premium Subscription (Monthly)",
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("Failed to create PayPal order:", errText);
    throw new Error(`PayPal Order Creation failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.id;
}

export async function captureOrderOnPayPal(orderId: string): Promise<boolean> {
  const accessToken = await getPayPalAccessToken();
  const baseUrl = getPayPalBaseUrl();

  const response = await fetch(`${baseUrl}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error(`Failed to capture PayPal order ${orderId}:`, errText);
    throw new Error(`PayPal Order Capture failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.status === "COMPLETED";
}
