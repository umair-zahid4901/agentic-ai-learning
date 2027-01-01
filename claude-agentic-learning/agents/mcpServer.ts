import Anthropic from "@anthropic-ai/sdk";
import type { MessageCreateParamsNonStreaming } from "@anthropic-ai/sdk/resources/beta/messages/messages.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const here: string = path.dirname(fileURLToPath(import.meta.url)); // .../agents

config({ path: path.resolve(here, "../.env.local") }); // ANTHROPIC_API_KEY, GITHUB_MCP_TOKEN

const githubToken: string | undefined = process.env.GITHUB_MCP_TOKEN;
if (!githubToken) {
    throw new Error("GITHUB_MCP_TOKEN is missing — add a GitHub PAT to .env.local");
}

const client: Anthropic = new Anthropic();

const params: MessageCreateParamsNonStreaming = {
    model: "claude-opus-5",
    max_tokens: 4096,
    mcp_servers: [
        {
            type: "url",
            url: "https://api.githubcopilot.com/mcp/",
            name: "github",
            authorization_token: githubToken,
        },
    ],
    tools: [
        {
            type: "mcp_toolset",
            mcp_server_name: "github",
        },
    ],
    messages: [
        {
            role: "user",
            content: "Get the repositories from the GitHub MCP server and list them.",
        },
    ],
    betas: ["mcp-client-2025-11-20"],
};

const response = await client.beta.messages.create(params);

for (const block of response.content) {
    if (block.type === "text") {
        console.log(block.text);
    }
}

console.log(`Stop reason: ${response.stop_reason}`);
