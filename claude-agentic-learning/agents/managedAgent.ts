import Anthropic from "@anthropic-ai/sdk";
import { config } from "dotenv";

config({ path: ".env.local" }); // loads ANTHROPIC_API_KEY

const client = new Anthropic();

const agent = await client.beta.agents.create({
   name: "Line Counter",
   model: "claude-haiku-5-5",
   system: "You are a helpful agent that completes small file tasks.",
   tools: [
    {
        "type": "agent_toolset_20260401", "default_config": {"enabled": true}
    }
   ]
})

const environment = await client.beta.environments.create({
    name: "Line Counter Environment",
    config: { 
        "type": "cloud",
        "networking": {"type": "limited"},
    }  
});

const session = await client.beta.sessions.create({
    agent: agent.id,
    environment_id: environment.id,
    title: "Line Counter Session",
});

// 1. Open the stream first
const stream = await client.beta.sessions.events.stream(session.id);

// 2. Send the kickoff message
await client.beta.sessions.events.send(session.id, {
  events: [
    {
      type: "user.message",
      content: [
        {
          type: "text",
          text: "Create a file in the temp directory, count its lines, and report back.",
        },
      ],
    },
  ],
});

// 3. Read what the agent does
for await (const event of stream) {
  if (event.type === "agent.message") {
    for (const block of event.content) {
      if (block.type === "text") process.stdout.write(block.text);
    }
  } else if (event.type === "agent.tool_use") {
    console.log(`\n[tool] ${event.name}`);
  } else if (event.type === "session.status_idle") {
    console.log("\n--- Agent done ---");
    break;
  }
}