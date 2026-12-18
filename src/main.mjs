import http from "node:http";
import { Actor } from "apify";
import { auditHtmlSlop, fetchAndAuditUrl } from "./analyzer.mjs";

const SERVER_INFO = {
  name: "slopguard-apify-mcp",
  version: "1.0.0"
};

const MCP_TOOLS = [
  {
    name: "audit_landing_page_url",
    description: "Fetch any public HTTP/HTTPS landing page URL and audit it for AI-slop purple gradients, buzzword clichés, emoji spam, mobile overflow traps, readability, and OpenGraph SEO. Returns Craft Score (0-100), Grade (A-D), prioritized findings, and a 1-click Cursor/Claude fix prompt.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public HTTP or HTTPS landing page URL to audit." },
        timeoutMs: { type: "number", description: "Fetch timeout in ms (3000-20000, default 10000)." }
      },
      required: ["url"]
    }
  },
  {
    name: "audit_html_snippet",
    description: "Audit raw HTML/CSS markup directly before deploying for AI-slop gradients, buzzword clichés, emoji spam, mobile layout overflow traps, readability, and OpenGraph SEO.",
    inputSchema: {
      type: "object",
      properties: {
        html: { type: "string", description: "Raw HTML string to audit." },
        label: { type: "string", description: "Optional label or filename for the snippet." }
      },
      required: ["html"]
    }
  }
];

async function safeCharge(eventName, count = 1) {
  try {
    if (typeof Actor.charge === "function") {
      await Actor.charge({ eventName, count });
    }
  } catch (err) {
    console.warn(`[PPE charge skipped/local]: ${eventName} -> ${err?.message || err}`);
  }
}

async function handleMcpRpc(msg) {
  const { id, method, params } = msg || {};
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params?.protocolVersion || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO
      }
    };
  }
  if (method === "notifications/initialized") {
    return null;
  }
  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }
  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};
    if (toolName === "audit_landing_page_url") {
      if (!args.url || typeof args.url !== "string") {
        return { jsonrpc: "2.0", id, error: { code: -32602, message: "Missing required string parameter: url" } };
      }
      const timeoutMs = Math.min(20000, Math.max(3000, Number(args.timeoutMs) || 10000));
      const report = await fetchAndAuditUrl(args.url, { timeoutMs });
      await safeCharge("audit-landing-page", 1);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
          structuredContent: report
        }
      };
    }
    if (toolName === "audit_html_snippet") {
      if (!args.html || typeof args.html !== "string") {
        return { jsonrpc: "2.0", id, error: { code: -32602, message: "Missing required string parameter: html" } };
      }
      const report = {
        ok: true,
        auditedAtUtc: new Date().toISOString(),
        ...auditHtmlSlop(args.html, { sourceUrl: args.label || "inline-snippet" })
      };
      await safeCharge("audit-landing-page", 1);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
          structuredContent: report
        }
      };
    }
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } };
  }
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}

export function startStandbyServer(port) {
  const server = http.createServer(async (req, res) => {
    const urlPath = (req.url || "/").split("?")[0];

    // Apify Standby readiness probe + health endpoint
    if (req.headers["x-apify-container-server-readiness-probe"] || (req.method === "GET" && (urlPath === "/" || urlPath === "/health"))) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        status: "ok",
        server: SERVER_INFO,
        mcpEndpoint: "/mcp",
        tools: MCP_TOOLS.map((t) => t.name)
      }));
      return;
    }

    // Streamable HTTP MCP Endpoint (POST /mcp)
    if (urlPath === "/mcp" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 1_000_000) {
          res.writeHead(413, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Payload too large" }));
          return;
        }
      }
      try {
        const parsed = JSON.parse(body || "{}");
        const reply = await handleMcpRpc(parsed);
        if (reply === null) {
          res.writeHead(202);
          res.end();
          return;
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(reply));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32603, message: err?.message || "Internal MCP error" }
        }));
      }
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found. Use POST /mcp or GET /health." }));
  });

  return new Promise((resolve) => {
    server.listen(port, "0.0.0.0", () => {
      console.log(`SlopGuard Apify Standby MCP server listening on port ${port} (/mcp)`);
      resolve(server);
    });
  });
}

async function main() {
  await Actor.init();

  const isStandby = process.env.APIFY_META_ORIGIN === "STANDBY" || process.env.SLOPGUARD_FORCE_STANDBY === "1";
  if (isStandby) {
    const port = Number(process.env.ACTOR_STANDBY_PORT || process.env.APIFY_CONTAINER_PORT || 4321);
    await startStandbyServer(port);
    return;
  }

  // Standard Batch Actor Run Mode (Pay-Per-Event)
  const input = (await Actor.getInput()) || {};
  const urls = Array.isArray(input.urls) ? input.urls.filter((u) => typeof u === "string" && u.trim()) : [];
  const htmlSnippet = typeof input.htmlSnippet === "string" && input.htmlSnippet.trim() ? input.htmlSnippet : null;
  const timeoutMs = Math.min(20000, Math.max(3000, Number(input.timeoutMs) || 10000));

  await safeCharge("actor-start", 1);

  const results = [];
  if (htmlSnippet) {
    const r = { ok: true, auditedAtUtc: new Date().toISOString(), ...auditHtmlSlop(htmlSnippet, { sourceUrl: "inline-snippet" }) };
    results.push(r);
    await Actor.pushData(r);
    await safeCharge("audit-landing-page", 1);
  }

  const targetUrls = urls.length > 0 || htmlSnippet ? urls : ["https://zhangperry.github.io/cleansheet-saas-template/"];
  for (const u of targetUrls) {
    try {
      const r = await fetchAndAuditUrl(u.trim(), { timeoutMs });
      results.push(r);
      await Actor.pushData(r);
      await safeCharge("audit-landing-page", 1);
    } catch (err) {
      const errRow = {
        ok: false,
        sourceUrl: u,
        error: err?.message || String(err),
        auditedAtUtc: new Date().toISOString()
      };
      results.push(errRow);
      await Actor.pushData(errRow);
    }
  }

  console.log(`SlopGuard batch completed: ${results.length} item(s) audited.`);
  await Actor.exit();
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("main.mjs")) {
  main().catch((err) => {
    console.error("SlopGuard fatal:", err);
    process.exit(1);
  });
}
