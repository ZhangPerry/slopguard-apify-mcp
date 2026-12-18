# SlopGuard — Hosted Apify Standby MCP Server & Landing Page Auditor

Hosted **Model Context Protocol (MCP)** server and Pay-Per-Event Apify Actor that audits any public landing page URL or raw HTML snippet for generic AI-slop aesthetics, buzzword clichés, emoji spam, mobile horizontal overflow hazards, readability, and OpenGraph SEO — returning a prioritized JSON report and a 1-click Cursor / Claude Code fix prompt in under 5 seconds.

## Pay-Per-Event Pricing (`PAY_PER_EVENT`)
- `audit-landing-page`: **$0.03** per audited URL or HTML snippet
- Zero residential proxy overhead · Standby Mode (`/mcp`) enabled for instant Claude / Cursor / ChatGPT / n8n / Make calls

## MCP Tools Exposed (`/mcp`)
1. `audit_landing_page_url(url, timeoutMs?)` — Fetch and audit any public landing page URL (supports HTML + `text/markdown` content negotiation).
2. `audit_html_snippet(html, label?)` — Audit raw HTML directly before deploying.

## Companion Tools by PerryZ Studio
- **Free Browser-Local SlopGuard Workbench**: https://zhangperry.github.io/slopguard/
- **CleanSheet Anti-AI-Slop Swiss SaaS Template**: https://zhangperry.github.io/cleansheet-saas-template/ (Pro 6-Page Kit: https://payhip.com/b/iJVte)

## License
MIT © 2026 PerryZ Studio
