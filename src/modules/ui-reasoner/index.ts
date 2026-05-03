import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';
import type { Intent, ASTNode } from '../../models/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const openai = new OpenAI();

export class UIReasoner {
  async plan(intent: Intent): Promise<ASTNode> {
    console.log(`[UIReasoner] Planning layout with LLM for appType: ${intent.appType}, style: ${intent.style}`);
    
    // Load Master Patterns (Phase 2)
    // Up navigate from dist/modules/ui-reasoner -> dist/modules -> dist -> root -> src/data
    const patternsPath = path.join(__dirname, '../../../src/data/patterns.json');
    let patternsString = "";
    try {
      patternsString = fs.readFileSync(patternsPath, 'utf-8');
    } catch (e) {
      console.warn("Could not load patterns.json", e);
    }
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are an expert UI/UX developer. Given the application intent, generate a rich, deeply nested Abstract Syntax Tree (AST) representing the UI. 
Use modern Tailwind CSS classes in 'props.className' to make it look beautiful, responsive, and aligned with the requested style.

You MUST return a JSON object with a single root key "ast" that matches this TypeScript interface:
interface ASTNode {
  id: string;
  type: string; // e.g., 'Container', 'Header', 'Main', 'Widget', 'Card', 'Sidebar'
  props: {
    className?: string; // Tailwind classes
    title?: string; // For text content
    [key: string]: any;
  };
  children: ASTNode[];
}

Ensure the root node is a 'Container' covering the full screen (min-h-screen) with appropriate background and text colors based on the requested style (e.g. dark mode -> bg-gray-900 text-white). Build out a modern layout including a header, main content area, and sections for the requested features.

CRITICAL INSTRUCTIONS:
1. Use semantic Google Material Icons by embedding '<span class="material-symbols-outlined">icon_name</span>' in titles/text.
2. Draw inspiration from these MASTER HTML PATTERNS to structure your AST nodes, extracting the exact nested tailwind paradigms (like 'group', 'backdrop-blur', 'editorial-shadow'), but adapt the text and intent to the user's prompt:
${patternsString}`
        },
        {
          role: "user",
          content: `Intent: ${JSON.stringify(intent)}`
        }
      ]
    });

    const content = response.choices[0]?.message.content;
    if (!content) {
      throw new Error("Failed to generate AST");
    }

    const parsed = JSON.parse(content);
    return parsed.ast as ASTNode;
  }
}
