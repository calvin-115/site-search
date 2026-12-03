import { contextBridge, ipcRenderer } from "electron";
import type { SiteResult } from "../main/search";
import type { Site } from "../main/sites";

export type SiteWithStatus = Site & { missing: boolean };

const api = {
  listSites: (): Promise<SiteWithStatus[]> => ipcRenderer.invoke("sites:list"),
  pickFolder: (): Promise<string | null> => ipcRenderer.invoke("sites:pick-folder"),
  addSite: (site: Omit<Site, "id">): Promise<string | null> => ipcRenderer.invoke("sites:add", site),
  removeSite: (id: string): Promise<void> => ipcRenderer.invoke("sites:remove", id),
  search: (query: string): Promise<SiteResult[]> => ipcRenderer.invoke("search", query),
  readFile: (absolutePath: string): Promise<string> => ipcRenderer.invoke("read-file", absolutePath),
  openInEditor: (absolutePath: string, line: number, column: number): Promise<void> =>
    ipcRenderer.invoke("open-in-editor", absolutePath, line, column),
};

export type Api = typeof api;

contextBridge.exposeInMainWorld("api", api);
