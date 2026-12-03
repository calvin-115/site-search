import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { app } from "electron";

export type Site = {
  id: string;
  name: string;
  path: string;
};

const REGISTRY_FILE = path.join(app.getPath("userData"), "sites.json");

export async function readSites(): Promise<Site[]> {
  try {
    return JSON.parse(await readFile(REGISTRY_FILE, "utf8"));
  } catch (error) {
    // No registry yet on first run.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function writeSites(sites: Site[]) {
  await writeFile(REGISTRY_FILE, JSON.stringify(sites, null, 2) + "\n");
}
