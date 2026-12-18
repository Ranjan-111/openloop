import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { records } from "../../../lib/marketplace";
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { email, applications } = req.body as any;
  const all = await records(req.scope, true);
  const service: any = req.scope.resolve("seller");
  const brands = [];
  for (const brand of all.brands.filter(
    (b: any) => b.email === String(email).toLowerCase(),
  )) {
    const seller = await service.retrieveSeller(brand.id);
    if (applications?.[brand.id] === seller.metadata?.applicationToken)
      brands.push(brand);
  }
  res.json({ brands });
}
