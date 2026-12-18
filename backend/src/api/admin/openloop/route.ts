import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import {
  records,
  review,
  upsertProduct,
  importPreview,
} from "../../../lib/marketplace";
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json(await records(req.scope, true));
}
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = req.body as any;
  if (body.action === "import")
    return res.json({
      applicationTokens: await importPreview(req.scope, body.data),
    });
  if (body.action === "product") await upsertProduct(req.scope, body.product);
  else if (body.action === "review")
    await review(req.scope, body.id, body.status, body.note);
  else return res.status(400).json({ message: "Unknown action." });
  res.json(await records(req.scope, true));
}
