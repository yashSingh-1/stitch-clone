import type { ASTNode, ThemeTokens } from '../../models/types.js';

export class Codegen {
  async generateHTML(ast: ASTNode, theme?: ThemeTokens): Promise<string> {
    console.log(`[Codegen] Generating HTML for AST root: ${ast.id}`);
    
    // Simplistic recursive AST -> HTML converter for demonstration
    const walk = (node: ASTNode): string => {
      const tag = (node.type === "Container" || node.type === "Main" || node.type === "Widget" || node.type === "Card" || node.type === "Sidebar") ? "div" : 
                  (node.type === "Header") ? "header" : "div";
      
      let html = `<${tag} id="${node.id}" class="${node.props.className || ''}">`;
      
      if (node.props.title) {
        html += `<span class="block mb-2 font-bold">${node.props.title}</span>`;
      }
      
      if (node.children && node.children.length > 0) {
        for (const child of node.children) {
          html += walk(child);
        }
      }
      
      html += `</${tag}>`;
      return html;
    };
    
    
    // Inject Tailwind CDN so the rendered HTML looks beautiful immediately
    // Applying Phase 1: Theme & Shell Injection
    const themeConfig = theme ? {
      darkMode: "class",
      theme: {
        extend: {
          colors: theme.colors || {},
          fontFamily: theme.fonts || { body: ["Manrope", "sans-serif"] }
        }
      }
    } : {};

    const fullHtml = `<!DOCTYPE html>
<html class="scroll-smooth" lang="en">
<head>
  <meta charset="utf-8"/>
  <meta content="width=device-width, initial-scale=1.0" name="viewport"/>
  <title>Generated UI</title>
  <script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@200;300;400;500;600;700;800&display=swap" rel="stylesheet"/>
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
  <script id="tailwind-config">
    tailwind.config = ${JSON.stringify(themeConfig, null, 2)};
  </script>
  <style>
    .material-symbols-outlined {
        font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
    }
    body { font-family: 'Manrope', sans-serif; }
    .editorial-shadow { box-shadow: 0 20px 40px rgba(17, 30, 30, 0.06); }
    .glass-nav { backdrop-filter: blur(12px); }
  </style>
</head>
<body class="bg-background text-on-surface">
  ${walk(ast)}
</body>
</html>`;

    return fullHtml;
  }
}
