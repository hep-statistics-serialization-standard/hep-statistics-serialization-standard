// Prettier plugin: format markdown as usual, but print tables verbatim.
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

let md;
try {
  md = await import("prettier/plugins/markdown");
} catch {
  // prettier installed globally: resolve from the running binary
  const req = createRequire(realpathSync(process.argv[1]));
  md = await import(
    pathToFileURL(req.resolve("prettier/plugins/markdown")).href
  );
}
const { parsers: baseParsers, printers: basePrinters } = md.printers
  ? md
  : md.default;
const base = basePrinters.mdast;
const astFormat = "mdast-keep-tables";

export const parsers = {
  markdown: { ...baseParsers.markdown, astFormat },
};

export const printers = {
  [astFormat]: {
    ...base,
    print(path, options, print, args) {
      const { node } = path;
      if (node.type === "table")
        return options.originalText.slice(
          node.position.start.offset,
          node.position.end.offset,
        );
      return base.print(path, options, print, args);
    },
  },
};
