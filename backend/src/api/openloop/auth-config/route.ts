import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { Modules } from "@medusajs/framework/utils";
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const keys = await req.scope
    .resolve(Modules.API_KEY)
    .listApiKeys({ type: "publishable", title: "Openloop storefront" });
  res.json({
    publishableKey: keys[0]?.token,
    google: Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
    ),
  });
}
