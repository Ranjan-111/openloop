import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import {
  ContainerRegistrationKeys,
  Modules,
  MedusaError,
} from "@medusajs/framework/utils";

type ServiceRequest = {
  id: string;
  kind: "return" | "exchange";
  reason: string;
  status: "Requested" | "Approved" | "Rejected" | "Refunded" | "Shipped";
  created_at: string;
  note?: string;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
};

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const { data } = await req.scope
    .resolve(ContainerRegistrationKeys.QUERY)
    .graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "status",
        "metadata",
        "items.title",
        "items.quantity",
      ],
    });
  const requests = data
    .flatMap((order) => {
      const request = order.metadata?.serviceRequest as
        ServiceRequest | undefined;
      return request
        ? [
            {
              ...request,
              orderId: order.id,
              orderNumber: order.display_id,
              orderStatus: order.status,
              email: order.email,
              items: order.items,
            },
          ]
        : [];
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ requests });
}

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const {
    orderId,
    requestId,
    status,
    note = "",
    carrier = "",
    trackingNumber = "",
    trackingUrl = "",
  } = (req.body || {}) as Record<string, unknown>;
  if (
    typeof orderId !== "string" ||
    !orderId.startsWith("order_") ||
    typeof requestId !== "string" ||
    !["Approved", "Rejected", "Refunded", "Shipped"].includes(String(status)) ||
    typeof note !== "string" ||
    note.length > 1000
  )
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Choose a request, decision and a note of up to 1000 characters.",
    );
  const orders = req.scope.resolve(Modules.ORDER);
  const order = await orders.retrieveOrder(orderId);
  const existing = order.metadata?.serviceRequest as ServiceRequest | undefined;
  if (!existing || existing.id !== requestId)
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Request not found.");
  if (existing.status === status) return res.json({ request: existing });
  const completing =
    (existing.kind === "return" && status === "Refunded") ||
    (existing.kind === "exchange" && status === "Shipped");
  if (
    !(
      existing.status === "Requested" &&
      (status === "Approved" || status === "Rejected")
    ) &&
    !(existing.status === "Approved" && completing)
  )
    throw new MedusaError(
      MedusaError.Types.CONFLICT,
      "This request has already been reviewed. Refresh the list.",
    );
  if (status === "Shipped") {
    if (
      ![carrier, trackingNumber, trackingUrl].every(
        (value) =>
          typeof value === "string" &&
          value.trim().length > 0 &&
          value.length <= 500,
      )
    )
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Add the carrier, tracking number and HTTPS tracking URL.",
      );
    try {
      if (new URL(String(trackingUrl)).protocol !== "https:") throw Error();
    } catch {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Use a valid HTTPS tracking URL.",
      );
    }
  }
  if ((status === "Approved" || completing) && order.status === "canceled")
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Canceled orders cannot be approved. Reject this request instead.",
    );
  const request = {
    ...existing,
    status,
    ...(status === "Shipped"
      ? {
          carrier: String(carrier).trim(),
          trackingNumber: String(trackingNumber).trim(),
          trackingUrl: String(trackingUrl).trim(),
        }
      : {}),
    note: note.trim(),
    reviewed_at: new Date().toISOString(),
    reviewed_by: req.auth_context.actor_id,
  };
  await orders.updateOrders(orderId, {
    metadata: { ...order.metadata, serviceRequest: request },
  });
  res.json({ request });
}
