import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { Site } from "./sites";

export type Match = {
  absolutePath: string;
  file: string;
  route: string | null;
  line: number;
  column: number;
  // [start, end) offsets into the line, one per hit on it.
  ranges: [number, number][];
  snippet: string;
  snippetStart: number;
};

export type SiteResult = {
  site: Site;
  matches: Match[];
};

const SKIP_DIRS = new Set([".git", ".next", ".turbo", ".vercel", "build", "coverage", "dist", "node_modules", "out"]);
const SEARCHABLE_EXTENSIONS = new Set([".html", ".js", ".json", ".jsx", ".md", ".mdx", ".mjs", ".ts", ".tsx"]);
const SKIP_FILES = new Set(["next-env.d.ts", "package-lock.json", "tsconfig.json"]);
// Files this large are generated or minified, never hand-edited content.
const MAX_FILE_BYTES = 1_000_000;

export async function isDirectory(folder: string) {
  return stat(folder).then(
    (stats) => stats.isDirectory(),
    () => false,
  );
}

export async function searchSites(sites: Site[], query: string): Promise<SiteResult[]> {
  const pattern = buildPattern(query);
  const results: SiteResult[] = [];

  for (const site of sites) {
    if (!(await isDirectory(site.path))) continue;

    const matches: Match[] = [];
    for await (const absolutePath of walk(site.path)) {
      if ((await stat(absolutePath)).size > MAX_FILE_BYTES) continue;

      const content = await readFile(absolutePath, "utf8");
      const file = path.relative(site.path, absolutePath).replaceAll("\\", "/");
      for (const found of content.matchAll(pattern)) {
        const match = toMatch(content, found.index, found[0].length, absolutePath, file);
        const previous = matches.at(-1);
        // Several hits on one line (like a tel: link and the visible number) are one result.
        if (previous?.absolutePath === absolutePath && previous.line === match.line) {
          previous.ranges.push(...match.ranges);
        } else {
          matches.push(match);
        }
      }
    }

    if (matches.length > 0) results.push({ site, matches });
  }

  return results;
}

function buildPattern(query: string) {
  const digits = query.replace(/\D/g, "");
  // Phone numbers are written many ways ("(555) 123-4567", "555.123.4567"),
  // so match the digits in order with any separators between them.
  if (/^[\d\s().+-]+$/.test(query) && digits.length >= 7) {
    return new RegExp(digits.split("").join("[\\s().-]*"), "g");
  }

  // Long text in JSX and Markdown is often wrapped across lines, so any
  // whitespace in the query matches any run of whitespace in the file.
  const words = query.trim().split(/\s+/).map(escapeRegExp);
  return new RegExp(words.join("\\s+"), "gi");
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function* walk(folder: string): AsyncGenerator<string> {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const fullPath = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(fullPath);
    } else if (SEARCHABLE_EXTENSIONS.has(path.extname(entry.name)) && !SKIP_FILES.has(entry.name)) {
      yield fullPath;
    }
  }
}

function toMatch(content: string, start: number, length: number, absolutePath: string, file: string): Match {
  const lineStart = content.lastIndexOf("\n", start - 1) + 1;
  const newline = content.indexOf("\n", start);
  const lineText = content.slice(lineStart, newline === -1 ? content.length : newline).replace(/\r$/, "");
  const column = start - lineStart;
  // A match can continue onto following lines; only its first line is highlighted.
  const end = Math.min(column + length, lineText.length);
  const indent = lineText.length - lineText.trimStart().length;
  // Very long (often minified) lines are cut to a window around the first hit.
  const snippetStart = Math.max(indent, column - 80);

  return {
    absolutePath,
    file,
    route: routeFor(file),
    line: content.slice(0, start).split("\n").length,
    column: column + 1,
    ranges: [[column, end]],
    snippet: lineText.slice(snippetStart, snippetStart + 300).trimEnd(),
    snippetStart,
  };
}

function routeFor(file: string) {
  const appPage = file.match(/^(?:src\/)?app\/(?:(.*)\/)?page\.(?:jsx?|tsx?|mdx?)$/);
  if (appPage) return toRoute(appPage[1] ?? "");

  const pagesPage = file.match(/^(?:src\/)?pages\/(.*)\.(?:jsx?|tsx?|mdx?)$/);
  if (pagesPage && !pagesPage[1].startsWith("api/") && !pagesPage[1].startsWith("_")) {
    return toRoute(pagesPage[1].replace(/(^|\/)index$/, ""));
  }

  return null;
}

function toRoute(folderPath: string) {
  // Route groups like "(marketing)" and parallel slots like "@modal" don't appear in the URL.
  const segments = folderPath.split("/").filter((segment) => segment && !/^\(.*\)$/.test(segment) && !segment.startsWith("@"));
  return "/" + segments.join("/");
}
