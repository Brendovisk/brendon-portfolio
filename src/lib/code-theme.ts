import type { ThemeRegistration } from "shiki";

// Turbopack takes MDX plugins by name with serialisable options only, so the theme is a plain object.
export const codeTheme: ThemeRegistration = {
  name: "composing-room",
  type: "dark",
  colors: { "editor.foreground": "#ecebe7" },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#8b877f", fontStyle: "italic" } },
    { scope: ["keyword", "storage", "constant.language", "constant.numeric"], settings: { foreground: "#e8412e" } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: "#8b877f" } },
    { scope: ["entity.name.function", "support.function"], settings: { fontStyle: "bold" } },
  ],
};
