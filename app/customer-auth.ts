"use client";
import Medusa from "@medusajs/js-sdk";
import { backendUrl } from "./medusa";

export async function customerClient(remember = false) {
  const response = await fetch(`${backendUrl}/openloop/auth-config`);
  if (!response.ok)
    throw new Error("Start the local Medusa backend to sign in.");
  const config = await response.json();
  if (!config.publishableKey)
    throw new Error("Run marketplace setup before signing in.");
  return {
    google: config.google,
    client: new Medusa({
      baseUrl: backendUrl,
      publishableKey: config.publishableKey,
      auth: {
        type: "jwt",
        jwtTokenStorageKey: "ma-shu-customer-token",
        jwtTokenStorageMethod: remember ? "local" : "session",
      },
    }),
  };
}
export async function saveCustomer(client: Medusa, remember: boolean) {
  const { customer } = await client.store.customer.retrieve();
  const storage = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  other.removeItem("ma-shu-customer-token");
  other.removeItem("openloop-customer");
  storage.setItem(
    "openloop-customer",
    JSON.stringify({
      email: customer.email,
      name: [customer.first_name, customer.last_name].filter(Boolean).join(" "),
      offers: false,
    }),
  );
  return customer;
}
