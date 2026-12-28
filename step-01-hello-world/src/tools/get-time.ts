import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const inputSchema = z.object({
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .optional()
    .describe(
      'An IANA time zone name, for example "Asia/Karachi" or "America/New_York". Leave it out for UTC.',
    ),
});

const outputSchema = z.object({
  timezone: z.string().describe("The IANA time zone the time is shown in."),
  localTime: z.string().describe("The current date and time in that zone, readable by a person."),
  utcIso: z.string().describe("The same moment in UTC, as an ISO 8601 timestamp."),
});

/** Returns true when the runtime knows this IANA time zone name. */
function isValidTimeZone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function registerGetTime(server: McpServer): void {
  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Return the current date and time, in UTC or in a given IANA time zone. Use this when the user asks what time or date it is, here or somewhere else.",
      inputSchema,
      outputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        // Not idempotent: the answer changes every time you ask.
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ timezone = "UTC" }) => {
      // A clear, recoverable error tells the model how to fix its call,
      // instead of throwing an opaque exception.
      if (!isValidTimeZone(timezone)) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `"${timezone}" is not a known IANA time zone. Try a name such as "Europe/London" or "Asia/Karachi", or leave timezone out for UTC.`,
            },
          ],
        };
      }

      const now = new Date();
      const localTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        dateStyle: "full",
        timeStyle: "long",
      }).format(now);

      const output = { timezone, localTime, utcIso: now.toISOString() };
      return {
        content: [{ type: "text", text: `It is ${localTime} (${timezone}).` }],
        structuredContent: output,
      };
    },
  );
}
