import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  Modules,
  MedusaError,
  PromotionActions,
} from "@medusajs/framework/utils";
import {
  createCartWorkflow,
  createPromotionsWorkflow,
  updateCartPromotionsWorkflow,
} from "@medusajs/medusa/core-flows";
import { addOfferToCartWorkflow } from "@mercurjs/core/workflows";
import { records } from "../../../lib/marketplace";
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { lines, customer, coupon, note } = req.body as any;
  if (!Array.isArray(lines) || !lines.length || lines.length > 100)
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Your cart is empty or too large.",
    );
  if (
    !customer ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) ||
    !customer.name?.trim() ||
    !customer.address?.trim() ||
    !customer.city?.trim() ||
    !/^\d{6}$/.test(customer.postal || "")
  )
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Complete your contact and delivery details.",
    );
  const snapshot = await records(req.scope);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const storeService = req.scope.resolve(Modules.STORE);
  const [store] = await storeService.listStores();
  const settings: any = store.metadata.openloop;
  const items = [];
  for (const line of lines) {
    const product = snapshot.catalog.find((p: any) => p.name === line.name);
    if (
      !product ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > product.stock ||
      !product.sizes.includes(line.size)
    )
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `The selected size or quantity is unavailable for ${line.name}.`,
      );
    const variantId = product.variantIds[line.size];
    const { data: offers } = await query.graph({
      entity: "offer",
      fields: ["id"],
      filters: { variant_id: variantId },
    });
    if (!offers[0])
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "The seller offer is unavailable.",
      );
    // This remains a no-shipment demo checkout; no carrier or real payment is invoked.
    items.push({
      offer_id: offers[0].id,
      variant_id: variantId,
      quantity: line.quantity,
      requires_shipping: false,
      metadata: {
        offer_id: offers[0].id,
        openloopName: product.name,
        size: line.size,
        demonstration: true,
      },
    });
  }
  const { result: cart } = await createCartWorkflow(req.scope).run({
    input: {
      region_id: settings.regionId,
      sales_channel_id: store.default_sales_channel_id,
      email: customer.email,
      customer_id: (req as any).auth_context?.actor_id,
      shipping_address: {
        first_name: customer.name,
        address_1: customer.address,
        city: customer.city,
        phone: customer.phone || "",
        postal_code: customer.postal,
        country_code: "in",
      },
      metadata: {
        demonstration: true,
        openloopCustomer: customer,
        openloopNote: String(note || "").slice(0, 2000),
        openloopLines: lines,
      },
    },
  });
  await addOfferToCartWorkflow(req.scope).run({
    input: { cart_id: cart.id, items },
  });
  if (coupon) {
    if (coupon !== "OPEN10")
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Invalid discount code.",
      );
    const promotion = req.scope.resolve(Modules.PROMOTION);
    if (!(await promotion.listPromotions({ code: "OPEN10" })).length)
      await createPromotionsWorkflow(req.scope).run({
        input: {
          promotionsData: [
            {
              code: "OPEN10",
              type: "standard",
              status: "active",
              is_automatic: false,
              application_method: {
                type: "percentage",
                target_type: "order",
                allocation: "across",
                value: 10,
              },
            },
          ],
        },
      });
    await updateCartPromotionsWorkflow(req.scope).run({
      input: {
        cart_id: cart.id,
        promo_codes: ["OPEN10"],
        action: PromotionActions.ADD,
      },
    });
  }
  res.status(201).json({ cartId: cart.id });
}
