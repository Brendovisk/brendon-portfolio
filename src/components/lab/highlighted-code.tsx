import { type CSSProperties, Fragment } from "react";

/** Shiki's `fontStyle` is a bit set: 1 italic, 2 bold, 4 underline. */
export type CodeToken = { content: string; color?: string; fontStyle?: number };

export function tokenStyle({ color, fontStyle = 0 }: CodeToken): CSSProperties {
  return {
    color,
    fontStyle: fontStyle & 1 ? "italic" : undefined,
    fontWeight: fontStyle & 2 ? 700 : undefined,
    textDecoration: fontStyle & 4 ? "underline" : undefined,
  };
}

export function HighlightedCode({ lines }: { lines: CodeToken[][] }) {
  return (
    <code>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && "\n"}
          {line.map((token, j) => (
            <span key={j} style={tokenStyle(token)}>
              {token.content}
            </span>
          ))}
        </Fragment>
      ))}
    </code>
  );
}
