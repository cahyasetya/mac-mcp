import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { listApps, screenshotApp } from "./mac.ts";

const server = new McpServer({
  name: "mac-mcp",
  version: "1.0.0",
});

server.tool(
  "list_apps",
  "List all visible running applications on macOS",
  {},
  async () => {
    const apps = await listApps();
    return { content: [{ type: "text", text: JSON.stringify(apps) }] };
  }
);

server.tool(
  "screenshot_app",
  "Take a screenshot of a specific macOS app window and save to Desktop",
  {
    appName: z.string().describe("The name of the app to screenshot e.g. Terminal, Chrome")
  },
  async ({ appName }) => {
    const filePath = await screenshotApp(appName);
    return {
      content: [{
        type: "text",
        text: `Screenshot saved to: ${filePath}`
      }]
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
