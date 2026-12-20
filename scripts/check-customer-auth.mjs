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
