"use client";

import { useEffect, useMemo, useState } from "react";
import { catalog, type Product } from "./catalog";
import { sdk, mercur, remoteCommerce } from "./medusa";

export type Brand = {
  id: string;
  name: string;
  contact: string;
  email: string;
  city: string;
  category: string;
  story: string;
  shippingDays: number;
  returnsDays: number;
  status: "Pending review" | "Approved" | "Changes requested";
  note: string;
  createdAt: string;
};
export type ManagedProduct = Product & { brandId: string; published: boolean };
export type CommerceData = {
  brands: Brand[];
  products: ManagedProduct[];
  catalog?: Product[];
};
const key = "openloop-commerce-v1";
const changed = "openloop-commerce-changed";
const empty: CommerceData = { brands: [], products: [] };

export function readCommerce(): CommerceData {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    if (
      !value ||
      !Array.isArray(value.brands) ||
      !Array.isArray(value.products)
    )
      return empty;
    return {
      brands: value.brands.filter(
        (b: Brand) =>
          typeof b.id === "string" &&
          typeof b.name === "string" &&
          ["Pending review", "Approved", "Changes requested"].includes(
            b.status,
          ),
      ),
      products: value.products.filter(
        (p: ManagedProduct) =>
          typeof p.slug === "string" &&
          typeof p.name === "string" &&
          Number.isFinite(p.amount) &&
          Array.isArray(p.gallery) &&
          p.gallery.length > 0 &&
          Array.isArray(p.sizes) &&
          p.sizes.length > 0,
      ),
    };
  } catch {
    return empty;
  }
}
export function writeCommerce(data: CommerceData) {
  localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event(changed));
}
export function notifyCommerce() {
  window.dispatchEvent(new Event(changed));
}
export function useCommerce(admin = false) {
  const [data, setData] = useState<CommerceData>(empty);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const result = remoteCommerce
          ? admin
            ? await mercur.admin.openloop.query()
            : await sdk.client.fetch<CommerceData>("/openloop/catalog")
          : readCommerce();
        if (active) {
          setData(result);
          setReady(true);
          setError("");
        }
      } catch (failure) {
        if (active) {
          setError(
            failure instanceof Error
              ? failure.message
              : "The marketplace is unavailable.",
          );
          setReady(true);
        }
      }
    }
    restore();
    window.addEventListener("storage", restore);
    window.addEventListener(changed, restore);
    return () => {
      active = false;
      window.removeEventListener("storage", restore);
      window.removeEventListener(changed, restore);
    };
  }, [admin]);
  return { data, ready, error };
}
export function marketplaceCatalog(data: CommerceData) {
  if (data.catalog) return data.catalog;
  return [
    ...catalog,
    ...data.products.filter(
      (p) =>
        p.published &&
        (p.brandId === "openloop" ||
          data.brands.some(
            (b) => b.id === p.brandId && b.status === "Approved",
          )),
    ),
  ];
}
export function useCatalog() {
  const { data, ready, error } = useCommerce();
  const products = useMemo(() => marketplaceCatalog(data), [data]);
  return { products, ready: ready && !error, error };
}
