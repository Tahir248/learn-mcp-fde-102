**Live MCP URL:** https://learn-mcp-step-01.tahirhashmi9090.workers.dev/mcp

# Step 01 notes: Hello world

**Done when:** Live /mcp endpoint worked with greet and get_time tools in both Claude and ChatGPT.

## What this server is

A minimal remote MCP server on Cloudflare Workers, served over Streamable HTTP at `/mcp` with Cloudflare's stateless `createMcpHandler` and MCP SDK v2 (`@modelcontextprotocol/server`). It has no sign-in yet and two read-only tools:

| Tool | Input | Returns |
| --- | --- | --- |
| `greet` | `name` (required, 1 to 100 characters) | A greeting for that person |
| `get_time` | `timezone` (optional IANA name, default UTC) | The current time there, or a clear error for an unknown zone |

## Files

| File | Purpose |
| --- | --- |
| `src/index.ts` | The Worker. Builds the MCP handler once and sends `/mcp` to it |
| `src/server.ts` | `createServer()`, called on every request to build a fresh `McpServer` |
| `src/tools/greet.ts`, `src/tools/get-time.ts` | One tool per file, each with its Zod input and output schema |
| `test/stateless.test.ts` | 20 concurrent `greet` calls, each must get its own name back |
| `test/tools.test.ts` | `get_time` with a zone, without one and with an unknown one; `greet` rejecting bad names |
| `wrangler.jsonc` | Worker name `learn-mcp-step-01`, entry file, compatibility date |

## Run, test and deploy

Run every command inside `step-01-hello-world/`. It needs Node 24.22.1 or later.

```bash
npm install          # once
npm run typecheck    # wrangler types && tsc
npm test             # Vitest in the Workers runtime
npm run dev          # local server at http://localhost:8787/mcp
npm run deploy       # publish to Cloudflare (needs `npx wrangler login` first)
```

Inspect the local server with the MCP Inspector while `npm run dev` is running:

```bash
npx -y @modelcontextprotocol/inspector@2.19.0 --cli http://localhost:8787/mcp --transport http --method tools/list
```

## Connecting clients

- **Claude:** Customize → Connectors → + Add → Add custom connector, paste the live URL, Sign-in method **No sign-in**.
- **ChatGPT:** chatgpt.com/plugins → + → Add custom MCP server, paste the live URL, Authentication **No authentication**, then install the plugin and call it with `@`.

Screenshots: `claude.png` and `chatgpt.png` in this folder.

## Things I ran into

- A request must repeat its method in an `Mcp-Method` header (2026-07-28 spec), or the server answers with an error.
- The handler rejects a request with no `Host` header, so the test sets one.
- The first deploy needed a workers.dev subdomain, created once in the Cloudflare dashboard.
- In my WSL setup, Node could not reach outside HTTPS URLs (curl could), so the Inspector could not test the live URL. Claude and ChatGPT were not affected.

## Why this step uses Wrangler

I built and deployed this step with Wrangler, from a copy of the bootcamp made before I synced its move to the Cloudflare CLI (`cf`). I kept it as built, and will convert the copy to `cf` when I start step 2, as "Copying a step" in `AGENTS.md` describes.

## Reflection

- **What I learned:** Stateless createMcpHandler builds a fresh McpServer per request, so calling greet returns a greeting without sharing request state across users.
- **What was hard, and how I got past it:** Keeping local WSL/Wrangler setup aligned with repo instructions and avoiding module-level state; I fixed it by working inside WSL Ubuntu and moving McpServer creation into the per-request factory.
- **What I will learn next on my own:** Better tool descriptions, input validation, and converting to cf in Step 02.
