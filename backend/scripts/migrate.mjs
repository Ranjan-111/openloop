import { execFileSync } from "node:child_process";
import dotenv from "dotenv";
import pg from "pg";
dotenv.config({ quiet: true });
const run = (...args) =>
  execFileSync("npx", ["--no-install", "medusa", ...args], {
    stdio: "inherit",
  });
run("db:migrate", "--skip-scripts", "--execute-safe-links");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
let compatibilityView = false;
try {
  const { rows } = await db.query(
    "SELECT to_regclass('inventory_item_seller') AS legacy, to_regclass('inventory_inventory_item_seller_seller') AS current",
  );
  // Mercur 2.5's repair script uses an older link name. Alias the current
  // Medusa-generated link only while running upstream migration scripts.
  if (!rows[0].legacy && rows[0].current) {
    await db.query(
      "CREATE VIEW inventory_item_seller AS SELECT * FROM inventory_inventory_item_seller_seller",
    );
    compatibilityView = true;
  }
  run("db:migrate:scripts");
} finally {
  if (compatibilityView) await db.query("DROP VIEW inventory_item_seller");
  await db.end();
}
