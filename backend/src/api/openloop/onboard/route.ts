import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { onboard } from "../../../lib/marketplace";
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  res.status(201).json(await onboard(req.scope, req.body));
}
