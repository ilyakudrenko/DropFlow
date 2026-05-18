import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { config } from "./config.js";
import { analyzeWorkflow, exportCsvWorkflow } from "./workflow.js";

function sendJson(response: ServerResponse, statusCode: number, body: unknown) {
  response.writeHead(statusCode, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function getBearerToken(request: IncomingMessage) {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    return "";
  }

  return authorization.slice("Bearer ".length);
}

function isAuthorized(request: IncomingMessage) {
  if (!config.appApiToken) {
    return true;
  }

  return getBearerToken(request) === config.appApiToken;
}

async function handleRequest(request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);

  if (request.method === "GET" && url.pathname === "/health") {
    sendJson(response, 200, {
      ok: true,
      aiProvider: config.aiProvider,
      ollamaBaseUrl: config.ollamaBaseUrl
    });
    return;
  }

  if (!isAuthorized(request)) {
    sendJson(response, 401, { ok: false, error: "Unauthorized" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/analyze") {
    const result = await analyzeWorkflow();
    sendJson(response, 200, { ok: true, result });
    return;
  }

  if (request.method === "POST" && url.pathname === "/export-csv") {
    const result = await exportCsvWorkflow();
    sendJson(response, 200, { ok: true, result });
    return;
  }

  if (request.method === "GET" && url.pathname === "/shopify-products.csv") {
    const file = await readFile(config.csvOutputPath);
    response.writeHead(200, {
      "Content-Type": "text/csv",
      "Content-Disposition": 'attachment; filename="shopify-products.csv"'
    });
    response.end(file);
    return;
  }

  sendJson(response, 404, { ok: false, error: "Not found" });
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error("Request failed:", error);
    sendJson(response, 500, {
      ok: false,
      error: error instanceof Error ? error.message : String(error)
    });
  });
});

server.listen(config.port, "0.0.0.0", () => {
  console.log(`LE Drop Assistant API listening on port ${config.port}`);
});
