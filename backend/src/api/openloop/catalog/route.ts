import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { records } from "../../../lib/marketplace";
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json(await records(req.scope));
}
