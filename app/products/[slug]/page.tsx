import { notFound } from "next/navigation";
import Storefront from "../../storefront";
import { catalog } from "../../catalog";
export const dynamicParams = false;
export function generateStaticParams() {
  return catalog.map((product) => ({ slug: product.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title: `${catalog.find((product) => product.slug === slug)?.name || "Product"} | Openloop`,
  };
}
export default async function Product({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!catalog.some((product) => product.slug === slug)) notFound();
  return <Storefront view="product" productSlug={slug} />;
}
