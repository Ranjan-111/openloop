import {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { Modules } from "@medusajs/framework/utils";
import { createCustomerAccountWorkflow } from "@medusajs/core-flows";
export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse,
) {
  if (req.auth_context.actor_id) return res.json({ created: false });
  const identity = await req.scope
    .resolve(Modules.AUTH)
    .retrieveAuthIdentity(req.auth_context.auth_identity_id, {
      relations: ["provider_identities"],
    });
  const profile = identity.provider_identities?.find(
    (p: any) => p.provider === "google",
  )?.user_metadata;
  if (!profile?.email)
    return res
      .status(400)
      .json({ message: "A verified Google profile is required." });
  await createCustomerAccountWorkflow(req.scope).run({
    input: {
      authIdentityId: identity.id,
      customerData: {
        email: String(profile.email),
        first_name: String(profile.given_name || ""),
        last_name: String(profile.family_name || ""),
      },
    },
  });
  res.json({ created: true });
}
