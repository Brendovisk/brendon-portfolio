import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HighlightedCode, tokenStyle } from "./highlighted-code";

describe("HighlightedCode", () => {
  it("renders each token as a styled span, line by line, keeping the text exact", () => {
    const { container } = render(
      <HighlightedCode
        lines={[
          [{ content: "const", color: "#e8412e" }, { content: " a = 1;" }],
          [{ content: "// done", color: "#8b877f", fontStyle: 1 }],
        ]}
      />,
    );
    const code = container.querySelector("code")!;
    expect(code.textContent).toBe("const a = 1;\n// done");
    const [keyword, , comment] = code.querySelectorAll("span");
    expect(keyword).toHaveStyle({ color: "#e8412e" });
    expect(comment).toHaveStyle({ fontStyle: "italic" });
  });

  it("maps Shiki's font style bits", () => {
    expect(tokenStyle({ content: "", fontStyle: 0 })).toEqual({});
    expect(tokenStyle({ content: "", fontStyle: 3 })).toMatchObject({ fontStyle: "italic", fontWeight: 700 });
    expect(tokenStyle({ content: "", fontStyle: 4 })).toMatchObject({ textDecoration: "underline" });
  });
});
