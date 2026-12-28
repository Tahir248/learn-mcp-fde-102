import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// The 2026-07-28 envelope: every request carries the protocol version and the
// client's details in _meta, and repeats the method in an Mcp-Method header.
const META = {
  "io.modelcontextprotocol/protocolVersion": "2026-07-28",
  "io.modelcontextprotocol/clientCapabilities": {},
  "io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
};

/** Sends one tools/call for greet straight to the Worker's fetch handler. */
async function callGreet(id: number, name: string): Promise<Response> {
  const request = new Request("http://localhost/mcp", {
    method: "POST",
    headers: {
      // A real HTTP client always sends Host; a Request built in a test
      // does not, and the handler rejects requests without one.
      host: "localhost",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": "tools/call",
      "mcp-name": "greet",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "greet", arguments: { name }, _meta: META },
    }),
  });
  return exports.default.fetch(request);
}

// Only the fields this test reads from a JSON-RPC tools/call response.
type GreetResponse = {
  id: number;
  result?: { structuredContent?: { greeting?: string } };
  error?: { message: string };
};

describe("stateless MCP server", () => {
  it("answers 20 concurrent greet calls, each with its own name", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `User-${i + 1}`);

    // Fire all 20 at once, so the requests overlap inside the Worker.
    const responses = await Promise.all(names.map((name, i) => callGreet(i + 1, name)));

    for (const [i, response] of responses.entries()) {
      expect(response.status).toBe(200);
      const body = (await response.json()) as GreetResponse;

      expect(body.error).toBeUndefined();
      // The reply must match its own request: same id, same name.
      expect(body.id).toBe(i + 1);
      expect(body.result?.structuredContent?.greeting).toBe(
        `Hello, ${names[i]}! Welcome to Stockroom.`,
      );
    }
  });

  it("points other paths to /mcp", async () => {
    const response = await exports.default.fetch(new Request("http://localhost/"));
    expect(response.status).toBe(404);
    expect(await response.text()).toContain("/mcp");
  });
});
