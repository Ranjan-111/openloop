import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { getOrderDetailWorkflow } from "@medusajs/core-flows";
import { customerOrder } from "../../../../lib/customer-order";
import { invoicePdf } from "../../../../lib/invoice";
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const owned = await customerOrder(req, req.query.id);
  const { result } = await getOrderDetailWorkflow(req.scope).run({
    input: {
      order_id: owned.id,
      fields: [
        "id",
        "display_id",
        "created_at",
        "status",
        "payment_status",
        "currency_code",
        "total",
        "subtotal",
        "tax_total",
        "shipping_total",
        "discount_total",
        "items.*",
        "shipping_address.*",
      ],
    },
  });
  const pdf = await invoicePdf(result);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="ma-shu-invoice-${owned.id}.pdf"`,
  );
  res.setHeader("Cache-Control", "private, no-store");
  res.send(pdf);
}
