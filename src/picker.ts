import { Modal, Notice, Setting, TFile } from "obsidian";
import type NoteStickersPlugin from "./main";
import { MakeSticker, getMakeStickers, makeStickerValue, registerMakeImage } from "./make";
import { renderSticker } from "./sticker";

const IMAGE_EXTENSIONS = new Set(["avif", "gif", "jpeg", "jpg", "png", "svg", "webp"]);
const ROWS_PER_PAGE = 10;

export class StickerPickerModal extends Modal {
  private panel: HTMLElement;
  private libraryTab: HTMLButtonElement;
  private imageTab: HTMLButtonElement;

  constructor(
    private plugin: NoteStickersPlugin,
    private file: TFile,
  ) {
    super(plugin.app);
  }

  onOpen(): void {
    this.modalEl.addClass("note-stickers-modal");
    this.titleEl.setText(`Значок: ${this.file.basename}`);
    this.contentEl.addClass("note-stickers-picker");
    this.contentEl.style.setProperty("--note-stickers-picker-scale", String(this.plugin.settings.pickerScale));

    const tabs = this.contentEl.createDiv({ cls: "note-stickers-picker-tabs" });
    this.libraryTab = tabs.createEl("button", { text: "Стикеры MAKE.md" });
    this.imageTab = tabs.createEl("button", { text: "Свои изображения" });
    this.panel = this.contentEl.createDiv({ cls: "note-stickers-picker-panel" });

    this.libraryTab.addEventListener("click", () => this.showLibraryPanel());
    this.imageTab.addEventListener("click", () => this.showImagePanel());

    new Setting(this.contentEl)
      .addButton((button) =>
        button.setButtonText("Удалить значок").setWarning().onClick(async () => {
          await this.app.fileManager.processFrontMatter(this.file, (frontmatter) => {
            delete frontmatter[this.plugin.getPropertyName()];
          });
          this.plugin.refreshAll();
          this.close();
        }),
      );

    this.showLibraryPanel();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private selectTab(tab: "library" | "image"): void {
    this.libraryTab.classList.toggle("is-active", tab === "library");
    this.imageTab.classList.toggle("is-active", tab === "image");
    this.panel.empty();
  }

  private showLibraryPanel(): void {
    this.selectTab("library");
    const stickers = getMakeStickers(this.app);
    let query = "";
    let type = "";
    let page = 0;

    new Setting(this.panel)
      .setName("Вставьте любой эмодзи")
      .addText((text) => text.setPlaceholder("Например, 🎮"))
      .addButton((button) =>
        button.setButtonText("Сохранить").setCta().onClick(async () => {
          const input = this.panel.querySelector<HTMLInputElement>(".note-stickers-custom-emoji");
          const value = input?.value.trim();
          if (!value) {
            new Notice("Вставьте эмодзи в поле.");
            return;
          }
          await this.saveSticker(value);
        }),
      );

    const customInput = this.panel.querySelector<HTMLInputElement>(".setting-item input");
    customInput?.classList.add("note-stickers-custom-emoji");

    const controls = this.panel.createDiv({ cls: "note-stickers-library-controls" });
    const search = controls.createEl("input", {
      cls: "note-stickers-library-search",
      attr: { type: "search", placeholder: "Найти стикер…" },
    });
    const typeSelect = controls.createEl("select", { cls: "note-stickers-type-select" });
    typeSelect.createEl("option", { text: "Все наборы", attr: { value: "" } });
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
          text: "Стикеры MAKE.md не найдены. Проверьте, что MAKE.md включён.",
        });
      }
      if (pageCount > 1) {
        const previous = pagination.createEl("button", { text: "← Назад" });
        previous.disabled = page === 0;
        previous.addEventListener("click", () => {
          page -= 1;
          render();
        });
        pagination.createSpan({ text: "Страница" });
        const pageInput = pagination.createEl("input", {
          cls: "note-stickers-page-input",
          attr: {
            type: "number",
            min: "1",
            max: String(pageCount),
            value: String(page + 1),
            "aria-label": "Номер страницы",
          },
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
        pagination.createSpan({ text: `из ${pageCount}` });
        const next = pagination.createEl("button", { text: "Вперёд →" });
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

  private renderLibraryChoice(grid: HTMLElement, sticker: MakeSticker): void {
    const value = makeStickerValue(sticker);
    const button = grid.createEl("button", { cls: "note-stickers-library-choice" });
    button.title = `${sticker.name} (${sticker.type})`;
    const icon = button.createSpan({ cls: "note-stickers-library-icon" });
    renderSticker(this.app, icon, value);
    button.addEventListener("click", async () => this.saveSticker(value));
  }

  private showImagePanel(): void {
    this.selectTab("image");
    const tabs = this.panel.createDiv({ cls: "note-stickers-picker-tabs" });
    const customTab = tabs.createEl("button", { text: "Мои стикеры" });
    const vaultTab = tabs.createEl("button", { text: "Файлы хранилища" });
    const panel = this.panel.createDiv();

    const selectImageTab = (tab: "custom" | "vault") => {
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

  private showCustomImagesPanel(panel: HTMLElement): void {
    const input = panel.createEl("input", { attr: { type: "file", accept: "image/*", hidden: "" } });

    new Setting(panel)
      .setName("Загрузить изображение")
      .setDesc("Файл будет сохранён в общем наборе .space/assets/icons/note-stickers.")
      .addButton((button) =>
        button.setButtonText("Выбрать файл").setCta().onClick(() => input.click()),
      );

    input.addEventListener("change", async () => {
      const selected = input.files?.[0];
      if (selected) {
        await this.uploadImage(selected);
      }
    });

    const grid = panel.createDiv({ cls: "note-stickers-library-grid" });
    const stickers = getMakeStickers(this.app).filter((sticker) => sticker.type === "note-stickers");
    if (!stickers.length) {
      grid.createDiv({
        cls: "note-stickers-picker-empty",
        text: "Свои стикеры пока не добавлены.",
      });
      return;
    }
    for (const sticker of stickers) {
      this.renderLibraryChoice(grid, sticker);
    }
  }

  private showVaultImagesPanel(panel: HTMLElement): void {
    const search = panel.createEl("input", {
      cls: "note-stickers-image-search",
      attr: { type: "search", placeholder: "Найти изображение в хранилище…" },
    });
    const grid = panel.createDiv({ cls: "note-stickers-image-grid" });
    const images = this.app.vault
      .getFiles()
      .filter((file) => IMAGE_EXTENSIONS.has(file.extension.toLowerCase()));

    const renderImages = () => {
      const query = search.value.trim().toLowerCase();
      const matches = images.filter((file) => file.path.toLowerCase().includes(query)).slice(0, 100);
      grid.empty();
      if (!matches.length) {
        grid.createDiv({ cls: "note-stickers-picker-empty", text: "Изображения не найдены." });
        return;
      }
      for (const imageFile of matches) {
        const choice = grid.createEl("button", { cls: "note-stickers-image-choice" });
        const image = choice.createEl("img", {
          attr: { src: this.app.vault.getResourcePath(imageFile), alt: "", loading: "lazy" },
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

  private async saveSticker(value: string): Promise<void> {
    try {
      const propertyName = this.plugin.getPropertyName();
      await this.app.fileManager.processFrontMatter(this.file, (frontmatter) => {
        frontmatter[propertyName] = value;
      });
      this.plugin.refreshAll();
      this.close();
    } catch (error) {
      console.error("Note Stickers: failed to save sticker", error);
      new Notice("Не удалось сохранить значок.");
    }
  }

  private async uploadImage(file: File): Promise<void> {
    try {
      const value = await registerMakeImage(this.app, file.name, await file.arrayBuffer());
      await this.saveSticker(value);
    } catch (error) {
      console.error("Note Stickers: failed to upload image", error);
      new Notice("Не удалось добавить изображение в MAKE.md.");
    }
  }

  private async importVaultImage(file: TFile): Promise<void> {
    try {
      const value = await registerMakeImage(this.app, file.name, await this.app.vault.readBinary(file));
      await this.saveSticker(value);
    } catch (error) {
      console.error("Note Stickers: failed to import image", error);
      new Notice("Не удалось импортировать изображение в MAKE.md.");
    }
  }
}
