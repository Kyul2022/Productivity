const health = await fetch("http://127.0.0.1:8081/api/health");
if (!health.ok) {
  console.error("Production health check failed");
  process.exit(1);
}

const home = await fetch("http://127.0.0.1:8081/");
const body = await home.text();
if (!home.ok || !body.includes("Achieve")) {
  console.error("Production homepage check failed");
  process.exit(1);
}

console.log("Production health check passed");
