import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const environment = Object.fromEntries(
  readFileSync(new URL("../backend/.env", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);
const base = "http://127.0.0.1:9000";
let token = "";
async function request(path, body, authenticated = false, expected = 200) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(authenticated ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  assert.equal(response.status, expected, `${path}: ${JSON.stringify(result)}`);
  return result;
}
await request("/admin/openloop", undefined, false, 401);
const login = await request("/auth/user/emailpass", {
  email: environment.OPENLOOP_ADMIN_EMAIL,
  password: environment.OPENLOOP_ADMIN_PASSWORD,
});
token = login.token;
assert.ok(token);
let admin = await request("/admin/openloop", undefined, true);
let partner = admin.brands.find(
  (brand) => brand.name === "Demo Platform Partner",
);
if (!partner) {
  const created = await request(
    "/openloop/onboard",
    {
      brand: {
        name: "Demo Platform Partner",
        contact: "Demo Partner",
        email: "marketplace-check@openloop.example",
        city: "Jaipur",
        category: "Clothing",
        story: "A sample partner for marketplace integration checks.",
        shippingDays: 3,
        returnsDays: 7,
      },
    },
    false,
    201,
  );
  partner = created.brand;
}
const sample = admin.catalog.find(
  (product) => product.name === "Purple Red Brelove Shirt",
);
const product = {
  ...sample,
  managed: true,
  name: "Marketplace Integration Shirt",
  slug: "brand-marketplace-integration-shirt",
  sku: "OPENLOOP-CHECK-001",
  brandId: partner.id,
  brand: partner.name,
  amount: 2500,
  stock: 5,
  published: true,
  sizes: ["S", "M"],
  gallery: [sample.image, sample.alternate],
};
if (partner.status === "Approved")
  await request(
    "/admin/openloop",
    {
      action: "review",
      id: partner.id,
      status: "Changes requested",
      note: "Integration fixture: approval gate check.",
    },
    true,
  );
await request("/admin/openloop", { action: "product", product }, true, 400);
await request(
  "/admin/openloop",
  {
    action: "review",
    id: partner.id,
    status: "Approved",
    note: "Demo partner approved.",
  },
  true,
);
admin = await request("/admin/openloop", { action: "product", product }, true);
assert.ok(admin.products.some((item) => item.slug === product.slug));
let live = await request("/openloop/catalog");
assert.ok(live.catalog.some((item) => item.slug === product.slug));
admin = await request(
  "/admin/openloop",
  { action: "product", product: { ...product, stock: 8, amount: 2600 } },
  true,
);
assert.equal(
  admin.products.find((item) => item.slug === product.slug).stock,
  8,
);
const { cartId } = await request(
  "/openloop/cart",
  {
    lines: [
      { name: sample.name, size: sample.sizes[0], quantity: 1 },
      { name: product.name, size: "M", quantity: 1 },
    ],
    customer: {
      name: "Demo Customer",
      email: "demo@openloop.example",
      address: "Demo Studio",
      city: "Delhi",
      postal: "110001",
    },
    coupon: "OPEN10",
    note: "Marketplace integration check: no real payment or shipment.",
  },
  false,
  201,
);
const { order } = await request("/openloop/checkout", { cartId });
assert.equal(order.total, 17550);
assert.equal(order.discount, 1950);
assert.equal(order.medusaOrderIds.length, 2);
assert.equal(
  (await request("/openloop/checkout", { cartId })).order.id,
  order.id,
);
await request(
  "/admin/openloop",
  { action: "product", product: { ...product, published: false } },
  true,
);
live = await request("/openloop/catalog");
assert.ok(!live.catalog.some((item) => item.slug === product.slug));
console.log(
  "Passed: authentication, authorization, onboarding, approval gate, product/offer creation, price/stock updates, publication, multi-seller cart, promotion, two split orders, idempotent checkout, draft visibility.",
);
console.log(
  `Demo order group: ${order.id}; total INR ${order.total}; seller orders: ${order.medusaOrderIds.length}.`,
);
