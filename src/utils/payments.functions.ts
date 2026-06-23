import { createServerFn } from "@tanstack/react-start";
import { createOrderOnPayPal, captureOrderOnPayPal } from "@/lib/paypal.server";

export const createPayPalOrder = createServerFn({ method: "POST" })
  .handler(async () => {
    try {
      const orderId = await createOrderOnPayPal();
      return orderId;
    } catch (error: any) {
      console.error("Error creating PayPal order:", error);
      throw new Error(error.message || "Failed to create PayPal order");
    }
  });

export const capturePayPalOrder = createServerFn({ method: "POST" })
  .inputValidator((data: { orderId: string }) => data)
  .handler(async ({ data }) => {
    try {
      const success = await captureOrderOnPayPal(data.orderId);
      return success;
    } catch (error: any) {
      console.error("Error capturing PayPal order:", error);
      throw new Error(error.message || "Failed to capture PayPal order");
    }
  });
