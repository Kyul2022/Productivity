async function fetchFirstOk(urls) {
  let lastError = null;
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError) throw lastError;
  return null;
}

const health = await fetchFirstOk([
  "http://127.0.0.1:8081/api/health",
  "http://[::1]:8081/api/health",
]);
if (!health?.ok) {
  console.error("Production health check failed");
  process.exit(1);
}

const home = await fetchFirstOk(["http://127.0.0.1:8081/", "http://[::1]:8081/"]);
const body = home ? await home.text() : "";
if (!home?.ok || !body.includes("Achieve")) {
  console.error("Production homepage check failed");
  process.exit(1);
}

console.log("Production health check passed");
