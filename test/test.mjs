import assert from "node:assert/strict";
import { auditHtmlSlop } from "../src/analyzer.mjs";
import { startStandbyServer } from "../src/main.mjs";

// 1. Clean Swiss page -> Grade A / 0 findings
const cleanHtml = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title data-rh="true">CleanSheet — Editorial SaaS</title>
<meta property="og:title" content="CleanSheet"><meta property="og:description" content="Zero-bloat SaaS template">
<meta property="og:image" content="https://example.com/og.png">
</head><body><h1>Ship fast with clean HTML5</h1><p>Cut page weight from 2.4 MB to 18 KB.</p>
<a href="https://example.com/docs">Read Docs</a><img src="a.png" alt="Preview"></body></html>`;
const cleanRes = auditHtmlSlop(cleanHtml);
assert.equal(cleanRes.grade, "A");
assert.equal(cleanRes.findings.length, 0);
assert.equal(cleanRes.title, "CleanSheet — Editorial SaaS");

// 2. Sloppy AI page -> catches gradients, buzzwords, emojis, missing viewport, dead links
const sloppyHtml = `<html><head><style>.hero{background:linear-gradient(135deg,#6366f1,#a855f7);backdrop-filter:blur(12px);width:1280px;}</style></head>
<body><h1>Unleash next-gen synergy</h1><h1>Revolutionize your workflow</h1>
<p>Seamlessly elevate your game-changer AI-powered solution 🚀✨🔥💡⚡</p>
<a href="#">Get Started</a><a href="#">Learn More</a></body></html>`;
const sloppyRes = auditHtmlSlop(sloppyHtml);
assert.ok(sloppyRes.slopScore >= 60, `Expected high slopScore, got ${sloppyRes.slopScore}`);
assert.ok(sloppyRes.findings.some((f) => f.id === "purple-gradient-slop"));
assert.ok(sloppyRes.findings.some((f) => f.id === "ai-cliche-copy"));
assert.ok(sloppyRes.findings.some((f) => f.id === "emoji-spam"));
assert.ok(sloppyRes.findings.some((f) => f.id === "mobile-overflow-risk"));
assert.ok(sloppyRes.findings.some((f) => f.id === "cta-hierarchy"));

// 3. Markdown content-negotiation support
const mdRes = auditHtmlSlop("# Apify Documentation\n\nFast cloud actors for AI agents.", { contentType: "text/markdown" });
assert.equal(mdRes.title, "Apify Documentation");
assert.equal(mdRes.titleSource, "markdown_h1");
assert.equal(mdRes.supportsMarkdownNegotiation, true);

// 4. Live Standby HTTP MCP Protocol (/health + POST /mcp initialize, tools/list, tools/call)
const port = 4399;
const srv = await startStandbyServer(port);
try {
  const h = await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.json());
  assert.equal(h.status, "ok");
  assert.equal(h.mcpEndpoint, "/mcp");

  const init = await fetch(`http://127.0.0.1:${port}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} })
  }).then((r) => r.json());
  assert.equal(init.result.serverInfo.name, "slopguard-apify-mcp");

  const list = await fetch(`http://127.0.0.1:${port}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })
  }).then((r) => r.json());
  assert.equal(list.result.tools.length, 2);

  const call = await fetch(`http://127.0.0.1:${port}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "audit_html_snippet", arguments: { html: sloppyHtml, label: "test.html" } }
    })
  }).then((r) => r.json());
  assert.ok(call.result.structuredContent.slopScore >= 60);
  console.log("SLOPGUARD_APIFY_MCP_TESTS_PASS: 4/4");
} finally {
  srv.close();
}
