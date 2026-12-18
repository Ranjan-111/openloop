import Storefront from "../../storefront";
import { collectionSlugs } from "../../catalog";
export const dynamicParams = false;
export function generateStaticParams() {
  return collectionSlugs.map((slug) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return { title: `${slug.replace(/-/g, " ")} | Openloop` };
}
export default async function Collection({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <Storefront view="listing" collection={slug} />;
}
