// Shared by the fetch-*.mjs scripts: reads pages from the wiki and completes an
// archive under src/assets/<folder>/. What is on file may be edited by hand, so
// it stays, unless --refresh asks for new lore files.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { polishLore } from "./lore-cleaner.mjs";

export const API = "https://warhammer40k.fandom.com/api.php";
const ASSETS = resolve(dirname(fileURLToPath(import.meta.url)), "../../src/assets");

const args = process.argv.slice(2);
const refresh = args.includes("--refresh");

/** The assets folder: src/assets, or the one named on the command line (a copy, for a trial run). */
export function assetsDir() {
  const folder = args.find((arg) => !arg.startsWith("--"));
  return folder ? resolve(folder) : ASSETS;
}

export const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function stripWikitext(s) {
  let t = s;
  // templates {{...}}, nested ones included
  for (let i = 0; i < 8; i++) t = t.replace(/\{\{[^{}]*\}\}/g, "");
  t = t.replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, "");
  t = t.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2");
  t = t.replace(/\[\[([^\]]+)\]\]/g, "$1");
  t = t.replace(/<ref[^>]*\/>/g, "");
  t = t.replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "");
  t = t.replace(/<[^>]+>/g, "");
  t = t.replace(/'{2,5}/g, "");
  t = t.replace(/\{\|[\s\S]*?\|\}/g, "");
  t = t.replace(/^=+\s*(.+?)\s*=+\s*$/gm, "\n## $1\n");
  return t.replace(/\n{3,}/g, "\n\n").trim();
}

async function fetchLore(page) {
  const url = `${API}?action=parse&page=${encodeURIComponent(page)}&format=json&prop=wikitext&redirects=1`;
  const res = await fetch(url, { headers: { "User-Agent": "astropath-lore-fetch/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${page}`);
  const json = await res.json();
  if (json.error) throw new Error(`API error for ${page}: ${json.error.info}`);
  const lore = polishLore(stripWikitext(json.parse?.wikitext?.["*"] ?? "")).trimEnd();
  if (!lore) throw new Error(`empty page: ${page}`);
  return lore;
}

const readJson = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {});
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + "\n");

/** Files of a record: `<id>.json` + `<id>.md`, or `<id>/data.json` + `<id>/lore.md`. */
export const flatFiles = (id) => ({ data: `${id}.json`, lore: `${id}.md` });
export const folderFiles = (id) => ({ data: join(id, "data.json"), lore: join(id, "lore.md") });

/**
 * Adds the `entries`, lore files and fields that are missing. With --refresh it
 * also replaces the lore files that a page can give. A field on file always wins
 * over the one in the script. A page that cannot be fetched leaves its record as
 * it is, and records that the script does not name stay in the index.
 */
export async function completeArchive({ dir, entries, files = flatFiles, delay = 400 }) {
  const failed = [];
  const added = [];
  let written = 0;
  const indexPath = join(dir, "index.json");
  const index = readJson(indexPath);
  const order = index.order ?? [];

  for (const { staticLore, ...entry } of entries) {
    const paths = files(entry.id);
    const dataPath = join(dir, paths.data);
    const lorePath = join(dir, paths.lore);
    let lore;
    if (existsSync(lorePath) && !(refresh && entry.page)) {
      console.log(`${entry.title}: kept`);
    } else if (!entry.page) {
      lore = staticLore;
    } else {
      try {
        lore = await fetchLore(entry.page);
        console.log(`${entry.title}: ok (${lore.length} chars)`);
      } catch (err) {
        failed.push(entry.id);
        console.log(`${entry.title}: FAIL, record left as it is: ${err.message}`);
        continue;
      } finally {
        await pause(delay);
      }
    }

    mkdirSync(dirname(dataPath), { recursive: true });
    const source = entry.page ? `https://warhammer40k.fandom.com/wiki/${entry.page}` : null;
    const onFile = readJson(dataPath);
    const missing = Object.entries({ ...entry, source }).filter(([key]) => !(key in onFile));
    if (missing.length) writeJson(dataPath, { ...onFile, ...Object.fromEntries(missing) });
    if (lore) {
      writeFileSync(lorePath, lore + "\n");
      written++;
    }
    if (!order.includes(entry.id)) added.push(entry.id);
  }

  if (written || added.length) {
    const nextOrder = [...order, ...added];
    writeJson(indexPath, {
      ...index,
      fetchedAt: new Date().toISOString(),
      source: "Warhammer 40k Fandom Wiki (CC-BY-SA)",
      count: nextOrder.length,
      order: nextOrder,
    });
  }
  console.log(`\n${written} lore files written, ${failed.length} failed, in ${dir}`);
  if (failed.length) process.exitCode = 1;
}
