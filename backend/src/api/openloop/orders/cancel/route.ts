import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { cancelOrderWorkflow } from "@medusajs/core-flows";
export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const { id } = req.body as { id?: string };
  if (typeof id !== "string" || !id.startsWith("order_"))
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Choose a valid order.",
    );
  const { data } = await req.scope
    .resolve(ContainerRegistrationKeys.QUERY)
    .graph({
      entity: "order",
      fields: [
        "id",
        "customer_id",
        "status",
        "items.metadata",
        "fulfillments.canceled_at",
      ],
      filters: { id },
    });
  const order = data[0];
  if (!order || order.customer_id !== req.auth_context.actor_id)
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Order not found.");
  if (order.status === "canceled") return res.json({ canceled: true });
  if (
    !order.items?.length ||
    !order.items.every((item: any) => item.metadata?.demonstration === true)
  )
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Online cancellation is available only for local demo orders.",
    );
  if (order.fulfillments?.some((fulfillment: any) => !fulfillment.canceled_at))
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "This order is already being fulfilled. Please contact support.",
    );
  await cancelOrderWorkflow(req.scope).run({ input: { order_id: id } });
  res.json({ canceled: true });
}
