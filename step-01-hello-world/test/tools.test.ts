import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

const META = {
  "io.modelcontextprotocol/protocolVersion": "2026-07-28",
  "io.modelcontextprotocol/clientCapabilities": {},
  "io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
};

// Only the fields these tests read from a tools/call response.
type ToolResponse = {
  result?: {
    isError?: boolean;
    content?: { type: string; text: string }[];
    structuredContent?: Record<string, unknown>;
  };
  error?: { message: string };
};

/** Calls one tool on the Worker and returns the parsed JSON-RPC response. */
async function callTool(name: string, args: Record<string, unknown>): Promise<ToolResponse> {
  const response = await exports.default.fetch(
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        host: "localhost",
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2026-07-28",
        "mcp-method": "tools/call",
        "mcp-name": name,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args, _meta: META },
      }),
    }),
  );
  expect(response.status).toBe(200);
  return (await response.json()) as ToolResponse;
}

describe("get_time", () => {
  it("returns the time in a named zone", async () => {
    const body = await callTool("get_time", { timezone: "Asia/Karachi" });
    expect(body.result?.isError).toBeFalsy();
    expect(body.result?.structuredContent?.timezone).toBe("Asia/Karachi");
  });

  it("uses UTC when no zone is given", async () => {
    const body = await callTool("get_time", {});
    expect(body.result?.structuredContent?.timezone).toBe("UTC");
  });

  it("returns a recoverable error for an unknown zone", async () => {
    const body = await callTool("get_time", { timezone: "Mars/Olympus" });
    // A tool error the model can read and fix, not a protocol failure.
    expect(body.error).toBeUndefined();
    expect(body.result?.isError).toBe(true);
    expect(body.result?.content?.[0]?.text).toContain("not a known IANA time zone");
  });
});

describe("greet input checks", () => {
  it("rejects an empty name", async () => {
    const body = await callTool("greet", { name: "   " });
    expect(body.result?.isError).toBe(true);
  });

  it("rejects a name over 100 characters", async () => {
    const body = await callTool("greet", { name: "a".repeat(101) });
    expect(body.result?.isError).toBe(true);
  });
});
