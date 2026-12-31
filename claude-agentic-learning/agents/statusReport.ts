import Anthropic from "@anthropic-ai/sdk";
import type { MessageCreateParams } from "@anthropic-ai/sdk/resources/messages/messages.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const here: string = path.dirname(fileURLToPath(import.meta.url)); // .../agents

config({ path: path.resolve(here, "../.env.local") }); // loads ANTHROPIC_API_KEY

const client: Anthropic = new Anthropic();

const skill = {
    id: "skill_01HtWg7MYsdq9vnHSJ8fPdNL", // created by skills/status-report-skill/script.ts
};

const activityLog: string = [
    "09:12 Refactored proposal sidebar",
    "10:45 Kickoff meeting with Riverside Pavilion stakeholders",
    "14:02 Added fact-check route",
    "15:30 Waiting on legal review of MSA",
].join("\n");

const params: MessageCreateParams = {
    model: "claude-opus-5",
    max_tokens: 4096,
    container: {
        skills: [
            {
                type: "custom",
                skill_id: skill.id,
                version: "latest",
            },
        ],
    },
    tools: [
        {
            type: "code_execution_20250825",
            name: "code_execution",
        },
    ],
    messages: [
        {
            role: "user",
            content: `Generate the daily status report from this activity log:\n\n${activityLog}`,
        },
    ],
};

const response = await client.messages.create(params);

for (const block of response.content) {
    if (block.type === "text") {
        console.log(block.text);
    }
}

console.log(`Stop reason: ${response.stop_reason}`);
