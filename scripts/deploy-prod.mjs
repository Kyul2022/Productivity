import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
const releasesRoot = resolve(homedir(), "releases", "achieve");
const currentLink = resolve(releasesRoot, "current");
const unitDir = resolve(homedir(), ".config", "systemd", "user");
const unitPath = resolve(unitDir, "achieve-prod.service");
const nodeBin = resolve(homedir(), ".nvm", "versions", "node", "v22.24.0", "bin", "node");
const healthUrls = ["http://127.0.0.1:8081/api/health", "http://[::1]:8081/api/health"];
const homeUrls = ["http://127.0.0.1:8081/", "http://[::1]:8081/"];

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed`);
  }
}

async function fetchFirstOk(urls) {
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch {
      // Try the next local address.
    }
  }
  return null;
}

function currentTarget() {
  if (!existsSync(currentLink)) {
    return null;
  }
  const stat = lstatSync(currentLink);
  if (!stat.isSymbolicLink()) {
    throw new Error("Release pointer is not a symlink");
  }
  return readlinkSync(currentLink);
}

function pointCurrent(target) {
  rmSync(currentLink, { force: true });
  symlinkSync(target, currentLink);
}

function writeUnit() {
  mkdirSync(unitDir, { recursive: true });
  writeFileSync(
    unitPath,
    `[Unit]
Description=Achieve production
After=network.target

[Service]
Type=simple
WorkingDirectory=${currentLink}
Environment=ACHIEVE_ENV=prod
Environment=HOST=0.0.0.0
Environment=PORT=8081
ExecStart=${nodeBin} ${currentLink}/node_modules/tsx/dist/cli.mjs api/src/index.ts
Restart=on-failure
RestartSec=2

[Install]
WantedBy=default.target
`,
  );
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const health = await fetchFirstOk(healthUrls);
      const home = await fetchFirstOk(homeUrls);
      const body = home ? await home.text() : "";
      if (health?.ok && home?.ok && body.includes("Achieve")) {
        return;
      }
    } catch {
      // Process may still be starting.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
  }
  throw new Error("Production health check failed after deploy");
}

function pruneReleases(keep) {
  const entries = readdirSync(releasesRoot)
    .filter((name) => name !== "current")
    .map((name) => resolve(releasesRoot, name))
    .filter((path) => lstatSync(path).isDirectory())
    .sort()
    .reverse();

  for (const path of entries.slice(keep)) {
    if (path !== currentTarget()) {
      rmSync(path, { recursive: true, force: true });
    }
  }
}

const distIndex = resolve(rootDir, "web", "dist", "index.html");
if (!existsSync(distIndex)) {
  console.error("Production build is missing");
  process.exit(1);
}

mkdirSync(releasesRoot, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const releaseDir = resolve(releasesRoot, stamp);
mkdirSync(releaseDir, { recursive: true });

for (const relative of ["api", "web/dist", "node_modules", "package.json", "package-lock.json"]) {
  cpSync(resolve(rootDir, relative), resolve(releaseDir, relative), { recursive: true });
}

const envSource = resolve(rootDir, ".env.prod");
const envTarget = resolve(releaseDir, ".env.prod");
cpSync(envSource, envTarget);
chmodSync(envTarget, 0o600);

const previous = currentTarget();
pointCurrent(releaseDir);
writeUnit();

try {
  run("systemctl", ["--user", "daemon-reload"]);
  run("systemctl", ["--user", "enable", "achieve-prod.service"]);
  run("systemctl", ["--user", "restart", "achieve-prod.service"]);
  await waitForHealth();
  pruneReleases(5);
  console.log(`Production release active: ${stamp}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Deploy failed");
  if (previous) {
    pointCurrent(previous);
    spawnSync("systemctl", ["--user", "restart", "achieve-prod.service"], { stdio: "inherit" });
  } else {
    spawnSync("systemctl", ["--user", "stop", "achieve-prod.service"], { stdio: "inherit" });
  }
  process.exit(1);
}
