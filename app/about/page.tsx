import type { Metadata } from "next";
import Storefront from "../storefront";

export const metadata: Metadata = { title: "About us | ma-shu" };
export default function AboutPage() {
  return <Storefront view="about" />;
}
