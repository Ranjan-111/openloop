import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
const base = "http://127.0.0.1:9000";
async function request(path, body, headers = {}, expected = 200) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...headers },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  assert.equal(response.status, expected, data.message);
  return data;
}
const config = await request("/openloop/auth-config");
const email = `local-customer-${Date.now()}@ma-shu.example`;
const password = randomBytes(24).toString("base64url");
const registration = await request("/auth/customer/emailpass/register", {
  email,
  password,
});
const headers = {
  "x-publishable-api-key": config.publishableKey,
  Authorization: `Bearer ${registration.token}`,
};
const created = await request(
  "/store/customers",
  { email, first_name: "Local", last_name: "Tester" },
  headers,
);
assert.equal(created.customer.first_name, "Local");
const login = await request("/auth/customer/emailpass", { email, password });
const current = await request("/store/customers/me", null, {
  ...headers,
  Authorization: `Bearer ${login.token}`,
});
assert.equal(current.customer.id, created.customer.id);
await request(
  "/auth/customer/emailpass",
  { email, password: "incorrect-password" },
  {},
  401,
);
console.log(
  "Passed: customer registration, named profile, email/password login, customer session, incorrect-password rejection.",
);
console.log(
  config.google
    ? "Google provider configured; interactive consent must be checked separately."
    : "Google OAuth is not configured: local client credentials required.",
);
const profileHeaders = { ...headers, Authorization: `Bearer ${login.token}` };
await request(
  "/store/customers/me",
  {
    phone: "+919000000000",
    metadata: {
      profile: {
        address: "Sample street",
        city: "Jaipur",
        state: "Rajasthan",
        postal_code: "302001",
        country: "IN",
        dob: "",
        gender: "",
      },
    },
  },
  profileHeaders,
);
const saved = await request("/store/customers/me", null, profileHeaders);
assert.equal(saved.customer.metadata.profile.city, "Jaipur");
console.log("Passed: profile update and persisted retrieval.");
await request(
  "/store/customers/me/addresses",
  {
    address_name: "Test address",
    first_name: "Local",
    last_name: "Tester",
    address_1: "Sample street",
    city: "Jaipur",
    province: "Rajasthan",
    postal_code: "302001",
    country_code: "in",
    phone: "+919000000000",
    is_default_shipping: true,
  },
  profileHeaders,
);
const withAddress = await request("/store/customers/me", null, profileHeaders);
assert.equal(withAddress.customer.addresses[0].city, "Jaipur");
const { catalog } = await request("/openloop/catalog");
const product = catalog.find((p) => p.category === "Jackets" && p.stock > 10);
const { cartId } = await request(
  "/openloop/cart",
  {
    lines: [{ name: product.name, size: product.sizes[0], quantity: 1 }],
    customer: {
      email,
      name: "Local Tester",
      address: "Sample street",
      city: "Jaipur",
      postal: "302001",
      phone: "+919000000000",
    },
  },
  profileHeaders,
  201,
);
await request("/openloop/checkout", { cartId });
const myOrders = await request("/store/orders", null, profileHeaders);
assert.ok(
  myOrders.orders.length > 0,
  "Signed-in order must be linked to customer",
);
console.log(
  "Passed: saved addresses and authenticated checkout appearing in My Orders.",
);
const initialAddress = withAddress.customer.addresses[0];
await request(
  "/store/customers/me/addresses",
  {
    address_name: "Second address",
    first_name: "Local",
    last_name: "Tester",
    address_1: "Another street",
    city: "Delhi",
    province: "Delhi",
    postal_code: "110001",
    country_code: "in",
  },
  profileHeaders,
);
const addressList = await request("/store/customers/me", null, profileHeaders);
const secondAddress = addressList.customer.addresses.find(
  (a) => a.id !== initialAddress.id,
);
await request(
  `/store/customers/me/addresses/${secondAddress.id}`,
  { city: "New Delhi", is_default_shipping: true },
  profileHeaders,
);
const switched = await request("/store/customers/me", null, profileHeaders);
assert.equal(
  switched.customer.addresses.filter((a) => a.is_default_shipping).length,
  1,
);
assert.equal(
  switched.customer.addresses.find((a) => a.is_default_shipping).city,
  "New Delhi",
);
console.log("Passed: address editing and exclusive default address switching.");
const selectedOrder = myOrders.orders[0];
const detail = await request(
  `/store/orders/${selectedOrder.id}?fields=id,display_id,created_at,status,currency_code,total,payment_status,fulfillment_status,*items,*shipping_address,*fulfillments,*fulfillments.labels`,
  null,
  profileHeaders,
);
assert.equal(detail.order.id, selectedOrder.id);
await request(
  `/store/orders/${selectedOrder.id}`,
  null,
  { "x-publishable-api-key": config.publishableKey },
  401,
);
assert.ok(detail.order.items.length);
assert.equal(detail.order.shipping_address.city, "Jaipur");
await request(
  "/openloop/orders/cancel",
  { id: "order_not_owned" },
  profileHeaders,
  404,
);
await request("/openloop/orders/cancel", { id: selectedOrder.id }, {}, 401);
await request(
  "/openloop/orders/cancel",
  { id: selectedOrder.id },
  profileHeaders,
);
const canceled = await request(
  `/store/orders/${selectedOrder.id}`,
  null,
  profileHeaders,
);
assert.equal(canceled.order.status, "canceled");
await request(
  "/openloop/orders/cancel",
  { id: selectedOrder.id },
  profileHeaders,
);
console.log(
  "Passed: order details, cancellation ownership/authentication, cancel persistence and idempotency.",
);
const otherEmail = `other-${Date.now()}@ma-shu.example`;
const otherRegistration = await request("/auth/customer/emailpass/register", {
  email: otherEmail,
  password,
});
await request(
  "/store/customers",
  { email: otherEmail, first_name: "Other", last_name: "Tester" },
  { ...headers, Authorization: `Bearer ${otherRegistration.token}` },
);
const otherLogin = await request("/auth/customer/emailpass", {
  email: otherEmail,
  password,
});
const otherHeaders = {
  ...headers,
  Authorization: `Bearer ${otherLogin.token}`,
};
await request(`/store/orders/${selectedOrder.id}`, null, otherHeaders, 404);
await request(
  "/openloop/orders/cancel",
  { id: selectedOrder.id },
  otherHeaders,
  404,
);
console.log("Passed: another customer cannot read or cancel the order.");
const invoiceResponse = await fetch(
  `${base}/openloop/orders/invoice?id=${selectedOrder.id}`,
  { headers: profileHeaders },
);
assert.equal(invoiceResponse.status, 200);
assert.match(invoiceResponse.headers.get("content-type"), /application\/pdf/);
const invoiceBytes = Buffer.from(await invoiceResponse.arrayBuffer());
assert.equal(invoiceBytes.subarray(0, 4).toString(), "%PDF");
const { writeFile, mkdir } = await import("node:fs/promises");
await mkdir(".runtime", { recursive: true });
await writeFile(".runtime/invoice-check.pdf", invoiceBytes);
await request(
  `/openloop/orders/invoice?id=${selectedOrder.id}`,
  null,
  otherHeaders,
  404,
);
const secondCart = await request(
  "/openloop/cart",
  {
    lines: [{ name: product.name, size: product.sizes[0], quantity: 1 }],
    customer: {
      email,
      name: "Local Tester",
      address: "Sample street",
      city: "Jaipur",
      postal: "302001",
    },
  },
  profileHeaders,
  201,
);
await request("/openloop/checkout", { cartId: secondCart.cartId });
const allOrders = await request("/store/orders", null, profileHeaders);
const activeOrder = allOrders.orders.find((o) => o.id !== selectedOrder.id);
const service = await request(
  "/openloop/orders/request",
  {
    id: activeOrder.id,
    kind: "exchange",
    reason: "Please exchange for another size.",
  },
  profileHeaders,
  201,
);
assert.equal(service.request.status, "Requested");
const duplicateService = await request(
  "/openloop/orders/request",
  {
    id: activeOrder.id,
    kind: "exchange",
    reason: "Please exchange for another size.",
  },
  profileHeaders,
);
assert.equal(duplicateService.request.id, service.request.id);
const savedService = await request(
  `/openloop/orders/request?id=${activeOrder.id}`,
  null,
  profileHeaders,
);
assert.equal(savedService.request.id, service.request.id);
await request(
  "/openloop/orders/request",
  {
    id: selectedOrder.id,
    kind: "return",
    reason: "Request on a canceled order.",
  },
  profileHeaders,
  400,
);
await request(
  "/openloop/orders/request",
  { id: activeOrder.id, kind: "return", reason: "Not my order at all." },
  otherHeaders,
  404,
);
console.log(
  "Passed: PDF invoice, private access, exchange request persistence/idempotency and canceled-order rejection.",
);

await request(
  `/openloop/orders/request?id=${activeOrder.id}`,
  null,
  otherHeaders,
  404,
);
await request(`/openloop/orders/invoice?id=${activeOrder.id}`, null, {}, 401);
await request(`/openloop/orders/request?id=${activeOrder.id}`, null, {}, 401);
await request(
  "/openloop/orders/request",
  { id: activeOrder.id, kind: "return", reason: "short" },
  profileHeaders,
  400,
);
console.log("Passed: unauthenticated access rejection and request validation.");

// Admin decisions persist on the same request the customer sees.
const { readFile } = await import("node:fs/promises");
const { parseEnv } = await import("node:util");
const environment = parseEnv(await readFile("backend/.env", "utf8"));
const adminLogin = await request("/auth/user/emailpass", {
  email: environment.OPENLOOP_ADMIN_EMAIL,
  password: environment.OPENLOOP_ADMIN_PASSWORD,
});
const adminHeaders = { Authorization: `Bearer ${adminLogin.token}` };
const reviewsPath = "/admin/openloop/requests";
await request(reviewsPath, null, {}, 401);
const denied = await fetch(base + reviewsPath, { headers: profileHeaders });
assert.ok(
  [401, 403].includes(denied.status),
  "Customer cannot open admin requests.",
);
const queue = await request(reviewsPath, null, adminHeaders);
assert.ok(
  queue.requests.some(
    (item) => item.id === service.request.id && item.orderId === activeOrder.id,
  ),
);
const decision = {
  orderId: activeOrder.id,
  requestId: service.request.id,
  status: "Approved",
  note: "Approved for review by the local support team.",
};
await request(
  reviewsPath,
  { ...decision, status: "Invalid" },
  adminHeaders,
  400,
);
await request(
  reviewsPath,
  { ...decision, requestId: "missing" },
  adminHeaders,
  404,
);
await request(reviewsPath, decision, adminHeaders);
await request(reviewsPath, decision, adminHeaders);
const approved = await request(
  `/openloop/orders/request?id=${activeOrder.id}`,
  null,
  profileHeaders,
);
assert.equal(approved.request.status, "Approved");
assert.equal(approved.request.note, decision.note);
assert.equal(approved.request.reviewed_by, undefined);
await request(
  reviewsPath,
  { ...decision, status: "Rejected" },
  adminHeaders,
  409,
);
const returnCart = await request(
  "/openloop/cart",
  {
    lines: [{ name: product.name, size: product.sizes[0], quantity: 1 }],
    customer: {
      email,
      name: "Local Tester",
      address: "Sample street",
      city: "Jaipur",
      postal: "302001",
    },
  },
  profileHeaders,
  201,
);
await request("/openloop/checkout", { cartId: returnCart.cartId });
const latest = await request("/store/orders", null, profileHeaders);
const returnOrder = latest.orders.find(
  (item) => ![selectedOrder.id, activeOrder.id].includes(item.id),
);
const returnRequest = await request(
  "/openloop/orders/request",
  {
    id: returnOrder.id,
    kind: "return",
    reason: "Please review this sample return request.",
  },
  profileHeaders,
  201,
);
await request(
  reviewsPath,
  {
    orderId: returnOrder.id,
    requestId: returnRequest.request.id,
    status: "Rejected",
    note: "Return not eligible in this sample scenario.",
  },
  adminHeaders,
);
const rejected = await request(
  `/openloop/orders/request?id=${returnOrder.id}`,
  null,
  profileHeaders,
);
assert.equal(rejected.request.status, "Rejected");
assert.match(rejected.request.note, /not eligible/);
console.log(
  "Passed: admin-only request list, approval/rejection, customer status/note persistence and final-decision idempotency.",
);
if (process.argv.includes("--browser-fixture")) {
  await writeFile(
    ".runtime/browser-order-fixture.json",
    JSON.stringify({ email, password, orderId: activeOrder.id }),
    { mode: 0o600 },
  );
}

await request(
  reviewsPath,
  {
    ...decision,
    status: "Shipped",
    carrier: "Demo Courier",
    trackingNumber: "LOCAL123",
    trackingUrl: "javascript:alert(1)",
  },
  adminHeaders,
  400,
);
await request(
  reviewsPath,
  { ...decision, status: "Refunded" },
  adminHeaders,
  409,
);
await request(
  reviewsPath,
  {
    ...decision,
    status: "Shipped",
    carrier: "Demo Courier",
    trackingNumber: "LOCAL123",
    trackingUrl: "https://example.com/tracking/LOCAL123",
  },
  adminHeaders,
);
const shipped = await request(
  `/openloop/orders/request?id=${activeOrder.id}`,
  null,
  profileHeaders,
);
assert.equal(shipped.request.status, "Shipped");
assert.equal(shipped.request.trackingNumber, "LOCAL123");
const refundCart = await request(
  "/openloop/cart",
  {
    lines: [{ name: product.name, size: product.sizes[0], quantity: 1 }],
    customer: {
      email,
      name: "Local Tester",
      address: "Sample street",
      city: "Jaipur",
      postal: "302001",
    },
  },
  profileHeaders,
  201,
);
await request("/openloop/checkout", { cartId: refundCart.cartId });
const refundOrders = await request("/store/orders", null, profileHeaders);
const refundOrder = refundOrders.orders.find(
  (item) =>
    ![selectedOrder.id, activeOrder.id, returnOrder.id].includes(item.id),
);
const refundRequest = await request(
  "/openloop/orders/request",
  {
    id: refundOrder.id,
    kind: "return",
    reason: "Testing the completed return refund flow.",
  },
  profileHeaders,
  201,
);
const refundDecision = {
  orderId: refundOrder.id,
  requestId: refundRequest.request.id,
  status: "Refunded",
};
await request(reviewsPath, refundDecision, adminHeaders, 409);
await request(
  reviewsPath,
  { ...refundDecision, status: "Approved" },
  adminHeaders,
);
await request(reviewsPath, refundDecision, adminHeaders);
await request(reviewsPath, refundDecision, adminHeaders);
const refunded = await request(
  `/openloop/orders/request?id=${refundOrder.id}`,
  null,
  profileHeaders,
);
assert.equal(refunded.request.status, "Refunded");
console.log(
  "Passed: approved-only refunds and exchange shipping, tracking validation, persisted customer updates and refund idempotency.",
);
