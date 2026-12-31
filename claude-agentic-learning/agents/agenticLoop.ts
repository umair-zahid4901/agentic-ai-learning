import Anthropic from "@anthropic-ai/sdk";
import { config } from "dotenv";

config({ path: ".env.local" }); // loads ANTHROPIC_API_KEY

const client = new Anthropic();

const tools: Anthropic.Tool[] = [
    {
        name: "get_weather",
        description: "Get the current weather for a given location.",
        input_schema: {
        type: "object",
        properties: {
            city: {
            type: "string",
            description:"The location to get the weather for."
            }
        },
     required:["city"],
        },
    },
    {
        name: "get_forecast",
        description: "Get the weather forecast for the next three days for a given location.",
        input_schema: {
        type: "object",
        properties: {
            city: {
            type: "string",
            description:"The location to get the weather forecast for."
            }
        },
     required:["city"],
        },
    }
]

const getWeather = (city: string) => `${city} today: 34F, snow flurries`;
const getForecast = (city: string) => `${city}, next three days: 38F, 45F, and 52F, sunny`;

function runTool(name: string, input: unknown): string {
  console.log("Tool call:", name, input);
  switch (name) {
    case "get_weather":
      return getWeather((input as { city: string }).city);
    case "get_forecast":
      return getForecast((input as { city: string }).city);
  }
  throw new Error(`Unknown tool: ${name}`);
}

async function main() {
    const messages: Anthropic.MessageParam[] = [
    { role: "user", content: "Plan a road trip out of San Francisco with two stops, "
                   + "weighing weather and drive time." },
  ];

  while (true) {
    const response = await client.messages.create({
            model: "claude-sonnet-5",
            max_tokens: 2048,
            tools,
            thinking: {"type":"adaptive", "display":"summarized"},
            output_config:{"effort":"high"},
            messages
        });
        console.log(`Stop reason: ${response.stop_reason}`);

      const  topTouristCountries =  await client.messages.create({
            model: "claude-sonnet-5",
            max_tokens: 2048,
            tools:[{"type": "web_search_20250305","name": "web_search"}], // add the client web_search tool to the tools array
            messages: [{"role": "user", "content": "Find top 5 most famous tourist countries in the world."}],
        });

        for (const block of topTouristCountries.content) {
            if (block.type === "server_tool_use") {
                console.log(`Tool call: ${block.name} -> ${JSON.stringify(block.input)}`);
            }
            if (block.type === "text") {
                console.log(block.text);
            }
        }

        if (response.stop_reason === "end_turn") { //if claude decides no action needed further we can print the response and break the loop
            for (const block of response.content) {
                if (block.type === "text") { 
                    console.log(block.text);
                }
            }
            break;
        }

        else if (response.stop_reason === "tool_use") { //if claude decides to use a tool we can call the tool and add the result to the toolResults array
            const toolResults: Anthropic.ToolResultBlockParam[] = [];

            for (const block of response.content) {
                if (block.type === "tool_use") {
                    const toolResult = runTool(block.name, block.input); // run the tool with the provided input
                    console.log(`Tool call: ${block.name} -> ${toolResult}`);

                    toolResults.push({ // add the tool result to the toolResults array
                        type: "tool_result",
                        tool_use_id: block.id,
                        content: toolResult
                    });
                }
                messages.push({role: "assistant", content: response.content}); // add the assistant's response to the messages array
                messages.push({role: "user", content: toolResults}); // add the tool results to the messages array
            }
        }
        else {
            console.log(`Unknown stop reason: ${response.stop_reason}`);
            break;
        }
    }
}
main().catch(console.error);