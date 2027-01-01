import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const here: string = path.dirname(fileURLToPath(import.meta.url));

config({ path: path.resolve(here, "../.env.local") }); // loads ANTHROPIC_API_KEY

const client: Anthropic = new Anthropic();

const getWeather = betaZodTool({
    name: "get_weather",
    description: "Get the current weather for a given location.",
    inputSchema: z.object({
        city: z.string().describe("The location to get the weather for."),
    }),
    run: ({ city }) => {
        const result = `${city} today: 34F, snow flurries`;
        console.log(`Tool call: get_weather(${city}) -> ${result}`);
        return result;
    },
});

const getForecast = betaZodTool({
    name: "get_forecast",
    description: "Get the weather forecast for the next three days for a given location.",
    inputSchema: z.object({
        city: z.string().describe("The location to get the weather forecast for."),
    }),
    run: ({ city }) => {
        const result = `${city}, next three days: 38F, 45F, and 52F, sunny`;
        console.log(`Tool call: get_forecast(${city}) -> ${result}`);
        return result;
    },
});

async function main(): Promise<void> {
    // Agentic loop handled by the SDK tool runner (Zod validates tool inputs).
    const runner = client.beta.messages.toolRunner({
        model: "claude-sonnet-5",
        max_tokens: 2048,
        tools: [getWeather, getForecast],
        thinking: { type: "adaptive", display: "summarized" },
        output_config: { effort: "high" },
        messages: [
            {
                role: "user",
                content:
                    "Plan a road trip out of San Francisco with two stops, weighing weather and drive time.",
            },
        ],
    });

    for await (const message of runner) {
        console.log(`Stop reason: ${message.stop_reason}`);
        for (const block of message.content) {
            if (block.type === "text") {
                console.log(block.text);
            }
        }
    }

    // Same web-search demo as the original script.
    const topTouristCountries = await client.messages.create({
        model: "claude-sonnet-5",
        max_tokens: 2048,
        tools: [{ type: "web_search_20250305", name: "web_search" }],
        messages: [
            {
                role: "user",
                content: "Find top 5 most famous tourist countries in the world.",
            },
        ],
    });

    for (const block of topTouristCountries.content) {
        if (block.type === "server_tool_use") {
            console.log(`Tool call: ${block.name} -> ${JSON.stringify(block.input)}`);
        }
        if (block.type === "text") {
            console.log(block.text);
        }
    }
}

main().catch(console.error);
