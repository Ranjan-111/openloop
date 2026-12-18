import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import {
  Modules,
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import {
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
} from "@medusajs/medusa/core-flows";
import { completeCartWithSplitOrdersWorkflow } from "@mercurjs/core/workflows";
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { cartId } = req.body as any;
  if (typeof cartId !== "string" || !cartId.startsWith("cart_"))
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Invalid checkout reference.",
    );
  const cartService = req.scope.resolve(Modules.CART);
  const cart: any = await cartService.retrieveCart(cartId, {
    relations: ["payment_collection"],
  });
  if (!cart.metadata?.demonstration)
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Only demo checkout is supported.",
    );
  if (!cart.completed_at) {
    const collection =
      cart.payment_collection ||
      (
        await createPaymentCollectionForCartWorkflow(req.scope).run({
          input: { cart_id: cartId },
        })
      ).result;
    const payment = req.scope.resolve(Modules.PAYMENT);
    if (
      !(
        await payment.listPaymentSessions({
          payment_collection_id: collection.id,
        })
      ).length
    )
      await createPaymentSessionsWorkflow(req.scope).run({
        input: {
          payment_collection_id: collection.id,
          provider_id: "pp_system_default",
        },
      });
  }
  const { result } = await completeCartWithSplitOrdersWorkflow(req.scope).run({
    input: { cart_id: cartId },
  });
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: groups } = await query.graph({
    entity: "order_group",
    fields: [
      "id",
      "created_at",
      "orders.id",
      "orders.total",
      "orders.discount_total",
    ],
    filters: { id: result.order_group_id },
  });
  const group: any = groups[0];
  const customer: any = cart.metadata.openloopCustomer;
  res.json({
    order: {
      id: group.id,
      email: customer.email,
      name: customer.name,
      address: [customer.address, customer.city, customer.postal].join(", "),
      date: group.created_at,
      items: cart.metadata.openloopLines,
      note: cart.metadata.openloopNote || "",
      total: group.orders.reduce(
        (sum: number, order: any) => sum + Number(order.total),
        0,
      ),
      discount: group.orders.reduce(
        (sum: number, order: any) => sum + Number(order.discount_total || 0),
        0,
      ),
      status: "Confirmed (demo)",
      medusaOrderIds: group.orders.map((order: any) => order.id),
    },
  });
}
