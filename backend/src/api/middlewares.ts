import { defineMiddlewares, authenticate } from "@medusajs/framework/http";
const localOrigins = ["http://127.0.0.1:3000", "http://localhost:3000"];
const allowedOrigins = new Set([
  ...localOrigins,
  ...(process.env.STOREFRONT_URLS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
]);
export default defineMiddlewares({
  routes: [
    {
      matcher: "/openloop/customer",
      method: "POST",
      middlewares: [
        authenticate("customer", ["bearer"], { allowUnregistered: true }),
      ],
    },
    {
      matcher: "/admin/openloop*",
      bodyParser: { sizeLimit: "2mb" },
      middlewares: [authenticate("user", ["bearer", "session"])],
    },
    {
      matcher: "/openloop/*",
      middlewares: [
        (req, res, next) => {
          const origin = req.headers.origin;
          if (origin && allowedOrigins.has(origin)) {
            res.setHeader("Access-Control-Allow-Origin", String(origin));
            res.setHeader("Vary", "Origin");
            res.setHeader(
              "Access-Control-Allow-Headers",
              "Content-Type,Authorization,x-publishable-api-key,x-medusa-locale,x-medusa-currency,x-medusa-region,x-medusa-sales-channel",
            );
            res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
          }
          if (req.method === "OPTIONS") return res.sendStatus(204);
          next();
        },
      ],
    },
  ],
});
