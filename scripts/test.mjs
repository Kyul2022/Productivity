import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(fileURLToPath(new URL("..", import.meta.url)));

function run(command, args, extraEnv = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: rootDir,
      stdio: "inherit",
      env: { ...process.env, ACHIEVE_ENV: "test", ...extraEnv },
    });
    child.on("exit", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`${command} ${args.join(" ")} failed with ${code}`));
    });
  });
}

await run("npm", ["run", "test:unit"]);
await run("npm", ["run", "build:web"]);
await run("npm", ["run", "test:integration"]);
await run("npx", ["playwright", "test", "-c", "e2e/playwright.config.ts"]);
