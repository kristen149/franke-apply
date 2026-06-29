import { createServerFn } from "@tanstack/react-start";
import ImageKit from "imagekit";

export const getImageKitAuth = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const imagekit = new ImageKit({
        publicKey: process.env.VITE_IMAGEKIT_PUBLIC_KEY || "",
        privateKey: process.env.IMAGEKIT_PRIVATE_KEY || "",
        urlEndpoint: process.env.VITE_IMAGEKIT_URL_ENDPOINT || ""
      });
      return imagekit.getAuthenticationParameters();
    } catch (error: any) {
      console.error("Error generating ImageKit signature:", error);
      throw new Error(error.message || "Failed to generate ImageKit signature");
    }
  });
