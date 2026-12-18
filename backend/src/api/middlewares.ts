import { defineMiddlewares, authenticate } from "@medusajs/framework/http";
export default defineMiddlewares({
  routes: [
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
          if (
            ["http://127.0.0.1:3000", "http://localhost:3000"].includes(
              String(origin),
            )
          ) {
            res.setHeader("Access-Control-Allow-Origin", String(origin));
            res.setHeader("Vary", "Origin");
            res.setHeader(
              "Access-Control-Allow-Headers",
              "Content-Type,Authorization,x-publishable-api-key",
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
