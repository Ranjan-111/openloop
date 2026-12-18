import { loadEnv } from "@medusajs/framework/utils";
import { withMercur } from "@mercurjs/core";
loadEnv(process.env.NODE_ENV || "development", process.cwd());
module.exports = withMercur({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: "http://127.0.0.1:3000,http://localhost:3000",
      adminCors: "http://127.0.0.1:3000,http://localhost:3000",
      vendorCors: "http://127.0.0.1:3000,http://localhost:3000",
      authCors: "http://127.0.0.1:3000,http://localhost:3000",
      jwtSecret: process.env.JWT_SECRET!,
      cookieSecret: process.env.COOKIE_SECRET!,
    },
  },
  admin: { disable: true },
  featureFlags: { seller_registration: true },
  modules: [
    { resolve: "@mercurjs/core/modules/admin-ui", options: { disable: true } },
    { resolve: "@mercurjs/core/modules/vendor-ui", options: { disable: true } },
    {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/file-local",
            id: "local",
            options: { backend_url: "http://127.0.0.1:9000/static" },
          },
        ],
      },
    },
  ],
});
