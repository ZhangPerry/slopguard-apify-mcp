# SlopGuard — Hosted Apify Standby MCP Server & Landing Page Auditor

Hosted **Model Context Protocol (MCP)** server (`streamable-http`) and Pay-Per-Event Apify Actor that audits any public landing page URL or raw HTML snippet for generic AI-slop aesthetics, buzzword clichés, emoji spam, mobile horizontal overflow hazards, readability, and OpenGraph SEO — returning a prioritized JSON report and a 1-click Cursor / Claude Code fix prompt in under 5 seconds.

## Hosted MCP Endpoint (`streamable-http`)
- Endpoint: `https://huanxi12301--slopguard-mcp-auditor.apify.actor/mcp`
- Official MCP Registry ID: `io.github.ZhangPerry/slopguard`
- Pay-Per-Event Pricing (`PAY_PER_EVENT`): `$0.03` per audited URL or HTML snippet (`audit-landing-page`), zero proxy overhead.

## MCP Tools Exposed (`/mcp`)
1. `audit_landing_page_url(url, timeoutMs?)` — Fetch and audit any public landing page URL (supports HTML + `text/markdown` content negotiation).
2. `audit_html_snippet(html, label?)` — Audit raw HTML directly before deploying.

## Companion Tools & Pro Kits by PerryZ Studio
- **Free 3-Second Browser-Local SlopGuard Workbench**: https://zhangperry.github.io/slopguard/
- **Apify Store Public Pay-Per-Event Actors (`PerryZ`)**: https://apify.com/huanxi12301 (AI Feed Cleaner, GitHub Velocity Radar, llms.txt Sitemap Bundler, SaaS Pricing Change Monitor, Public Changelog Diff Monitor)
- **CleanSheet — Anti-AI-Slop Swiss SaaS HTML Template**: Free Lite https://zhangperry.github.io/cleansheet-saas-template/ · Pro 6-Page Commercial Kit ($29 one-time): https://payhip.com/b/iJVte
- **TableCraft Pro ($12 one-time)**: Lossless Web-Table to Excel `.xlsx` Extension (leading-zero SKU safe): https://payhip.com/b/Nbr4G
- **Custom n8n / Python / AI Workflow Sprint ($295 fixed-scope)**: https://payhip.com/b/KZOz7

## License
MIT © 2026 PerryZ Studio
