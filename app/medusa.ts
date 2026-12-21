"use client";
import Medusa from "@medusajs/js-sdk";
import { createClient, createTokenStore, bearerAuth } from "@mercurjs/client";
export const backendUrl =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://127.0.0.1:9000";
export const remoteCommerce =
  process.env.NEXT_PUBLIC_COMMERCE_MODE === "medusa";
export const sdk = new Medusa({
  baseUrl: backendUrl,
  debug: false,
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY,
  auth: { type: "jwt", jwtTokenStorageMethod: "memory" },
});
// Session-only tokens; no password or administrator key is shipped to the storefront.
export const adminSession = createTokenStore("openloop-admin-session", {
  getItem: (key) =>
    typeof window === "undefined" ? null : sessionStorage.getItem(key),
  setItem: (key, value) => {
    if (typeof window !== "undefined") sessionStorage.setItem(key, value);
  },
  removeItem: (key) => {
    if (typeof window !== "undefined") sessionStorage.removeItem(key);
  },
});
export const mercur = createClient({
  baseUrl: backendUrl,
  auth: bearerAuth(adminSession),
});
export async function signInAdmin(email: string, password: string) {
  const token = await sdk.auth.login("user", "emailpass", { email, password });
  if (typeof token !== "string")
    throw new Error("Complete authentication before opening the admin portal.");
  adminSession.set(token);
}
export const applications = () => {
  try {
    return JSON.parse(localStorage.getItem("openloop-applications") || "{}");
  } catch {
    return {};
  }
};
export async function placeMarketplaceOrder(input: {
  lines: { name: string; size: string; quantity: number }[];
  customer: {
    email: string;
    name: string;
    address: string;
    city: string;
    postal: string;
    phone?: string;
  };
  coupon: string;
  note: string;
}) {
  const signature = JSON.stringify(input);
  let pending: { signature: string; cartId: string } | null = null;
  try {
    pending = JSON.parse(
      sessionStorage.getItem("openloop-pending-checkout") || "null",
    );
  } catch {
    /* Start a new checkout. */
  }
  if (!pending || pending.signature !== signature) {
    const { cartId } = await sdk.client.fetch<{ cartId: string }>(
      "/openloop/cart",
      {
        method: "POST",
        body: input,
        headers: (() => {
          const token =
            sessionStorage.getItem("ma-shu-customer-token") ||
            localStorage.getItem("ma-shu-customer-token");
          return token ? { Authorization: `Bearer ${token}` } : undefined;
        })(),
      },
    );
    pending = { signature, cartId };
    sessionStorage.setItem(
      "openloop-pending-checkout",
      JSON.stringify(pending),
    );
  }
  return sdk.client.fetch<{
    order: {
      id: string;
      email: string;
      name: string;
      address: string;
      date: string;
      items: { name: string; size: string; quantity: number }[];
      total: number;
      discount: number;
      note: string;
      status: string;
    };
  }>("/openloop/checkout", {
    method: "POST",
    body: { cartId: pending.cartId },
  });
}
