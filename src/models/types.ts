export interface Intent {
  appType: string;
  features: string[];
  style: string;
  theme: ThemeTokens;
}

export interface ASTNode {
  id: string;
  type: string;
  props: Record<string, any>;
  children: ASTNode[];
}

export interface ThemeTokens {
  colors: Record<string, string>;
  fonts: Record<string, string>;
  spacing: Record<string, string>;
}