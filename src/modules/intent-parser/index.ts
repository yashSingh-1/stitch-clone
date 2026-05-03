import OpenAI from 'openai';
import type { Intent } from '../../models/types.js';

const openai = new OpenAI();

export class IntentParser {
  async parse(prompt: string): Promise<Intent> {
    console.log(`[IntentParser] Parsing prompt: "${prompt}"`);
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are an AI UI Intent Parser. Extract the intent from the prompt. Always return valid JSON matching this structure exactly:\n{\n  \"appType\": \"string\",\n  \"features\": [\"string\"],\n  \"style\": \"string\",\n  \"theme\": {\n    \"colors\": {\n      \"primary\": \"#hex\",\n      \"secondary\": \"#hex\",\n      \"surface\": \"#hex\",\n      \"background\": \"#hex\",\n      \"on-primary\": \"#hex\",\n      \"on-surface\": \"#hex\"\n    },\n    \"fonts\": { \"body\": [\"Manrope\", \"sans-serif\"] }\n  }\n}\nIf the user provides a vague prompt, explicitly hallucinate and generate 3 to 5 realistic standard features for that kind of app, and select a beautiful modern color hex palette for the theme taking the style request into account."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    });

    const content = response.choices[0]?.message.content;
    if (!content) {
      throw new Error("Failed to generate intent");
    }

    return JSON.parse(content) as Intent;
  }
}
