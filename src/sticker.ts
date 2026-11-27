import { App, TFile, getLinkpath, normalizePath, setIcon } from "obsidian";
import {
  getMakeImageSource,
  getMakeStickerHtml,
  preloadMakeSticker,
} from "./make";

const IMAGE_EXTENSION = /\.(avif|gif|jpe?g|png|svg|webp)(?:[?#].*)?$/i;

export function getFileSticker(app: App, file: TFile, propertyName: string): string {
  const value = app.metadataCache.getFileCache(file)?.frontmatter?.[propertyName];
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  return "";
}

export function resolveInternalLink(app: App, href: string, sourcePath: string): TFile | null {
  return app.metadataCache.getFirstLinkpathDest(getLinkpath(href), sourcePath);
}

function unwrapImagePath(value: string): string {
  let path = value.trim();
  if (path.startsWith("![[") && path.endsWith("]]")) {
    path = path.slice(3, -2);
  } else if (path.startsWith("[[") && path.endsWith("]]")) {
    path = path.slice(2, -2);
  }
  return path.split("|")[0].trim();
}

export function isImageSticker(value: string): boolean {
  return /^(?:https?:\/\/|data:image\/)/i.test(value) || IMAGE_EXTENSION.test(unwrapImagePath(value));
}

function resolveImageSource(app: App, value: string): string {
  const path = unwrapImagePath(value);
  if (/^(?:https?:\/\/|data:image\/)/i.test(path)) {
    return path;
  }
  const file = app.vault.getAbstractFileByPath(normalizePath(path));
  return file instanceof TFile ? app.vault.getResourcePath(file) : "";
}

function renderImage(element: HTMLElement, source: string): void {
  const image = document.createElement("img");
  image.src = source;
  image.alt = "";
  image.draggable = false;
  element.appendChild(image);
}

function getEmoji(value: string): string | null {
  if (value.startsWith("emoji//")) {
    const content = value.slice("emoji//".length);
    try {
      return String.fromCodePoint(...content.split("-").map((code) => parseInt(code, 16)));
    } catch {
      return content;
    }
  }
  return value.includes("//") ? null : value;
}

function renderEmoji(element: HTMLElement, value: string): void {
  const emoji = document.createElement("span");
  emoji.className = "note-stickers-emoji";
  emoji.textContent = value;
  element.appendChild(emoji);
}

function renderFallback(element: HTMLElement, value: string): void {
  const [type, content] = value.split("//", 2);
  if ((type === "lucide" || type === "ui") && content) {
    setIcon(element, content);
    if (element.childElementCount) {
      return;
    }
  }
  renderEmoji(element, value.includes("//") ? "🖼️" : value);
}

export function renderSticker(
  app: App,
  element: HTMLElement,
  value: string,
  showEmptyIcon = false,
): void {
  if (element.dataset.stickerValue === value && element.dataset.emptyIcon === String(showEmptyIcon)) {
    return;
  }

  element.dataset.stickerValue = value;
  element.dataset.emptyIcon = String(showEmptyIcon);
  element.replaceChildren();
  element.classList.toggle("is-empty", !value);

  if (!value) {
    if (showEmptyIcon) {
      setIcon(element, "smile-plus");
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
