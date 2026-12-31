import Anthropic, { toFile } from "@anthropic-ai/sdk";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url)); // .../skills/status-report-skill

config({ path: path.resolve(here, "../../.env.local") }); // loads ANTHROPIC_API_KEY

const client = new Anthropic();

const skill = await client.skills.create({  
   "display_name": "Status Report Generator",
    "files": [
    await toFile(
      fs.createReadStream(path.join(here, "SKILL.md")),
      "status-report-skill/SKILL.md", // keep the folder name in the path
    ),
  ],
});

console.log("Created skill:", skill);