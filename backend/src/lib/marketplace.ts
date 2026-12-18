import {
  ContainerRegistrationKeys,
  Modules,
  MedusaError,
} from "@medusajs/framework/utils";
import { MercurModules } from "@mercurjs/types";
import {
  createProductsWorkflow,
  updateProductsWorkflow,
  updateInventoryLevelsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows";
import {
  createSellersWorkflow,
  updateSellersWorkflow,
  approveSellerWorkflow,
  suspendSellerWorkflow,
  unsuspendSellerWorkflow,
  createSellerStockLocationsWorkflow,
  createOffersWorkflow,
  updateOffersWorkflow,
} from "@mercurjs/core/workflows";

const invalid = (message: string) => {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message);
};
export async function records(scope: any, admin = false) {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: sellers } = await query.graph({
    entity: "seller",
    fields: ["id", "name", "email", "status", "metadata"],
  });
  const { data: products } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "status",
      "metadata",
      "variants.id",
      "variants.title",
      "variants.sku",
    ],
    pagination: { take: 1000 },
  });
  const brands = sellers
    .filter((s: any) => s.metadata?.openloopBrand)
    .map((s: any) => ({ ...s.metadata.openloopBrand, id: s.id }));
  const mapped = products
    .filter((p: any) => p.metadata?.openloop)
    .map((p: any) => ({
      ...p.metadata.openloop,
      medusaId: p.id,
      variantIds: Object.fromEntries(
        (p.variants || []).map((v: any) => [v.title, v.id]),
      ),
      published: p.status === "published",
      _index: p.metadata.openloopIndex || 0,
    }));
  const visible = mapped
    .filter(
      (p: any) =>
        p.published &&
        (p.brandId === "openloop" ||
          brands.some(
            (b: any) => b.id === p.brandId && b.status === "Approved",
          )),
    )
    .sort((a: any, b: any) => a._index - b._index);
  return {
    catalog: visible,
    products: mapped.filter(
      (p: any) =>
        p.managed && (admin || visible.some((v: any) => v.slug === p.slug)),
    ),
    brands: admin
      ? brands
      : brands
          .filter((b: any) => b.status === "Approved")
          .map(({ id, name, status }: any) => ({ id, name, status })),
  };
}
export async function onboard(scope: any, input: any) {
  const brand = input.brand;
  for (const key of ["name", "contact", "email", "city", "story", "category"])
    if (
      typeof brand?.[key] !== "string" ||
      !brand[key].trim() ||
      brand[key].length > 1200
    )
      invalid(`Invalid brand ${key}.`);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brand.email))
    invalid("Enter a valid contact email.");
  if (
    ![brand.shippingDays, brand.returnsDays].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 90,
    )
  )
    invalid("Invalid dispatch or return window.");
  const query = scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: existing } = await query.graph({
    entity: "seller",
    fields: ["id", "name", "email", "status", "metadata"],
  });
  // Revisions require a server-issued application token, not merely a guessed email.
  const prior = existing.find((s: any) => s.id === input.revisionId);
  if (prior && prior.metadata?.applicationToken !== input.applicationToken)
    invalid("The application reference cannot be verified in this browser.");
  if (
    existing.some(
      (s: any) =>
        s.id !== prior?.id &&
        (s.name.toLowerCase() === brand.name.trim().toLowerCase() ||
          s.email.toLowerCase() === brand.email.toLowerCase()),
    )
  )
    invalid("This brand or contact email already has an application.");
  const application = {
    ...brand,
    name: brand.name.trim(),
    email: brand.email.toLowerCase().trim(),
    status: "Pending review",
    note: "",
    createdAt:
      prior?.metadata?.openloopBrand?.createdAt || new Date().toISOString(),
  };
  const token =
    prior?.metadata?.applicationToken ||
    require("crypto").randomBytes(24).toString("hex");
  let seller: any;
  if (prior) {
    const { result } = await updateSellersWorkflow(scope).run({
      input: {
        selector: { id: prior.id },
        update: {
          name: application.name,
          email: application.email,
          description: application.story,
          metadata: { ...prior.metadata, openloopBrand: application },
        },
      },
    });
    seller = result[0];
  } else {
    const { result } = await createSellersWorkflow(scope).run({
      input: {
        sellers: [
          {
            name: application.name,
            email: application.email,
            currency_code: "inr",
            description: application.story,
            member: { email: application.email },
            metadata: { openloopBrand: application, applicationToken: token },
          },
        ],
      },
    });
    seller = result[0];
  }
  return { brand: { ...application, id: seller.id }, applicationToken: token };
}
export async function review(
  scope: any,
  id: string,
  status: string,
  note: string,
) {
  if (!["Approved", "Changes requested"].includes(status))
    invalid("Invalid review status.");
  if (status === "Changes requested" && !note?.trim())
    invalid("Add a review note.");
  const sellerService = scope.resolve(MercurModules.SELLER);
  const seller = await sellerService.retrieveSeller(id);
  if (!seller.metadata?.openloopBrand)
    invalid("This seller does not have an Openloop application.");
  if (status === "Approved") {
    if (seller.status === "suspended")
      await unsuspendSellerWorkflow(scope).run({ input: { seller_id: id } });
    else if (seller.status !== "open")
      await approveSellerWorkflow(scope).run({ input: { seller_id: id } });
  } else if (seller.status === "open")
    await suspendSellerWorkflow(scope).run({
      input: { seller_id: id, reason: note },
    });
  await updateSellersWorkflow(scope).run({
    input: {
      selector: { id },
      update: {
        metadata: {
          ...seller.metadata,
          openloopBrand: {
            ...seller.metadata.openloopBrand,
            status,
            note: String(note || "").slice(0, 1200),
          },
        },
      },
    },
  });
  if (status !== "Approved") {
    const data = await records(scope, true);
    for (const p of data.products.filter((p: any) => p.brandId === id))
      await updateProductsWorkflow(scope).run({
        input: {
          products: [
            {
              id: p.medusaId,
              status: "draft",
              metadata: { openloop: { ...p, published: false } },
            },
          ],
        },
      });
  }
}
export async function upsertProduct(
  scope: any,
  raw: any,
  index = 1000,
  managed = true,
) {
  for (const key of [
    "name",
    "slug",
    "sku",
    "category",
    "gender",
    "color",
    "material",
    "collection",
    "brandId",
  ])
    if (
      typeof raw?.[key] !== "string" ||
      !raw[key].trim() ||
      raw[key].length > 300
    )
      invalid(`Invalid product ${key}.`);
  if (
    !Number.isFinite(raw.amount) ||
    raw.amount < 1 ||
    raw.amount > 1e7 ||
    !Number.isInteger(raw.stock) ||
    raw.stock < 0 ||
    raw.stock > 9999
  )
    invalid("Invalid price or stock.");
  if (
    !Array.isArray(raw.sizes) ||
    !raw.sizes.length ||
    raw.sizes.length > 30 ||
    raw.sizes.some((s: any) => typeof s !== "string" || !s.trim())
  )
    invalid("Enter valid product sizes.");
  if (
    !Array.isArray(raw.gallery) ||
    raw.gallery.length > 10 ||
    raw.gallery.some(
      (image: any) =>
        typeof image !== "string" ||
        image.length > 900000 ||
        !/^(\/assets\/|data:image\/(jpeg|png|webp);base64,|http:\/\/127\.0\.0\.1:9000\/static\/)/.test(
          image,
        ),
    )
  )
    invalid("Invalid product images.");
  const query = scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: stores } = await query.graph({
    entity: "store",
    fields: ["id", "metadata", "default_sales_channel_id"],
  });
  const settings = stores[0].metadata?.openloop;
  if (!settings) invalid("Initialize the marketplace first.");
  const sellerId = raw.brandId === "openloop" ? settings.sellerId : raw.brandId;
  const seller = await scope
    .resolve(MercurModules.SELLER)
    .retrieveSeller(sellerId);
  if (raw.published && seller.status !== "open")
    invalid("Approve the brand before publishing its products.");
  const { data: existing } = await query.graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "handle",
      "metadata",
      "variants.id",
      "variants.title",
      "variants.sku",
    ],
    pagination: { take: 1000 },
  });
  const prior = existing.find((p: any) => p.handle === raw.slug);
  if (
    existing.some(
      (p: any) =>
        p.id !== prior?.id &&
        (p.title.toLowerCase() === raw.name.toLowerCase() ||
          p.metadata?.openloop?.sku?.toLowerCase() === raw.sku.toLowerCase()),
    )
  )
    invalid("Product names and SKUs must be unique.");
  if (prior && prior.title !== raw.name)
    invalid("Existing product names cannot be changed.");
  const product = {
    ...raw,
    brand: seller.name,
    managed,
    published: Boolean(raw.published),
    brandId: raw.brandId,
    price: `₹ ${raw.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  };
  const metadata = {
    ...(prior?.metadata || {}),
    openloop: product,
    openloopIndex: prior?.metadata?.openloopIndex ?? index,
  };
  if (prior) {
    if (raw.sizes.join(",") !== prior.metadata.openloop.sizes.join(","))
      invalid("Create a new product to change its size set.");
    await updateProductsWorkflow(scope).run({
      input: {
        products: [
          {
            id: prior.id,
            status: raw.published ? "published" : "draft",
            metadata,
            variants: prior.variants.map((v: any) => ({
              id: v.id,
              prices: [{ currency_code: "inr", amount: raw.amount }],
            })),
          },
        ],
      },
    });
    const { data: offers } = await query.graph({
      entity: "offer",
      fields: ["id"],
      filters: { variant_id: prior.variants.map((v: any) => v.id) },
    });
    if (offers.length)
      await updateOffersWorkflow(scope).run({
        input: {
          offers: offers.map((offer: any) => ({
            id: offer.id,
            prices: [{ currency_code: "inr", amount: raw.amount }],
          })),
        },
      });
    const inventory = scope.resolve(Modules.INVENTORY);
    const items = await inventory.listInventoryItems({
      sku: prior.variants.map(
        (v: any) =>
          `stock-${v.sku || `${prior.metadata.openloop.sku}-${v.title}-${raw.slug}`}`,
      ),
    });
    if (items.length) {
      const levels = await inventory.listInventoryLevels({
        inventory_item_id: items.map((item: any) => item.id),
      });
      await updateInventoryLevelsWorkflow(scope).run({
        input: {
          updates: levels.map((level: any) => ({
            id: level.id,
            inventory_item_id: level.inventory_item_id,
            location_id: level.location_id,
            stocked_quantity: raw.stock,
          })),
        },
      });
    }
    return product;
  }
  const { result } = await createProductsWorkflow(scope).run({
    input: {
      products: [
        {
          title: raw.name,
          handle: raw.slug,
          status: raw.published ? "published" : "draft",
          description: raw.material,
          thumbnail: raw.image,
          images: raw.gallery.map((url: string) => ({ url })),
          metadata,
          options: [{ title: "Size", values: raw.sizes }],
          sales_channels: [{ id: stores[0].default_sales_channel_id }],
          variants: raw.sizes.map((size: string) => ({
            title: size,
            sku: `${raw.sku}-${size}-${raw.slug}`,
            manage_inventory: false,
            options: { Size: size },
            prices: [{ currency_code: "inr", amount: raw.amount }],
          })),
        },
      ],
    },
  });
  let locations = seller.metadata?.openloopLocations;
  if (!locations) {
    const { result: created } = await createSellerStockLocationsWorkflow(
      scope,
    ).run({
      input: {
        seller_id: sellerId,
        locations: [
          {
            name: `${seller.name} stock`,
            address: {
              address_1: "Demo studio",
              country_code: "in",
              city: seller.metadata?.openloopBrand?.city || "Delhi",
            },
          },
        ],
      },
    });
    locations = created[0].id;
    await linkSalesChannelsToStockLocationWorkflow(scope).run({
      input: { id: locations, add: [stores[0].default_sales_channel_id] },
    });
    await updateSellersWorkflow(scope).run({
      input: {
        selector: { id: sellerId },
        update: {
          metadata: {
            ...(seller.metadata || {}),
            openloopLocations: locations,
          },
        },
      },
    });
  }
  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "sku"],
    filters: { product_id: result[0].id },
  });
  await createOffersWorkflow(scope).run({
    input: {
      offers: variants.map((v: any) => ({
        seller_id: sellerId,
        created_by: settings.memberId,
        variant_id: v.id,
        sku: `offer-${v.sku}`,
        shipping_profile_id: settings.shippingProfileId,
        prices: [{ currency_code: "inr", amount: raw.amount }],
        inventory_items: [
          {
            sku: `stock-${v.sku}`,
            stock_levels: [
              { location_id: locations, stocked_quantity: raw.stock },
            ],
          },
        ],
      })),
    },
  });
  return product;
}
export async function importPreview(scope: any, data: any) {
  if (
    !Array.isArray(data?.brands) ||
    !Array.isArray(data?.products) ||
    data.brands.length > 100 ||
    data.products.length > 500
  )
    invalid("Invalid preview import.");
  const ids: Record<string, string> = {};
  const tokens: Record<string, string> = {};
  for (const brand of data.brands) {
    const current = await records(scope, true);
    let existing = current.brands.find(
      (b: any) => b.name.toLowerCase() === brand.name.toLowerCase(),
    );
    if (!existing) {
      const result = await onboard(scope, { brand });
      existing = result.brand;
      tokens[existing.id] = result.applicationToken;
      if (brand.status === "Approved")
        await review(scope, existing.id, "Approved", brand.note || "");
    } else {
      const seller = await scope
        .resolve(MercurModules.SELLER)
        .retrieveSeller(existing.id);
      if (seller.metadata?.applicationToken)
        tokens[existing.id] = seller.metadata.applicationToken;
    }
    ids[brand.id] = existing.id;
  }
  const current = await records(scope, true);
  for (const product of data.products) {
    if (current.products.some((p: any) => p.slug === product.slug)) continue;
    await upsertProduct(scope, {
      ...product,
      brandId:
        product.brandId === "openloop" ? "openloop" : ids[product.brandId],
    });
  }
  return tokens;
}
