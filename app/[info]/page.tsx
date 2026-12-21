import { notFound } from "next/navigation";
import Storefront from "../storefront";
import { informationPages } from "../site-content";
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(informationPages).map((info) => ({ info }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ info: string }>;
}) {
  const { info } = await params;
  if (!informationPages[info]) notFound();
  return { title: `${informationPages[info].title} | ma-shu` };
}
export default async function InformationPage({
  params,
}: {
  params: Promise<{ info: string }>;
}) {
  const { info } = await params;
  if (!informationPages[info]) notFound();
  return <Storefront view="information" informationSlug={info} />;
}
