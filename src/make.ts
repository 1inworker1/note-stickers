import { App, normalizePath } from "obsidian";

export interface MakeSticker {
  name: string;
  type: string;
  keywords: string;
  value: string;
  html: string;
}

interface MakeIcon {
  id?: string;
  name?: string;
  path?: string;
}

interface MakeIconSet {
  id: string;
  name: string;
  path: string;
  type: "iconset";
  description?: string;
  tags?: string[];
  icons?: Array<MakeIcon | string>;
  theme?: string;
  format?: string;
  created?: number;
  modified?: number;
}

interface MakeAssets {
  getAsset?: (id: string) => MakeIconSet | null;
  getIcon?: (id: string) => Promise<string | undefined>;
  cacheIcon?: (id: string, html: string) => void;
  saveIconset: (iconset: MakeIconSet) => Promise<boolean>;
  reindexAssets?: () => Promise<void>;
}

interface MakeSuperstate {
  settings?: { fmKeySticker?: string };
  imagesCache?: Map<string, string>;
  pathsIndex?: Map<string, { label?: { sticker?: string } }>;
  assets?: MakeAssets;
  ui: {
    allStickers: () => MakeSticker[];
    getSticker: (value: string) => string;
    getUIPath: (path: string) => string;
  };
}

const CUSTOM_SET_ID = "note-stickers";
const CUSTOM_SET_PATH = `.space/assets/icons/${CUSTOM_SET_ID}`;

export function getMakeSuperstate(app: App): MakeSuperstate | null {
  const appWithPlugins = app as unknown as {
    plugins?: { plugins?: Record<string, { superstate?: MakeSuperstate }> };
  };
  const superstate = appWithPlugins.plugins?.plugins?.["make-md"]?.superstate;
  return superstate?.ui ? superstate : null;
}

export function getMakeStickers(app: App): MakeSticker[] {
  try {
    const make = getMakeSuperstate(app);
    const stickers = [...(make?.ui.allStickers() ?? [])];
    const existing = new Set(stickers.map((sticker) => `${sticker.type}//${sticker.value}`));
    for (const icon of make?.assets?.getAsset?.(CUSTOM_SET_ID)?.icons ?? []) {
      const id = typeof icon === "string" ? icon.replace(/\.[^.]+$/, "") : icon.id || icon.name;
      if (!id || existing.has(`${CUSTOM_SET_ID}//${id}`)) {
        continue;
      }
      stickers.push({
        name: typeof icon === "string" ? id : icon.name || id,
        type: CUSTOM_SET_ID,
        keywords: "custom user",
        value: id,
        html: "",
      });
    }
    return stickers;
  } catch (error) {
    console.error("Note Stickers: failed to read MAKE.md stickers", error);
    return [];
  }
}

export function makeStickerValue(sticker: MakeSticker): string {
  return `${sticker.type}//${sticker.value}`;
}

export function getMakePropertyName(app: App, fallback: string): string {
  return getMakeSuperstate(app)?.settings?.fmKeySticker?.trim() || fallback;
}

export function getMakePathSticker(app: App, path: string): string {
  const value = getMakeSuperstate(app)?.pathsIndex?.get(path)?.label?.sticker;
  return typeof value === "string" ? value : "";
}

export function getMakeStickerHtml(app: App, value: string): string {
  try {
    return getMakeSuperstate(app)?.ui.getSticker(value) ?? "";
  } catch (error) {
    console.error("Note Stickers: failed to render MAKE.md sticker", error);
    return "";
  }
}

export function getMakeImageSource(app: App, value: string): string {
  const make = getMakeSuperstate(app);
  if (!make) {
    return "";
  }

  const imageMatch = value.match(/^image\/\/(.*)$/);
  if (imageMatch) {
    const path = make.imagesCache?.get(imageMatch[1]);
    return path ? make.ui.getUIPath(path) : "";
  }

  const customMatch = value.match(/^note-stickers\/\/(.+)$/);
  if (!customMatch) {
    return "";
  }
  const icon = make.assets
    ?.getAsset?.(CUSTOM_SET_ID)
    ?.icons?.find((item) =>
      typeof item === "string"
        ? item.replace(/\.[^.]+$/, "") === customMatch[1]
        : (item.id || item.name) === customMatch[1],
    );
  const path = typeof icon === "string" ? icon : icon?.path;
  if (!path || !/\.[a-z0-9]+$/i.test(path)) {
    return "";
  }
  const fullPath = path.startsWith(".space/") ? path : `${CUSTOM_SET_PATH}/${path}`;
  const source = make.ui.getUIPath(normalizePath(fullPath));
  const attribute = source.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  make.assets?.cacheIcon?.(value, `<img src="${attribute}" />`);
  return source;
}

export async function preloadMakeSticker(app: App, value: string): Promise<boolean> {
  const assets = getMakeSuperstate(app)?.assets;
  if (!assets?.getIcon) {
    return false;
  }
  try {
    return Boolean(await assets.getIcon(value));
  } catch {
    return false;
  }
}

let pendingImport: Promise<void> = Promise.resolve();

export function registerMakeImage(app: App, filename: string, data: ArrayBuffer): Promise<string> {
  const result = pendingImport.then(() => importImage(app, filename, data));
  pendingImport = result.then(() => {}, () => {});
  return result;
}

async function importImage(app: App, filename: string, data: ArrayBuffer): Promise<string> {
  const assets = getMakeSuperstate(app)?.assets;
  if (!assets) {
    throw new Error("MAKE.md asset manager is unavailable");
  }

  const safeName = filename.replace(/[\\/:*?"<>|]/g, "-");
  await ensureFolder(app, CUSTOM_SET_PATH);
  const existing = assets.getAsset?.(CUSTOM_SET_ID) ?? null;
  const icons = [...(existing?.icons ?? [])];
  const usedIds = new Set(icons.map(icon =>
    typeof icon === "string" ? icon.replace(/\.[^.]+$/, "") : icon.id || icon.name
  ));
  const path = await availablePath(app, CUSTOM_SET_PATH, safeName, usedIds);
  await app.vault.adapter.writeBinary(path, data);

  const createdName = path.split("/").pop() ?? safeName;
  const dot = createdName.lastIndexOf(".");
  const iconId = dot > 0 ? createdName.slice(0, dot) : createdName;
  icons.push({ id: iconId, name: iconId, path: createdName });

  const saved = await assets.saveIconset({
    ...existing,
    id: CUSTOM_SET_ID,
    name: existing?.name || "Note Stickers",
    path: CUSTOM_SET_PATH,
    type: "iconset",
    description: existing?.description || "Images added by Note Stickers",
    tags: existing?.tags || ["custom", "user"],
    icons,
    theme: existing?.theme || "auto",
    format: existing?.format || "mixed",
    created: existing?.created || Date.now(),
    modified: Date.now(),
  });
  if (saved === false) {
    await app.vault.adapter.remove(path);
    throw new Error("MAKE.md rejected the Note Stickers icon set");
  }
  await assets.reindexAssets?.();
  return `${CUSTOM_SET_ID}//${iconId}`;
}

async function ensureFolder(app: App, folder: string): Promise<void> {
  let current = "";
  for (const part of normalizePath(folder).split("/").filter(Boolean)) {
    current = current ? `${current}/${part}` : part;
    if (!(await app.vault.adapter.exists(current))) {
      await app.vault.adapter.mkdir(current);
    }
  }
}

async function availablePath(app: App, folder: string, filename: string, usedIds: ReadonlySet<string | undefined>): Promise<string> {
  const dot = filename.lastIndexOf(".");
  const base = dot > 0 ? filename.slice(0, dot) : filename;
  const extension = dot > 0 ? filename.slice(dot) : "";
  let index = 0;
  while (true) {
    const suffix = index ? `-${index}` : "";
    const path = normalizePath(`${folder}/${base}${suffix}${extension}`);
    if (!usedIds.has(base + suffix) && !(await app.vault.adapter.exists(path))) {
      return path;
    }
    index += 1;
  }
}
