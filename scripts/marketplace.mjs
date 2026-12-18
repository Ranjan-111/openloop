import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
import { userInfo } from "node:os";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backend = resolve(root, "backend");
const runtime = resolve(root, ".runtime");
const cluster = resolve(runtime, "postgres");
const setup = process.argv.includes("--setup");
const run = (command, args, cwd = root) =>
  execFileSync(command, args, { cwd, stdio: "inherit" });
const quiet = (command, args) => {
  try {
    execFileSync(command, args, { cwd: root, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};
mkdirSync(runtime, { recursive: true });
if (!existsSync(resolve(cluster, "PG_VERSION")))
  run("initdb", ["-D", cluster, "-A", "trust", "--no-locale", "-E", "UTF8"]);
if (!quiet("pg_ctl", ["-D", cluster, "status"])) {
  if (quiet("pg_isready", ["-h", "127.0.0.1", "-p", "5434"]))
    throw new Error(
      "Port 5434 is already used by another PostgreSQL instance.",
    );
  run("pg_ctl", [
    "-D",
    cluster,
    "-l",
    resolve(runtime, "postgres.log"),
    "-o",
    "-h 127.0.0.1 -p 5434 -k /tmp",
    "start",
  ]);
}
if (
  !quiet("psql", [
    "-h",
    "127.0.0.1",
    "-p",
    "5434",
    "-d",
    "openloop",
    "-c",
    "select 1",
  ])
)
  run("createdb", ["-h", "127.0.0.1", "-p", "5434", "openloop"]);
const envPath = resolve(backend, ".env");
if (!existsSync(envPath))
  writeFileSync(
    envPath,
    `DATABASE_URL=postgresql://${encodeURIComponent(userInfo().username)}@127.0.0.1:5434/openloop\nJWT_SECRET=${randomBytes(32).toString("hex")}\nCOOKIE_SECRET=${randomBytes(32).toString("hex")}\nMEDUSA_DISABLE_TELEMETRY=true\nOPENLOOP_ADMIN_EMAIL=admin@openloop.example\nOPENLOOP_ADMIN_PASSWORD=${randomBytes(20).toString("base64url")}\n`,
    { mode: 0o600 },
  );
const frontendEnv = resolve(root, ".env.local");
const existing = existsSync(frontendEnv)
  ? readFileSync(frontendEnv, "utf8")
      .split("\n")
      .filter(
        (line) =>
          !/^NEXT_PUBLIC_(COMMERCE_MODE|MEDUSA_BACKEND_URL)=/.test(line),
      )
      .join("\n")
  : "";
writeFileSync(
  frontendEnv,
  `${existing.trim()}\nNEXT_PUBLIC_COMMERCE_MODE=medusa\nNEXT_PUBLIC_MEDUSA_BACKEND_URL=http://127.0.0.1:9000\n`,
);
if (setup) {
  if (!existsSync(resolve(backend, "node_modules/@mercurjs/core")))
    run("npm", ["ci", "--no-audit", "--no-fund"], backend);
  run("npm", ["run", "migrate"], backend);
  run("npm", ["run", "seed"], backend);
  console.log(
    "Marketplace ready. Admin credentials are in backend/.env. Run npm run dev:full.",
  );
} else {
  const children = [];
  for (const [port, cwd, path] of [
    [9000, backend, "/health"],
    [3000, root, "/"],
  ]) {
    let running = false;
    try {
      running = (await fetch(`http://127.0.0.1:${port}${path}`)).ok;
    } catch {
      /* Start below. */
    }
    if (running) console.log(`Reusing service at http://127.0.0.1:${port}`);
    else children.push(spawn("npm", ["run", "dev"], { cwd, stdio: "inherit" }));
  }
  console.log(
    "Store: http://127.0.0.1:3000 · Admin: /admin/ · Brands: /brands/onboard/",
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () => {
      for (const child of children) child.kill(signal);
      process.exit(0);
    });
}
