// Prettier plugin: typeset RFC requirement keywords in markdown prose as
// [keyword]{.smallcaps}. Builds on the keep-tables plugin's markdown parser,
// so it has to be listed after that plugin in .prettierrc.
import { parsers as base } from "./prettier-keep-tables.mjs";

// The keywords listed in docs/chapters/1_introduction.md, longest first: those
// of RFC 2119, and "need not".
const keywords =
  "must not|shall not|should not|need not|must|shall|should|required|recommended|may|optional";
// A bracketed span (already formatted) or inline math, both kept as they
// are, or a bare keyword.
const pattern = new RegExp(
  String.raw`\[[^\]]*\]|\$[^$\n]*\$|(?<![\w-])(?:${keywords.replaceAll(" ", String.raw`\s+`)})(?![\w-])`,
  "gi",
);

const format = (text) =>
  text.replace(pattern, (match) =>
    /^[[$]/.test(match) ? match : `[${match.replace(/\s+/, " ")}]{.smallcaps}`,
  );

// Source ranges of prose text. Code, math and html are not text nodes; link
// texts are bracketed already; tables are printed verbatim, so wrapping a
// keyword there would break the column alignment.
function textRanges(node, ranges = []) {
  if (["link", "linkReference", "table"].includes(node.type)) return ranges;
  if (node.type === "text")
    ranges.push([node.position.start.offset, node.position.end.offset]);
  node.children?.forEach((child) => textRanges(child, ranges));
  return ranges;
}

export const parsers = {
  markdown: {
    ...base.markdown,
    // The printer reads prose from the source text and not from the syntax
    // tree, so the keywords are wrapped in the source before it is parsed.
    preprocess(text, options) {
      text = base.markdown.preprocess?.(text, options) ?? text;
      let out = "";
      let last = 0;
      for (const [start, end] of textRanges(
        base.markdown.parse(text, options),
      )) {
        out += text.slice(last, start) + format(text.slice(start, end));
        last = end;
      }
      return out + text.slice(last);
    },
  },
};
