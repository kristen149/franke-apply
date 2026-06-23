declare global {
  interface Window {
    paypal?: any;
  }
}

let paypalPromise: Promise<void> | null = null;

export async function loadPayPalSdk(clientId: string, currency: string = "EUR"): Promise<void> {
  if (typeof window === "undefined") return;
  
  // If already loaded, resolve immediately
  if (window.paypal) return;

  if (!paypalPromise) {
    paypalPromise = new Promise<void>((resolve, reject) => {
      const scriptId = "paypal-sdk-script";
      let script = document.getElementById(scriptId) as HTMLScriptElement;

      if (!script) {
        script = document.createElement("script");
        script.id = scriptId;
        script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${encodeURIComponent(currency)}&intent=capture`;
        script.async = true;
        document.head.appendChild(script);
      }

      script.onload = () => {
        if (window.paypal) {
          resolve();
        } else {
          reject(new Error("PayPal SDK script loaded, but window.paypal is not defined."));
        }
      };

      script.onerror = () => {
        paypalPromise = null;
        reject(new Error("Failed to load PayPal SDK script."));
      };
    });
  }

  return paypalPromise;
}
