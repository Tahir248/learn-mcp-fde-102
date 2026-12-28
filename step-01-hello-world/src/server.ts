import { McpServer } from "@modelcontextprotocol/server";
import { registerGetTime } from "./tools/get-time";
import { registerGreet } from "./tools/greet";

/**
 * Builds a brand-new MCP server for one request.
 *
 * The handler calls this factory on every request, so nothing a request
 * does can leak into the next one: the server is stateless. Anything that
 * must last between calls belongs in a store (KV, D1, Neon), never here.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "learn-mcp-step-01",
    version: "0.1.0",
  });

  registerGreet(server);
  registerGetTime(server);

  return server;
}
