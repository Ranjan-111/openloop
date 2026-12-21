import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
export async function customerOrder(
  req: AuthenticatedMedusaRequest,
  id: unknown,
) {
  if (typeof id !== "string" || !id.startsWith("order_"))
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Choose a valid order.",
    );
  const { data } = await req.scope
    .resolve(ContainerRegistrationKeys.QUERY)
    .graph({
      entity: "order",
      fields: ["id", "customer_id", "status", "metadata"],
      filters: { id },
    });
  const order = data[0];
  if (!order || order.customer_id !== req.auth_context.actor_id)
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Order not found.");
  return order;
}
