import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { Modules, MedusaError } from "@medusajs/framework/utils";
import { customerOrder } from "../../../../lib/customer-order";
import { randomUUID } from "node:crypto";
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const order = await customerOrder(req, req.query.id);
  res.setHeader("Cache-Control", "private, no-store");
  const stored = order.metadata?.serviceRequest as
    Record<string, unknown> | undefined;
  if (!stored) return res.json({ request: null });
  const { reviewed_by, ...request } = stored;
  res.json({ request });
}
export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  const { id, kind, reason } = (req.body || {}) as {
    id: string;
    kind: string;
    reason: string;
  };
  if (
    !["return", "exchange"].includes(kind) ||
    typeof reason !== "string" ||
    reason.trim().length < 10 ||
    reason.length > 1000
  )
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Choose return or exchange and provide a reason (10–1000 characters).",
    );
  const order = await customerOrder(req, id);
  if (order.status === "canceled")
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Canceled orders cannot request a return or exchange.",
    );
  const existing = order.metadata?.serviceRequest as
    Record<string, unknown> | undefined;
  if (existing) return res.json({ request: existing });
  const request = {
    id: `REQ-${randomUUID().slice(0, 8).toUpperCase()}`,
    kind,
    reason: reason.trim(),
    status: "Requested",
    created_at: new Date().toISOString(),
  };
  await req.scope.resolve(Modules.ORDER).updateOrders(id, {
    metadata: { ...order.metadata, serviceRequest: request },
  });
  res.status(201).json({ request });
}
