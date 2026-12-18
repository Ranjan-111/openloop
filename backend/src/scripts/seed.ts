import { readFileSync } from "fs";
import { resolve } from "path";
import type { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import {
  createUserAccountWorkflow,
  createSalesChannelsWorkflow,
  updateStoresWorkflow,
  updateStoresStep,
  createRegionsWorkflow,
  createShippingProfilesWorkflow,
  createApiKeysWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows";
import {
  createSellerAccountWorkflow,
  approveSellerWorkflow,
} from "@mercurjs/core/workflows";
import { MercurModules } from "@mercurjs/types";
import { upsertProduct } from "../lib/marketplace";
const currencies = createWorkflow(
  "openloop-currencies",
  (input: any) =>
    new WorkflowResponse(
      updateStoresStep({
        selector: { id: input.id },
        update: {
          supported_currencies: [{ currency_code: "inr", is_default: true }],
        },
      }),
    ),
);
export default async function seed({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const auth = container.resolve(Modules.AUTH);
  const email = process.env.OPENLOOP_ADMIN_EMAIL!;
  const password = process.env.OPENLOOP_ADMIN_PASSWORD!;
  const { data: users } = await query.graph({
    entity: "user",
    fields: ["id"],
    filters: { email },
  });
  if (!users.length) {
    const registration = await auth.register("emailpass", {
      body: { email, password },
    });
    if (!registration.success || !registration.authIdentity)
      throw new Error("Could not register the local admin.");
    await createUserAccountWorkflow(container).run({
      input: {
        authIdentityId: registration.authIdentity.id,
        userData: { email, first_name: "Openloop", last_name: "Admin" },
      },
    });
  }
  const storeService: any = container.resolve(Modules.STORE);
  const [store] = await storeService.listStores();
  let { data: channels } = await query.graph({
    entity: "sales_channel",
    fields: ["id"],
  });
  if (!channels.length) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: { salesChannelsData: [{ name: "Openloop storefront" }] },
    });
    channels = result;
  }
  await currencies(container).run({ input: { id: store.id } });
  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: { name: "Openloop", default_sales_channel_id: channels[0].id },
    },
  });
  let { data: regions } = await query.graph({
    entity: "region",
    fields: ["id"],
  });
  if (!regions.length) {
    const { result } = await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: "India",
            currency_code: "inr",
            countries: ["in"],
            payment_providers: ["pp_system_default"],
          },
        ],
      },
    });
    regions = result;
  }
  await storeService.updateStores(store.id, {
    default_region_id: regions[0].id,
  });
  let { data: profiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  });
  if (!profiles.length) {
    const { result } = await createShippingProfilesWorkflow(container).run({
      input: { data: [{ name: "Openloop shipping", type: "default" }] },
    });
    profiles = result;
  }
  const sellerService: any = container.resolve(MercurModules.SELLER);
  let sellers = await sellerService.listSellers({ handle: "openloop" });
  if (!sellers.length) {
    const sellerEmail = "studio@openloop.example";
    const registration = await auth.register("emailpass", {
      body: { email: sellerEmail, password },
    });
    if (!registration.success || !registration.authIdentity)
      throw new Error("Could not register the local seller.");
    const { result } = await createSellerAccountWorkflow(container).run({
      input: {
        auth_identity_id: registration.authIdentity.id,
        member_email: sellerEmail,
        first_name: "Openloop",
        seller: {
          name: "Openloop",
          handle: "openloop",
          email: sellerEmail,
          currency_code: "inr",
        },
      },
    });
    await approveSellerWorkflow(container).run({
      input: { seller_id: result.id },
    });
    sellers = [result];
  }
  const { data: members } = await query.graph({
    entity: "member",
    fields: ["id"],
    filters: { email: "studio@openloop.example" },
  });
  await storeService.updateStores(store.id, {
    metadata: {
      ...(store.metadata || {}),
      openloop: {
        sellerId: sellers[0].id,
        memberId: members[0].id,
        shippingProfileId: profiles[0].id,
        regionId: regions[0].id,
      },
    },
  });
  const locations = await container
    .resolve(Modules.STOCK_LOCATION)
    .listStockLocations({});
  for (const location of locations) {
    const { data: linked } = await query.graph({
      entity: "stock_location",
      fields: ["id", "sales_channels.id"],
      filters: { id: location.id },
    });
    if (
      !(linked[0] as any)?.sales_channels?.some(
        (channel: any) => channel.id === channels[0].id,
      )
    )
      await linkSalesChannelsToStockLocationWorkflow(container).run({
        input: { id: location.id, add: [channels[0].id] },
      });
  }
  const keys = container.resolve(Modules.API_KEY);
  const existingKeys = await keys.listApiKeys({ title: "Openloop storefront" });
  if (!existingKeys.length) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: {
        api_keys: [
          { title: "Openloop storefront", type: "publishable", created_by: "" },
        ],
      },
    });
    await linkSalesChannelsToApiKeyWorkflow(container).run({
      input: { id: result[0].id, add: [channels[0].id] },
    });
  }
  const catalog = JSON.parse(
    readFileSync(
      resolve(process.cwd(), "../.runtime/catalog-seed.json"),
      "utf8",
    ),
  );
  const { data: existing } = await query.graph({
    entity: "product",
    fields: ["handle"],
    pagination: { take: 1000 },
  });
  const handles = new Set(existing.map((p: any) => p.handle));
  for (const [index, product] of catalog.entries()) {
    if (handles.has(product.slug)) continue;
    await upsertProduct(
      container,
      { ...product, brandId: "openloop", published: true },
      index,
      false,
    );
    console.log(`Seeded ${index + 1}/${catalog.length}: ${product.name}`);
  }
  console.log("Openloop marketplace initialized.");
}
