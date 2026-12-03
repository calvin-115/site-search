import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { app, BrowserWindow, dialog, ipcMain, nativeTheme, shell } from "electron";
import { isDirectory, searchSites } from "./search";
import { readSites, writeSites } from "./sites";

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    title: "Site Search",
    backgroundColor: "#0d1117",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  if (process.env.ELECTRON_RENDERER_URL) {
    window.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    window.loadFile(path.join(__dirname, "../renderer/index.html"));
  }
}

ipcMain.handle("sites:list", async () => {
  const sites = await readSites();
  return Promise.all(sites.map(async (site) => ({ ...site, missing: !(await isDirectory(site.path)) })));
});

ipcMain.handle("sites:pick-folder", async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({ properties: ["openDirectory"] });
  return canceled ? null : filePaths[0];
});

ipcMain.handle("sites:add", async (_event, site: { name: string; path: string }) => {
  const sites = await readSites();
  if (sites.some((existing) => existing.path === site.path)) return "That folder is already registered.";

  await writeSites([...sites, { id: randomUUID(), ...site }]);
  return null;
});

ipcMain.handle("sites:remove", async (_event, id: string) => {
  const sites = await readSites();
  await writeSites(sites.filter((site) => site.id !== id));
});

ipcMain.handle("search", async (_event, query: string) => searchSites(await readSites(), query));

ipcMain.handle("read-file", async (_event, absolutePath: string) => {
  // The renderer may only read files inside a registered site, never anywhere on disk.
  const sites = await readSites();
  const insideSite = sites.some((site) => {
    const relative = path.relative(site.path, absolutePath);
    return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
  });
  if (!insideSite) throw new Error(`Not inside a registered site: ${absolutePath}`);
  return readFile(absolutePath, "utf8");
});

ipcMain.handle("open-in-editor", (_event, absolutePath: string, line: number, column: number) => {
  const filePath = encodeURI(absolutePath.replaceAll("\\", "/"));
  return shell.openExternal(`vscode://file/${filePath}:${line}:${column}`);
});

// The interface is dark-only, so the Windows title bar should match it.
nativeTheme.themeSource = "dark";

app.whenReady().then(createWindow);

app.on("window-all-closed", () => app.quit());
