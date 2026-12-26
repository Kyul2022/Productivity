const response = await fetch("http://127.0.0.1:8081/api/health");
if (!response.ok) {
  console.error("Production health check failed");
  process.exit(1);
}
console.log("Production health check passed");
