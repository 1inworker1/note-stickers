var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => NoteStickersPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian6 = require("obsidian");

// src/picker.ts
var import_obsidian3 = require("obsidian");

// src/make.ts
var import_obsidian = require("obsidian");
var CUSTOM_SET_ID = "note-stickers";
var CUSTOM_SET_PATH = `.space/assets/icons/${CUSTOM_SET_ID}`;
function getMakeSuperstate(app) {
  var _a, _b, _c;
  const appWithPlugins = app;
  const superstate = (_c = (_b = (_a = appWithPlugins.plugins) == null ? void 0 : _a.plugins) == null ? void 0 : _b["make-md"]) == null ? void 0 : _c.superstate;
  return (superstate == null ? void 0 : superstate.ui) ? superstate : null;
}
function getMakeStickers(app) {
  var _a, _b, _c, _d, _e;
  try {
    const make = getMakeSuperstate(app);
    const stickers = [...(_a = make == null ? void 0 : make.ui.allStickers()) != null ? _a : []];
    const existing = new Set(stickers.map((sticker) => `${sticker.type}//${sticker.value}`));
    for (const icon of (_e = (_d = (_c = (_b = make == null ? void 0 : make.assets) == null ? void 0 : _b.getAsset) == null ? void 0 : _c.call(_b, CUSTOM_SET_ID)) == null ? void 0 : _d.icons) != null ? _e : []) {
      const id = typeof icon === "string" ? icon.replace(/\.[^.]+$/, "") : icon.id || icon.name;
      if (!id || existing.has(`${CUSTOM_SET_ID}//${id}`)) {
        continue;
      }
      stickers.push({
        name: typeof icon === "string" ? id : icon.name || id,
        type: CUSTOM_SET_ID,
        keywords: "custom user",
        value: id,
        html: ""
      });
    }
    return stickers;
  } catch (error) {
    console.error("Note Stickers: failed to read MAKE.md stickers", error);
    return [];
  }
}
function makeStickerValue(sticker) {
  return `${sticker.type}//${sticker.value}`;
}
function getMakePropertyName(app, fallback) {
  var _a, _b, _c;
  return ((_c = (_b = (_a = getMakeSuperstate(app)) == null ? void 0 : _a.settings) == null ? void 0 : _b.fmKeySticker) == null ? void 0 : _c.trim()) || fallback;
}
function getMakePathSticker(app, path) {
  var _a, _b, _c, _d;
  const value = (_d = (_c = (_b = (_a = getMakeSuperstate(app)) == null ? void 0 : _a.pathsIndex) == null ? void 0 : _b.get(path)) == null ? void 0 : _c.label) == null ? void 0 : _d.sticker;
  return typeof value === "string" ? value : "";
}
function getMakeStickerHtml(app, value) {
  var _a, _b;
  try {
    return (_b = (_a = getMakeSuperstate(app)) == null ? void 0 : _a.ui.getSticker(value)) != null ? _b : "";
  } catch (error) {
    console.error("Note Stickers: failed to render MAKE.md sticker", error);
    return "";
  }
}
function getMakeImageSource(app, value) {
  var _a, _b, _c, _d, _e, _f, _g;
  const make = getMakeSuperstate(app);
  if (!make) {
    return "";
  }
  const imageMatch = value.match(/^image\/\/(.*)$/);
  if (imageMatch) {
    const path2 = (_a = make.imagesCache) == null ? void 0 : _a.get(imageMatch[1]);
    return path2 ? make.ui.getUIPath(path2) : "";
  }
  const customMatch = value.match(/^note-stickers\/\/(.+)$/);
  if (!customMatch) {
    return "";
  }
  const icon = (_e = (_d = (_c = (_b = make.assets) == null ? void 0 : _b.getAsset) == null ? void 0 : _c.call(_b, CUSTOM_SET_ID)) == null ? void 0 : _d.icons) == null ? void 0 : _e.find(
    (item) => typeof item === "string" ? item.replace(/\.[^.]+$/, "") === customMatch[1] : (item.id || item.name) === customMatch[1]
  );
  const path = typeof icon === "string" ? icon : icon == null ? void 0 : icon.path;
  if (!path || !/\.[a-z0-9]+$/i.test(path)) {
    return "";
  }
  const fullPath = path.startsWith(".space/") ? path : `${CUSTOM_SET_PATH}/${path}`;
  const source = make.ui.getUIPath((0, import_obsidian.normalizePath)(fullPath));
  const attribute = source.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  (_g = (_f = make.assets) == null ? void 0 : _f.cacheIcon) == null ? void 0 : _g.call(_f, value, `<img src="${attribute}" />`);
  return source;
}
async function preloadMakeSticker(app, value) {
  var _a;
  const assets = (_a = getMakeSuperstate(app)) == null ? void 0 : _a.assets;
  if (!(assets == null ? void 0 : assets.getIcon)) {
    return false;
  }
  try {
    return Boolean(await assets.getIcon(value));
  } catch (e) {
    return false;
  }
}
var pendingImport = Promise.resolve();
function registerMakeImage(app, filename, data) {
  const result = pendingImport.then(() => importImage(app, filename, data));
  pendingImport = result.then(() => {
  }, () => {
  });
  return result;
}
async function importImage(app, filename, data) {
  var _a, _b, _c, _d, _e, _f;
  const assets = (_a = getMakeSuperstate(app)) == null ? void 0 : _a.assets;
  if (!assets) {
    throw new Error("MAKE.md asset manager is unavailable");
  }
  const safeName = filename.replace(/[\\/:*?"<>|]/g, "-");
  await ensureFolder(app, CUSTOM_SET_PATH);
  const existing = (_c = (_b = assets.getAsset) == null ? void 0 : _b.call(assets, CUSTOM_SET_ID)) != null ? _c : null;
  const icons = [...(_d = existing == null ? void 0 : existing.icons) != null ? _d : []];
  const usedIds = new Set(icons.map(
    (icon) => typeof icon === "string" ? icon.replace(/\.[^.]+$/, "") : icon.id || icon.name
  ));
  const path = await availablePath(app, CUSTOM_SET_PATH, safeName, usedIds);
  await app.vault.adapter.writeBinary(path, data);
  const createdName = (_e = path.split("/").pop()) != null ? _e : safeName;
  const dot = createdName.lastIndexOf(".");
  const iconId = dot > 0 ? createdName.slice(0, dot) : createdName;
  icons.push({ id: iconId, name: iconId, path: createdName });
  const saved = await assets.saveIconset({
    ...existing,
    id: CUSTOM_SET_ID,
    name: (existing == null ? void 0 : existing.name) || "Note Stickers",
    path: CUSTOM_SET_PATH,
    type: "iconset",
    description: (existing == null ? void 0 : existing.description) || "Images added by Note Stickers",
    tags: (existing == null ? void 0 : existing.tags) || ["custom", "user"],
    icons,
    theme: (existing == null ? void 0 : existing.theme) || "auto",
    format: (existing == null ? void 0 : existing.format) || "mixed",
    created: (existing == null ? void 0 : existing.created) || Date.now(),
    modified: Date.now()
  });
  if (saved === false) {
    await app.vault.adapter.remove(path);
    throw new Error("MAKE.md rejected the Note Stickers icon set");
  }
  await ((_f = assets.reindexAssets) == null ? void 0 : _f.call(assets));
  return `${CUSTOM_SET_ID}//${iconId}`;
}
async function ensureFolder(app, folder) {
  let current = "";
  for (const part of (0, import_obsidian.normalizePath)(folder).split("/").filter(Boolean)) {
    current = current ? `${current}/${part}` : part;
    if (!await app.vault.adapter.exists(current)) {
      await app.vault.adapter.mkdir(current);
    }
  }
}
async function availablePath(app, folder, filename, usedIds) {
  const dot = filename.lastIndexOf(".");
  const base = dot > 0 ? filename.slice(0, dot) : filename;
  const extension = dot > 0 ? filename.slice(dot) : "";
  let index = 0;
  while (true) {
    const suffix = index ? `-${index}` : "";
    const path = (0, import_obsidian.normalizePath)(`${folder}/${base}${suffix}${extension}`);
    if (!usedIds.has(base + suffix) && !await app.vault.adapter.exists(path)) {
      return path;
    }
    index += 1;
  }
}

// src/sticker.ts
var import_obsidian2 = require("obsidian");
var IMAGE_EXTENSION = /\.(avif|gif|jpe?g|png|svg|webp)(?:[?#].*)?$/i;
function getFileSticker(app, file, propertyName) {
  var _a, _b;
  const value = (_b = (_a = app.metadataCache.getFileCache(file)) == null ? void 0 : _a.frontmatter) == null ? void 0 : _b[propertyName];
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  return "";
}
function resolveInternalLink(app, href, sourcePath) {
  return app.metadataCache.getFirstLinkpathDest((0, import_obsidian2.getLinkpath)(href), sourcePath);
}
function unwrapImagePath(value) {
  let path = value.trim();
  if (path.startsWith("![[") && path.endsWith("]]")) {
    path = path.slice(3, -2);
  } else if (path.startsWith("[[") && path.endsWith("]]")) {
    path = path.slice(2, -2);
  }
  return path.split("|")[0].trim();
}
function isImageSticker(value) {
  return /^(?:https?:\/\/|data:image\/)/i.test(value) || IMAGE_EXTENSION.test(unwrapImagePath(value));
}
function resolveImageSource(app, value) {
  const path = unwrapImagePath(value);
  if (/^(?:https?:\/\/|data:image\/)/i.test(path)) {
    return path;
  }
  const file = app.vault.getAbstractFileByPath((0, import_obsidian2.normalizePath)(path));
  return file instanceof import_obsidian2.TFile ? app.vault.getResourcePath(file) : "";
}
function renderImage(element, source) {
  const image = document.createElement("img");
  image.src = source;
  image.alt = "";
  image.draggable = false;
  element.appendChild(image);
}
function getEmoji(value) {
  if (value.startsWith("emoji//")) {
    const content = value.slice("emoji//".length);
    try {
      return String.fromCodePoint(...content.split("-").map((code) => parseInt(code, 16)));
    } catch (e) {
      return content;
    }
  }
  return value.includes("//") ? null : value;
}
function renderEmoji(element, value) {
  const emoji = document.createElement("span");
  emoji.className = "note-stickers-emoji";
  emoji.textContent = value;
  element.appendChild(emoji);
}
function renderFallback(element, value) {
  const [type, content] = value.split("//", 2);
  if ((type === "lucide" || type === "ui") && content) {
    (0, import_obsidian2.setIcon)(element, content);
    if (element.childElementCount) {
      return;
    }
  }
  renderEmoji(element, value.includes("//") ? "\u{1F5BC}\uFE0F" : value);
}
function renderSticker(app, element, value, showEmptyIcon = false) {
  if (element.dataset.stickerValue === value && element.dataset.emptyIcon === String(showEmptyIcon)) {
    return;
  }
  element.dataset.stickerValue = value;
  element.dataset.emptyIcon = String(showEmptyIcon);
  element.replaceChildren();
  element.classList.toggle("is-empty", !value);
  if (!value) {
    if (showEmptyIcon) {
      (0, import_obsidian2.setIcon)(element, "smile-plus");
    }
    return;
  }
  const makeImageSource = getMakeImageSource(app, value);
  if (makeImageSource) {
    renderImage(element, makeImageSource);
    return;
  }
  if (isImageSticker(value)) {
    const source = resolveImageSource(app, value);
    if (source) {
      renderImage(element, source);
      return;
    }
  }
  const emoji = getEmoji(value);
  if (emoji) {
    renderEmoji(element, emoji);
    return;
  }
  const makeHtml = getMakeStickerHtml(app, value);
  if (makeHtml) {
    element.innerHTML = makeHtml;
    return;
  }
  if (value.includes("//") && element.dataset.stickerLoading !== value) {
    element.dataset.stickerLoading = value;
    void preloadMakeSticker(app, value).then((loaded) => {
      delete element.dataset.stickerLoading;
      if (loaded && element.isConnected && element.dataset.stickerValue === value) {
        element.dataset.stickerValue = "";
        renderSticker(app, element, value, showEmptyIcon);
      }
    });
  }
  renderFallback(element, value);
}

// src/picker.ts
var IMAGE_EXTENSIONS = /* @__PURE__ */ new Set(["avif", "gif", "jpeg", "jpg", "png", "svg", "webp"]);
var ROWS_PER_PAGE = 10;
var StickerPickerModal = class extends import_obsidian3.Modal {
  constructor(plugin, file) {
    super(plugin.app);
    this.plugin = plugin;
    this.file = file;
  }
  onOpen() {
    this.modalEl.addClass("note-stickers-modal");
    this.titleEl.setText(`\u0417\u043D\u0430\u0447\u043E\u043A: ${this.file.basename}`);
    this.contentEl.addClass("note-stickers-picker");
    this.contentEl.style.setProperty("--note-stickers-picker-scale", String(this.plugin.settings.pickerScale));
    const tabs = this.contentEl.createDiv({ cls: "note-stickers-picker-tabs" });
    this.libraryTab = tabs.createEl("button", { text: "\u0421\u0442\u0438\u043A\u0435\u0440\u044B MAKE.md" });
    this.imageTab = tabs.createEl("button", { text: "\u0421\u0432\u043E\u0438 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F" });
    this.panel = this.contentEl.createDiv({ cls: "note-stickers-picker-panel" });
    this.libraryTab.addEventListener("click", () => this.showLibraryPanel());
    this.imageTab.addEventListener("click", () => this.showImagePanel());
    new import_obsidian3.Setting(this.contentEl).addButton(
      (button) => button.setButtonText("\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A").setWarning().onClick(async () => {
        await this.app.fileManager.processFrontMatter(this.file, (frontmatter) => {
          delete frontmatter[this.plugin.getPropertyName()];
        });
        this.plugin.refreshAll();
        this.close();
      })
    );
    this.showLibraryPanel();
  }
  onClose() {
    this.contentEl.empty();
  }
  selectTab(tab) {
    this.libraryTab.classList.toggle("is-active", tab === "library");
    this.imageTab.classList.toggle("is-active", tab === "image");
    this.panel.empty();
  }
  showLibraryPanel() {
    this.selectTab("library");
    const stickers = getMakeStickers(this.app);
    let query = "";
    let type = "";
    let page = 0;
    new import_obsidian3.Setting(this.panel).setName("\u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043B\u044E\u0431\u043E\u0439 \u044D\u043C\u043E\u0434\u0437\u0438").addText((text) => text.setPlaceholder("\u041D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, \u{1F3AE}")).addButton(
      (button) => button.setButtonText("\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C").setCta().onClick(async () => {
        const input = this.panel.querySelector(".note-stickers-custom-emoji");
        const value = input == null ? void 0 : input.value.trim();
        if (!value) {
          new import_obsidian3.Notice("\u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u044D\u043C\u043E\u0434\u0437\u0438 \u0432 \u043F\u043E\u043B\u0435.");
          return;
        }
        await this.saveSticker(value);
      })
    );
    const customInput = this.panel.querySelector(".setting-item input");
    customInput == null ? void 0 : customInput.classList.add("note-stickers-custom-emoji");
    const controls = this.panel.createDiv({ cls: "note-stickers-library-controls" });
    const search = controls.createEl("input", {
      cls: "note-stickers-library-search",
      attr: { type: "search", placeholder: "\u041D\u0430\u0439\u0442\u0438 \u0441\u0442\u0438\u043A\u0435\u0440\u2026" }
    });
    const typeSelect = controls.createEl("select", { cls: "note-stickers-type-select" });
    typeSelect.createEl("option", { text: "\u0412\u0441\u0435 \u043D\u0430\u0431\u043E\u0440\u044B", attr: { value: "" } });
    for (const stickerType of new Set(stickers.map((sticker) => sticker.type))) {
      typeSelect.createEl("option", { text: stickerType, attr: { value: stickerType } });
    }
    const grid = this.panel.createDiv({ cls: "note-stickers-library-grid" });
    const pagination = this.panel.createDiv({ cls: "note-stickers-pagination" });
    const render = () => {
      const normalizedQuery = query.trim().toLowerCase();
      const matches = stickers.filter((sticker) => {
        const matchesType = !type || sticker.type === type;
        const haystack = `${sticker.name} ${sticker.keywords} ${sticker.type}`.toLowerCase();
        return matchesType && (!normalizedQuery || haystack.includes(normalizedQuery));
      });
      const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length;
      const pageSize = Math.max(1, columns) * ROWS_PER_PAGE;
      const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
      page = Math.min(page, pageCount - 1);
      grid.empty();
      pagination.empty();
      const start = page * pageSize;
      for (const sticker of matches.slice(start, start + pageSize)) {
        this.renderLibraryChoice(grid, sticker);
      }
      if (!matches.length) {
        grid.createDiv({
          cls: "note-stickers-picker-empty",
          text: "\u0421\u0442\u0438\u043A\u0435\u0440\u044B MAKE.md \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435, \u0447\u0442\u043E MAKE.md \u0432\u043A\u043B\u044E\u0447\u0451\u043D."
        });
      }
      if (pageCount > 1) {
        const previous = pagination.createEl("button", { text: "\u2190 \u041D\u0430\u0437\u0430\u0434" });
        previous.disabled = page === 0;
        previous.addEventListener("click", () => {
          page -= 1;
          render();
        });
        pagination.createSpan({ text: "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430" });
        const pageInput = pagination.createEl("input", {
          cls: "note-stickers-page-input",
          attr: {
            type: "number",
            min: "1",
            max: String(pageCount),
            value: String(page + 1),
            "aria-label": "\u041D\u043E\u043C\u0435\u0440 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B"
          }
        });
        const openPage = () => {
          const requestedPage = Number.parseInt(pageInput.value, 10);
          if (Number.isFinite(requestedPage)) {
            page = Math.min(pageCount - 1, Math.max(0, requestedPage - 1));
          }
          render();
        };
        pageInput.addEventListener("change", openPage);
        pageInput.addEventListener("keydown", (event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            openPage();
          }
        });
        pagination.createSpan({ text: `\u0438\u0437 ${pageCount}` });
        const next = pagination.createEl("button", { text: "\u0412\u043F\u0435\u0440\u0451\u0434 \u2192" });
        next.disabled = page === pageCount - 1;
        next.addEventListener("click", () => {
          page += 1;
          render();
        });
      }
    };
    search.addEventListener("input", () => {
      query = search.value;
      page = 0;
      render();
    });
    typeSelect.addEventListener("change", () => {
      type = typeSelect.value;
      page = 0;
      render();
    });
    render();
  }
  renderLibraryChoice(grid, sticker) {
    const value = makeStickerValue(sticker);
    const button = grid.createEl("button", { cls: "note-stickers-library-choice" });
    button.title = `${sticker.name} (${sticker.type})`;
    const icon = button.createSpan({ cls: "note-stickers-library-icon" });
    renderSticker(this.app, icon, value);
    button.addEventListener("click", async () => this.saveSticker(value));
  }
  showImagePanel() {
    this.selectTab("image");
    const tabs = this.panel.createDiv({ cls: "note-stickers-picker-tabs" });
    const customTab = tabs.createEl("button", { text: "\u041C\u043E\u0438 \u0441\u0442\u0438\u043A\u0435\u0440\u044B" });
    const vaultTab = tabs.createEl("button", { text: "\u0424\u0430\u0439\u043B\u044B \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0430" });
    const panel = this.panel.createDiv();
    const selectImageTab = (tab) => {
      customTab.classList.toggle("is-active", tab === "custom");
      vaultTab.classList.toggle("is-active", tab === "vault");
      panel.empty();
      if (tab === "custom") {
        this.showCustomImagesPanel(panel);
      } else {
        this.showVaultImagesPanel(panel);
      }
    };
    customTab.addEventListener("click", () => selectImageTab("custom"));
    vaultTab.addEventListener("click", () => selectImageTab("vault"));
    selectImageTab("custom");
  }
  showCustomImagesPanel(panel) {
    const input = panel.createEl("input", { attr: { type: "file", accept: "image/*", hidden: "" } });
    new import_obsidian3.Setting(panel).setName("\u0417\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435").setDesc("\u0424\u0430\u0439\u043B \u0431\u0443\u0434\u0435\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D \u0432 \u043E\u0431\u0449\u0435\u043C \u043D\u0430\u0431\u043E\u0440\u0435 .space/assets/icons/note-stickers.").addButton(
      (button) => button.setButtonText("\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0444\u0430\u0439\u043B").setCta().onClick(() => input.click())
    );
    input.addEventListener("change", async () => {
      var _a;
      const selected = (_a = input.files) == null ? void 0 : _a[0];
      if (selected) {
        await this.uploadImage(selected);
      }
    });
    const grid = panel.createDiv({ cls: "note-stickers-library-grid" });
    const stickers = getMakeStickers(this.app).filter((sticker) => sticker.type === "note-stickers");
    if (!stickers.length) {
      grid.createDiv({
        cls: "note-stickers-picker-empty",
        text: "\u0421\u0432\u043E\u0438 \u0441\u0442\u0438\u043A\u0435\u0440\u044B \u043F\u043E\u043A\u0430 \u043D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u044B."
      });
      return;
    }
    for (const sticker of stickers) {
      this.renderLibraryChoice(grid, sticker);
    }
  }
  showVaultImagesPanel(panel) {
    const search = panel.createEl("input", {
      cls: "note-stickers-image-search",
      attr: { type: "search", placeholder: "\u041D\u0430\u0439\u0442\u0438 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0432 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435\u2026" }
    });
    const grid = panel.createDiv({ cls: "note-stickers-image-grid" });
    const images = this.app.vault.getFiles().filter((file) => IMAGE_EXTENSIONS.has(file.extension.toLowerCase()));
    const renderImages = () => {
      const query = search.value.trim().toLowerCase();
      const matches = images.filter((file) => file.path.toLowerCase().includes(query)).slice(0, 100);
      grid.empty();
      if (!matches.length) {
        grid.createDiv({ cls: "note-stickers-picker-empty", text: "\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B." });
        return;
      }
      for (const imageFile of matches) {
        const choice = grid.createEl("button", { cls: "note-stickers-image-choice" });
        const image = choice.createEl("img", {
          attr: { src: this.app.vault.getResourcePath(imageFile), alt: "", loading: "lazy" }
        });
        image.draggable = false;
        choice.createEl("span", { text: imageFile.name });
        choice.title = imageFile.path;
        choice.addEventListener("click", async () => {
          await this.importVaultImage(imageFile);
        });
      }
    };
    search.addEventListener("input", renderImages);
    renderImages();
  }
  async saveSticker(value) {
    try {
      const propertyName = this.plugin.getPropertyName();
      await this.app.fileManager.processFrontMatter(this.file, (frontmatter) => {
        frontmatter[propertyName] = value;
      });
      this.plugin.refreshAll();
      this.close();
    } catch (error) {
      console.error("Note Stickers: failed to save sticker", error);
      new import_obsidian3.Notice("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A.");
    }
  }
  async uploadImage(file) {
    try {
      const value = await registerMakeImage(this.app, file.name, await file.arrayBuffer());
      await this.saveSticker(value);
    } catch (error) {
      console.error("Note Stickers: failed to upload image", error);
      new import_obsidian3.Notice("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0432 MAKE.md.");
    }
  }
  async importVaultImage(file) {
    try {
      const value = await registerMakeImage(this.app, file.name, await this.app.vault.readBinary(file));
      await this.saveSticker(value);
    } catch (error) {
      console.error("Note Stickers: failed to import image", error);
      new import_obsidian3.Notice("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0438\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0432 MAKE.md.");
    }
  }
};

// src/settings.ts
var import_obsidian4 = require("obsidian");
var DEFAULT_SETTINGS = {
  propertyName: "sticker",
  showLinks: true,
  showFileExplorer: true,
  showTabs: true,
  pickerScale: 0.8
};
var NoteStickersSettingTab = class extends import_obsidian4.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    new import_obsidian4.Setting(containerEl).setName("\u0418\u043D\u0442\u0435\u0433\u0440\u0430\u0446\u0438\u044F \u0441 MAKE.md").setDesc(
      `\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u044E\u0442\u0441\u044F \u0431\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0430 \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432 MAKE.md \u0438 \u0435\u0433\u043E \u0441\u0432\u043E\u0439\u0441\u0442\u0432\u043E \xAB${this.plugin.getPropertyName()}\xBB. \u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0435 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F \u0432 \u043D\u0430\u0431\u043E\u0440 Note Stickers \u0432 MAKE.md.`
    );
    new import_obsidian4.Setting(containerEl).setName("\u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u043F\u0430\u043B\u0438\u0442\u0440\u044B").setDesc("\u0420\u0430\u0437\u043C\u0435\u0440 \u0437\u043D\u0430\u0447\u043A\u043E\u0432 \u0438 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u0432 \u0441\u043F\u0438\u0441\u043A\u0435 \u0441\u0442\u0438\u043A\u0435\u0440\u043E\u0432 MAKE.md \u0438 \u0432 \u043D\u0430\u0431\u043E\u0440\u0435 \xAB\u041C\u043E\u0438 \u0441\u0442\u0438\u043A\u0435\u0440\u044B\xBB.").addSlider(
      (slider) => slider.setLimits(0.5, 1.5, 0.1).setValue(this.plugin.settings.pickerScale).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.pickerScale = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian4.Setting(containerEl).setName("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0443 \u0432\u043D\u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0445 \u0441\u0441\u044B\u043B\u043E\u043A").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.showLinks).onChange(async (value) => {
        this.plugin.settings.showLinks = value;
        await this.plugin.saveSettings();
        this.plugin.refreshAll();
      })
    );
    new import_obsidian4.Setting(containerEl).setName("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0432 \u043F\u0440\u043E\u0432\u043E\u0434\u043D\u0438\u043A\u0435").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.showFileExplorer).onChange(async (value) => {
        this.plugin.settings.showFileExplorer = value;
        await this.plugin.saveSettings();
        this.plugin.refreshAll();
      })
    );
    new import_obsidian4.Setting(containerEl).setName("\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043D\u0430 \u0432\u043A\u043B\u0430\u0434\u043A\u0430\u0445").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.showTabs).onChange(async (value) => {
        this.plugin.settings.showTabs = value;
        await this.plugin.saveSettings();
        this.plugin.refreshAll();
      })
    );
  }
};

// src/livePreview.ts
var import_obsidian5 = require("obsidian");
var import_language = require("@codemirror/language");
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
var stickersRefreshEffect = import_state.StateEffect.define();
var StickerWidget = class extends import_view.WidgetType {
  constructor(plugin, file, value) {
    super();
    this.plugin = plugin;
    this.file = file;
    this.value = value;
  }
  eq(other) {
    return this.file.path === other.file.path && this.value === other.value;
  }
  toDOM() {
    const element = document.createElement("span");
    element.className = "note-stickers-link-icon";
    element.setAttribute("role", "button");
    element.setAttribute("aria-label", `\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A: ${this.file.basename}`);
    element.title = `\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A: ${this.file.basename}`;
    element.tabIndex = 0;
    renderSticker(this.plugin.app, element, this.value);
    const openPicker = (event) => {
      event.preventDefault();
      event.stopPropagation();
      new StickerPickerModal(this.plugin, this.file).open();
    };
    element.addEventListener("mousedown", (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    element.addEventListener("click", openPicker);
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        openPicker(event);
      }
    });
    return element;
  }
  ignoreEvent() {
    return false;
  }
};
function buildStickerExtension(plugin) {
  return import_view.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = this.buildDecorations(view);
      }
      update(update) {
        const refreshed = update.transactions.some(
          (transaction) => transaction.effects.some((effect) => effect.is(stickersRefreshEffect))
        );
        if (update.docChanged || update.viewportChanged || refreshed) {
          this.decorations = this.buildDecorations(update.view);
        }
      }
      buildDecorations(view) {
        var _a, _b;
        const builder = new import_state.RangeSetBuilder();
        if (!plugin.settings.showLinks) {
          return builder.finish();
        }
        const app = plugin.app;
        const editorInfo = view.state.field(import_obsidian5.editorInfoField);
        const sourcePath = (_b = (_a = editorInfo.file) == null ? void 0 : _a.path) != null ? _b : "";
        let markdownAliasFrom = null;
        let pendingInternal = null;
        const addSticker = (file, where) => {
          const value = getFileSticker(app, file, plugin.getPropertyName()) || "lucide//file-text";
          builder.add(
            where,
            where,
            import_view.Decoration.widget({ widget: new StickerWidget(plugin, file, value), side: -1 })
          );
        };
        const flushInternal = (where) => {
          if (pendingInternal) {
            addSticker(pendingInternal.file, where != null ? where : pendingInternal.where);
            pendingInternal = null;
          }
        };
        for (const range of view.visibleRanges) {
          (0, import_language.syntaxTree)(view.state).iterate({
            from: range.from,
            to: range.to,
            enter: (node) => {
              const tokenProps = node.type.prop(import_language.tokenClassNodeProp);
              if (!tokenProps) {
                return;
              }
              const props = new Set(tokenProps.split(" "));
              const isInternalLink = props.has("hmd-internal-link");
              const isAlias = props.has("link-alias");
              const isPipe = props.has("link-alias-pipe");
              const isMarkdownLink = props.has("link");
              const isMarkdownUrl = props.has("url");
              if (isInternalLink && isPipe) {
                return;
              }
              if (isInternalLink && isAlias) {
                flushInternal(node.from);
                return;
              }
              if (isInternalLink) {
                flushInternal();
                const linkText2 = view.state.doc.sliceString(node.from, node.to).split("#")[0];
                const file2 = app.metadataCache.getFirstLinkpathDest(linkText2, sourcePath);
                if (file2) {
                  pendingInternal = { file: file2, where: node.from };
                }
                return;
              }
              flushInternal();
              if (props.has("formatting-link") || props.has("formatting-link-string")) {
                return;
              }
              if (isMarkdownLink) {
                markdownAliasFrom = node.from;
                return;
              }
              if (!isMarkdownUrl) {
                return;
              }
              let linkText = view.state.doc.sliceString(node.from, node.to).split("#")[0];
              let file = app.metadataCache.getFirstLinkpathDest(linkText, sourcePath);
              if (!file) {
                try {
                  linkText = decodeURIComponent(linkText);
                  const linkedFile = app.vault.getAbstractFileByPath(linkText);
                  if (linkedFile instanceof import_obsidian5.TFile) {
                    file = linkedFile;
                  }
                } catch (e) {
                  return;
                }
              }
              if (file) {
                addSticker(file, markdownAliasFrom != null ? markdownAliasFrom : node.from);
              }
            }
          });
          flushInternal();
        }
        return builder.finish();
      }
    },
    { decorations: (plugin2) => plugin2.decorations }
  );
}

// src/main.ts
var NoteStickersPlugin = class extends import_obsidian6.Plugin {
  constructor() {
    super(...arguments);
    this.domObserver = null;
    this.treeFrame = 0;
    this.treeRetry = 0;
    this.retryDelay = 250;
    this.linkSources = /* @__PURE__ */ new WeakMap();
    this.knownStickers = /* @__PURE__ */ new WeakMap();
  }
  async onload() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    const refresh = (0, import_obsidian6.debounce)(() => this.refreshAll(), 100, true);
    this.scheduleRefresh = refresh;
    this.register(() => refresh.cancel());
    this.addSettingTab(new NoteStickersSettingTab(this.app, this));
    this.registerEditorExtension(buildStickerExtension(this));
    this.registerMarkdownPostProcessor((element, context) => {
      this.linkSources.set(element, context.sourcePath);
      this.decorateLinks(element, context.sourcePath);
    });
    this.addCommand({
      id: "change-note-sticker",
      name: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A \u0442\u0435\u043A\u0443\u0449\u0435\u0439 \u0437\u0430\u043C\u0435\u0442\u043A\u0438",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file) {
          return false;
        }
        if (!checking) {
          new StickerPickerModal(this, file).open();
        }
        return true;
      }
    });
    this.addCommand({
      id: "remove-note-sticker",
      name: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A \u0442\u0435\u043A\u0443\u0449\u0435\u0439 \u0437\u0430\u043C\u0435\u0442\u043A\u0438",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file || !getFileSticker(this.app, file, this.getPropertyName())) {
          return false;
        }
        if (!checking) {
          void this.app.fileManager.processFrontMatter(file, (frontmatter) => {
            delete frontmatter[this.getPropertyName()];
          });
        }
        return true;
      }
    });
    this.registerEvent(this.app.metadataCache.on("changed", (file) => {
      const value = getFileSticker(this.app, file, this.getPropertyName());
      if (this.knownStickers.get(file) !== value) {
        this.knownStickers.set(file, value);
        this.scheduleRefresh();
      }
    }));
    let linksNeedRefresh = true;
    const markLinksChanged = () => {
      linksNeedRefresh = true;
      this.scheduleRefresh();
    };
    this.registerEvent(this.app.vault.on("create", markLinksChanged));
    this.registerEvent(this.app.vault.on("rename", markLinksChanged));
    this.registerEvent(this.app.vault.on("delete", markLinksChanged));
    this.registerEvent(this.app.metadataCache.on("resolved", () => {
      if (linksNeedRefresh) {
        linksNeedRefresh = false;
        this.scheduleRefresh();
      }
    }));
    this.registerEvent(this.app.workspace.on("layout-change", this.scheduleRefresh));
    this.registerEvent(this.app.workspace.on("active-leaf-change", this.scheduleRefresh));
    this.registerEvent(this.app.workspace.on("file-open", this.scheduleRefresh));
    this.app.workspace.onLayoutReady(() => {
      this.observeDom();
      this.refreshAll();
    });
  }
  onunload() {
    var _a;
    (_a = this.domObserver) == null ? void 0 : _a.disconnect();
    window.cancelAnimationFrame(this.treeFrame);
    window.clearTimeout(this.treeRetry);
    this.scheduleRefresh = () => {
    };
    this.app.workspace.containerEl.querySelectorAll(
      ".note-stickers-title-button, .note-stickers-fallback-title, .note-stickers-link-icon, .note-stickers-file-icon, .note-stickers-tab-icon"
    ).forEach((element) => element.remove());
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  getPropertyName() {
    return getMakePropertyName(this.app, this.settings.propertyName);
  }
  refreshAll() {
    this.refreshTitles();
    this.refreshReadingLinks();
    this.refreshFileExplorer();
    this.refreshTabs();
    this.refreshEditors();
  }
  observeDom() {
    this.domObserver = new MutationObserver((records) => {
      if (!this.treeFrame && records.some(
        (record) => record.target instanceof Element && record.target.closest(".mk-path-tree") || Array.from(record.addedNodes).some((node) => node instanceof Element && (node.matches(".mk-path-tree") || node.querySelector(".mk-path-tree")))
      )) {
        this.treeFrame = window.requestAnimationFrame(() => {
          this.treeFrame = 0;
          this.refreshMakeTree();
        });
      }
      const relevant = records.some((record) => {
        const target = record.target instanceof Element ? record.target : null;
        if (target == null ? void 0 : target.closest(".mk-path-tree")) {
          return false;
        }
        if (target == null ? void 0 : target.closest(".inline-title, .nav-file-title, .nav-folder-title, .workspace-tab-header")) {
          return true;
        }
        return Array.from(record.addedNodes).some((node) => {
          if (!(node instanceof Element) || node.closest(".mk-path-tree")) {
            return false;
          }
          return Boolean(
            node.matches(".inline-title, .nav-file-title, .nav-folder-title, .workspace-tab-header") || node.querySelector(".inline-title, .nav-file-title, .nav-folder-title, .workspace-tab-header")
          );
        });
      });
      if (relevant) {
        this.scheduleRefresh();
      }
    });
    this.domObserver.observe(this.app.workspace.containerEl, { childList: true, subtree: true });
  }
  refreshTitles() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (!(leaf.view instanceof import_obsidian6.MarkdownView)) {
        return;
      }
      const view = leaf.view;
      const file = view.file;
      const inlineTitles = Array.from(view.contentEl.querySelectorAll(".inline-title"));
      const fallback = view.contentEl.querySelector(".note-stickers-fallback-title");
      if (!file) {
        view.contentEl.querySelectorAll(".note-stickers-title-button, .note-stickers-fallback-title").forEach((element) => element.remove());
        return;
      }
      if (inlineTitles.length) {
        fallback == null ? void 0 : fallback.remove();
        for (const inlineTitle of inlineTitles) {
          if (!inlineTitle.parentElement) {
            continue;
          }
          let button2 = inlineTitle.parentElement.querySelector(
            ":scope > .note-stickers-title-button"
          );
          if (!button2) {
            button2 = document.createElement("button");
            button2.type = "button";
            button2.className = "note-stickers-title-button";
            inlineTitle.parentElement.insertBefore(button2, inlineTitle);
          }
          this.updateTitleButton(button2, view);
        }
        return;
      }
      const host = view.contentEl.querySelector(".markdown-source-view, .markdown-reading-view");
      if (!host) {
        return;
      }
      let row = host.querySelector(":scope > .note-stickers-fallback-title");
      if (!row) {
        row = document.createElement("div");
        row.className = "note-stickers-fallback-title";
        const button2 = document.createElement("button");
        button2.type = "button";
        button2.className = "note-stickers-title-button";
        row.appendChild(button2);
        row.appendChild(document.createElement("span"));
        host.prepend(row);
      }
      const button = row.querySelector("button");
      if (button) {
        this.updateTitleButton(button, view);
      }
      const title = row.querySelector(":scope > span");
      if (title) {
        title.textContent = file.basename;
      }
    });
  }
  updateTitleButton(button, view) {
    const file = view.file;
    if (!file) {
      return;
    }
    const value = getFileSticker(this.app, file, this.getPropertyName());
    renderSticker(this.app, button, value, true);
    const label = value ? "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A" : "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const currentFile = view.file;
      if (currentFile) {
        new StickerPickerModal(this, currentFile).open();
      }
    };
  }
  decorateLinks(root, sourcePath) {
    root.querySelectorAll("a.internal-link").forEach((link) => {
      const href = link.getAttribute("data-href") || link.getAttribute("href") || "";
      let linkSource = sourcePath;
      for (let parent = link.parentElement; parent; parent = parent.parentElement) {
        const source = this.linkSources.get(parent);
        if (source !== void 0) {
          linkSource = source;
          break;
        }
        if (parent === root) break;
      }
      const file = href ? resolveInternalLink(this.app, href, linkSource) : null;
      let icon = link.querySelector(":scope > .note-stickers-link-icon");
      if (!this.settings.showLinks || !file) {
        icon == null ? void 0 : icon.remove();
        return;
      }
      if (!icon) {
        icon = document.createElement("span");
        icon.className = "note-stickers-link-icon";
        link.prepend(icon);
      }
      const value = getFileSticker(this.app, file, this.getPropertyName()) || "lucide//file-text";
      renderSticker(this.app, icon, value);
      icon.setAttribute("role", "button");
      icon.setAttribute("aria-label", `\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A: ${file.basename}`);
      icon.title = `\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u043D\u0430\u0447\u043E\u043A: ${file.basename}`;
      icon.tabIndex = 0;
      icon.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        new StickerPickerModal(this, file).open();
      };
      icon.onkeydown = (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          new StickerPickerModal(this, file).open();
        }
      };
    });
  }
  refreshReadingLinks() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof import_obsidian6.MarkdownView && leaf.view.file) {
        this.decorateLinks(leaf.view.contentEl, leaf.view.file.path);
      }
    });
  }
  refreshFileExplorer() {
    const workspace = this.app.workspace.containerEl;
    workspace.querySelectorAll(".mk-tree-item > .note-stickers-file-icon").forEach((icon) => icon.remove());
    workspace.querySelectorAll(
      ".nav-file-title[data-path]:not(.mk-tree-item), .nav-folder-title[data-path]:not(.mk-tree-item)"
    ).forEach((title) => {
      var _a;
      const path = (_a = title.dataset.path) != null ? _a : "";
      const file = this.app.vault.getAbstractFileByPath(path);
      const value = (file instanceof import_obsidian6.TFile ? getFileSticker(this.app, file, this.getPropertyName()) : "") || getMakePathSticker(this.app, path);
      let icon = title.querySelector(":scope > .note-stickers-file-icon");
      if (!this.settings.showFileExplorer || !value) {
        icon == null ? void 0 : icon.remove();
        return;
      }
      if (!icon) {
        icon = document.createElement("span");
        icon.className = "note-stickers-file-icon";
        icon.setAttribute("aria-hidden", "true");
        const content = title.querySelector(".nav-file-title-content, .nav-folder-title-content");
        title.insertBefore(icon, content);
      }
      renderSticker(this.app, icon, value);
    });
    this.refreshMakeTree();
  }
  refreshMakeTree() {
    let waitingForAssets = false;
    this.app.workspace.containerEl.querySelectorAll(".mk-path-tree .mk-tree-item[data-path]").forEach((title) => {
      var _a, _b;
      const path = (_a = title.dataset.path) != null ? _a : "";
      const file = this.app.vault.getAbstractFileByPath(path);
      const value = getMakePathSticker(this.app, path) || (file instanceof import_obsidian6.TFile ? getFileSticker(this.app, file, this.getPropertyName()) : "");
      if (!value.startsWith("note-stickers//")) {
        return;
      }
      const icon = (_b = title.querySelector(":scope > .mk-path-icon > button")) != null ? _b : title.querySelector(":scope > .mk-path-icon");
      if (!icon) return;
      const image = icon.firstElementChild;
      if (icon.childNodes.length === 1 && (image == null ? void 0 : image.tagName) === "IMG" && image.getAttribute("data-note-stickers-image") === value) return;
      const source = getMakeImageSource(this.app, value);
      if (!source) {
        waitingForAssets = true;
        return;
      }
      const replacement = icon.ownerDocument.createElement("img");
      replacement.dataset.noteStickersImage = value;
      replacement.src = source;
      replacement.alt = "";
      replacement.draggable = false;
      icon.replaceChildren(replacement);
    });
    if (waitingForAssets && !this.treeRetry && this.retryDelay <= 16e3) {
      this.treeRetry = window.setTimeout(() => {
        this.treeRetry = 0;
        this.refreshMakeTree();
      }, this.retryDelay);
      this.retryDelay *= 2;
    } else if (!waitingForAssets) {
      window.clearTimeout(this.treeRetry);
      this.treeRetry = 0;
      this.retryDelay = 250;
    }
  }
  refreshTabs() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      const title = this.getTabTitle(leaf);
      if (!title) {
        return;
      }
      const file = leaf.view instanceof import_obsidian6.MarkdownView ? leaf.view.file : null;
      const value = file ? getFileSticker(this.app, file, this.getPropertyName()) : "";
      const header = title.parentElement;
      if (!header) return;
      const nativeIcon = header.querySelector(":scope > .workspace-tab-header-inner-icon");
      let icon = header.querySelector(".note-stickers-tab-icon");
      if (!this.settings.showTabs || !value) {
        icon == null ? void 0 : icon.remove();
        return;
      }
      if (!icon) {
        icon = document.createElement("span");
        icon.className = "note-stickers-tab-icon";
        icon.setAttribute("aria-hidden", "true");
      }
      if (nativeIcon) {
        if (icon.nextElementSibling !== nativeIcon) nativeIcon.before(icon);
      } else if (icon.parentElement !== title) {
        title.prepend(icon);
      }
      renderSticker(this.app, icon, value);
    });
  }
  getTabTitle(leaf) {
    var _a;
    return (_a = leaf.tabHeaderInnerTitleEl) != null ? _a : null;
  }
  refreshEditors() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (!(leaf.view instanceof import_obsidian6.MarkdownView)) {
        return;
      }
      const editorView = leaf.view.editor.cm;
      editorView == null ? void 0 : editorView.dispatch({ effects: stickersRefreshEffect.of(null) });
    });
  }
};
