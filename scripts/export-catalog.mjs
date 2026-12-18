import { catalog } from "../app/catalog.ts";
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync(new URL("../.runtime/", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../.runtime/catalog-seed.json", import.meta.url),
  JSON.stringify(catalog),
);
