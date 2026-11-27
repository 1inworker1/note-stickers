import { MarkdownView, Plugin, TFile, WorkspaceLeaf, debounce } from "obsidian";
import { StickerPickerModal } from "./picker";
import { DEFAULT_SETTINGS, NoteStickersSettings, NoteStickersSettingTab } from "./settings";
import { getFileSticker, renderSticker, resolveInternalLink } from "./sticker";
import { buildStickerExtension, stickersRefreshEffect } from "./livePreview";
import { getMakeImageSource, getMakePathSticker, getMakePropertyName } from "./make";

export default class NoteStickersPlugin extends Plugin {
  settings: NoteStickersSettings;
  private domObserver: MutationObserver | null = null;
  private scheduleRefresh: () => void;

  private treeFrame = 0;
  private treeRetry = 0;
  private retryDelay = 250;

  private readonly linkSources = new WeakMap<HTMLElement, string>();
  private readonly knownStickers = new WeakMap<TFile, string>();

  async onload(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    const refresh = debounce(() => this.refreshAll(), 100, true);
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
      name: "Изменить значок текущей заметки",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file) {
          return false;
        }
        if (!checking) {
          new StickerPickerModal(this, file).open();
        }
        return true;
      },
    });

    this.addCommand({
      id: "remove-note-sticker",
      name: "Удалить значок текущей заметки",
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
      },
    });

    this.registerEvent(this.app.metadataCache.on("changed", (file) => {
      const value = getFileSticker(this.app, file, this.getPropertyName());
      if (this.knownStickers.get(file) !== value) {
        this.knownStickers.set(file, value);
        this.scheduleRefresh();
      }
    }));
    // Resolve newly created and renamed link targets after Obsidian updates its index.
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

  onunload(): void {
    this.domObserver?.disconnect();
    window.cancelAnimationFrame(this.treeFrame);
    window.clearTimeout(this.treeRetry);
    this.scheduleRefresh = () => {};
    this.app.workspace.containerEl
      .querySelectorAll(
        ".note-stickers-title-button, .note-stickers-fallback-title, .note-stickers-link-icon, .note-stickers-file-icon, .note-stickers-tab-icon",
      )
      .forEach((element) => element.remove());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  getPropertyName(): string {
    return getMakePropertyName(this.app, this.settings.propertyName);
  }

  refreshAll(): void {
    this.refreshTitles();
    this.refreshReadingLinks();
    this.refreshFileExplorer();
    this.refreshTabs();
    this.refreshEditors();
  }

  private observeDom(): void {
    this.domObserver = new MutationObserver((records) => {
      if (!this.treeFrame && records.some(record =>
        (record.target instanceof Element && record.target.closest(".mk-path-tree")) ||
        Array.from(record.addedNodes).some(node => node instanceof Element &&
          (node.matches(".mk-path-tree") || node.querySelector(".mk-path-tree")))
      )) {
        this.treeFrame = window.requestAnimationFrame(() => {
          this.treeFrame = 0;
          this.refreshMakeTree();
        });
      }
      const relevant = records.some((record) => {
        const target = record.target instanceof Element ? record.target : null;
        if (target?.closest(".mk-path-tree")) {
          return false;
        }
        if (target?.closest(".inline-title, .nav-file-title, .nav-folder-title, .workspace-tab-header")) {
          return true;
        }
        return Array.from(record.addedNodes).some((node) => {
          if (!(node instanceof Element) || node.closest(".mk-path-tree")) {
            return false;
          }
          return Boolean(
            node.matches(".inline-title, .nav-file-title, .nav-folder-title, .workspace-tab-header") ||
              node.querySelector(".inline-title, .nav-file-title, .nav-folder-title, .workspace-tab-header"),
          );
        });
      });
      if (relevant) {
        this.scheduleRefresh();
      }
    });
    this.domObserver.observe(this.app.workspace.containerEl, { childList: true, subtree: true });
  }

  private refreshTitles(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (!(leaf.view instanceof MarkdownView)) {
        return;
      }
      const view = leaf.view;
      const file = view.file;
      const inlineTitles = Array.from(view.contentEl.querySelectorAll<HTMLElement>(".inline-title"));
      const fallback = view.contentEl.querySelector<HTMLElement>(".note-stickers-fallback-title");

      if (!file) {
        view.contentEl.querySelectorAll(".note-stickers-title-button, .note-stickers-fallback-title").forEach((element) => element.remove());
        return;
      }

      if (inlineTitles.length) {
        fallback?.remove();
        for (const inlineTitle of inlineTitles) {
          if (!inlineTitle.parentElement) {
            continue;
          }
          let button = inlineTitle.parentElement.querySelector<HTMLButtonElement>(
            ":scope > .note-stickers-title-button",
          );
          if (!button) {
            button = document.createElement("button");
            button.type = "button";
            button.className = "note-stickers-title-button";
            inlineTitle.parentElement.insertBefore(button, inlineTitle);
          }
          this.updateTitleButton(button, view);
        }
        return;
      }

      const host = view.contentEl.querySelector<HTMLElement>(".markdown-source-view, .markdown-reading-view");
      if (!host) {
        return;
      }
      let row = host.querySelector<HTMLElement>(":scope > .note-stickers-fallback-title");
      if (!row) {
        row = document.createElement("div");
        row.className = "note-stickers-fallback-title";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "note-stickers-title-button";
        row.appendChild(button);
        row.appendChild(document.createElement("span"));
        host.prepend(row);
      }
      const button = row.querySelector<HTMLButtonElement>("button");
      if (button) {
        this.updateTitleButton(button, view);
      }
      const title = row.querySelector<HTMLElement>(":scope > span");
      if (title) {
        title.textContent = file.basename;
      }
    });
  }

  private updateTitleButton(button: HTMLButtonElement, view: MarkdownView): void {
    const file = view.file;
    if (!file) {
      return;
    }
    const value = getFileSticker(this.app, file, this.getPropertyName());
    renderSticker(this.app, button, value, true);
    const label = value ? "Изменить значок" : "Добавить значок";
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

  private decorateLinks(root: HTMLElement, sourcePath: string): void {
    root.querySelectorAll<HTMLAnchorElement>("a.internal-link").forEach((link) => {
      const href = link.getAttribute("data-href") || link.getAttribute("href") || "";
      let linkSource = sourcePath;
      for (let parent = link.parentElement; parent; parent = parent.parentElement) {
        const source = this.linkSources.get(parent);
        if (source !== undefined) {
          linkSource = source;
          break;
        }
        if (parent === root) break;
      }
      const file = href ? resolveInternalLink(this.app, href, linkSource) : null;
      let icon = link.querySelector<HTMLElement>(":scope > .note-stickers-link-icon");

      if (!this.settings.showLinks || !file) {
        icon?.remove();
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
      icon.setAttribute("aria-label", `Изменить значок: ${file.basename}`);
      icon.title = `Изменить значок: ${file.basename}`;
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

  private refreshReadingLinks(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof MarkdownView && leaf.view.file) {
        this.decorateLinks(leaf.view.contentEl, leaf.view.file.path);
      }
    });
  }

  private refreshFileExplorer(): void {
    const workspace = this.app.workspace.containerEl;
    workspace
      .querySelectorAll(".mk-tree-item > .note-stickers-file-icon")
      .forEach((icon) => icon.remove());

    workspace
      .querySelectorAll<HTMLElement>(
        ".nav-file-title[data-path]:not(.mk-tree-item), .nav-folder-title[data-path]:not(.mk-tree-item)",
      )
      .forEach((title) => {
        const path = title.dataset.path ?? "";
        const file = this.app.vault.getAbstractFileByPath(path);
        const value =
          (file instanceof TFile ? getFileSticker(this.app, file, this.getPropertyName()) : "") ||
          getMakePathSticker(this.app, path);
        let icon = title.querySelector<HTMLElement>(":scope > .note-stickers-file-icon");
        if (!this.settings.showFileExplorer || !value) {
          icon?.remove();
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

  private refreshMakeTree(): void {
    let waitingForAssets = false;
    this.app.workspace.containerEl
      .querySelectorAll<HTMLElement>(".mk-path-tree .mk-tree-item[data-path]")
      .forEach((title) => {
        const path = title.dataset.path ?? "";
        const file = this.app.vault.getAbstractFileByPath(path);
        const value = getMakePathSticker(this.app, path) ||
          (file instanceof TFile ? getFileSticker(this.app, file, this.getPropertyName()) : "");
        if (!value.startsWith("note-stickers//")) {
          return;
        }
        const icon =
          title.querySelector<HTMLElement>(":scope > .mk-path-icon > button") ??
          title.querySelector<HTMLElement>(":scope > .mk-path-icon");
        if (!icon) return;
        const image = icon.firstElementChild;
        if (icon.childNodes.length === 1 && image?.tagName === "IMG" &&
            image.getAttribute("data-note-stickers-image") === value) return;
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
    if (waitingForAssets && !this.treeRetry && this.retryDelay <= 16000) {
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

  private refreshTabs(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      const title = this.getTabTitle(leaf);
      if (!title) {
        return;
      }
      const file = leaf.view instanceof MarkdownView ? leaf.view.file : null;
      const value = file ? getFileSticker(this.app, file, this.getPropertyName()) : "";
      const header = title.parentElement;
      if (!header) return;
      const nativeIcon = header.querySelector<HTMLElement>(":scope > .workspace-tab-header-inner-icon");
      let icon = header.querySelector<HTMLElement>(".note-stickers-tab-icon");
      if (!this.settings.showTabs || !value) {
        icon?.remove();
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

  private getTabTitle(leaf: WorkspaceLeaf): HTMLElement | null {
    return (leaf as unknown as { tabHeaderInnerTitleEl?: HTMLElement }).tabHeaderInnerTitleEl ?? null;
  }

  private refreshEditors(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (!(leaf.view instanceof MarkdownView)) {
        return;
      }
      const editorView = (leaf.view.editor as unknown as { cm?: { dispatch: (transaction: object) => void } }).cm;
      editorView?.dispatch({ effects: stickersRefreshEffect.of(null) });
    });
  }
}
