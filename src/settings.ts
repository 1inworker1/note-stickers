import { App, PluginSettingTab, Setting } from "obsidian";
import type NoteStickersPlugin from "./main";

export interface NoteStickersSettings {
  propertyName: string;
  showLinks: boolean;
  showFileExplorer: boolean;
  showTabs: boolean;
  pickerScale: number;
}

export const DEFAULT_SETTINGS: NoteStickersSettings = {
  propertyName: "sticker",
  showLinks: true,
  showFileExplorer: true,
  showTabs: true,
  pickerScale: 0.8,
};

export class NoteStickersSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: NoteStickersPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Интеграция с MAKE.md")
      .setDesc(
        `Используются библиотека стикеров MAKE.md и его свойство «${this.plugin.getPropertyName()}». Пользовательские изображения сохраняются в набор Note Stickers в MAKE.md.`,
      );

    new Setting(containerEl)
      .setName("Масштаб палитры")
      .setDesc("Размер значков и карточек в списке стикеров MAKE.md и в наборе «Мои стикеры».")
      .addSlider((slider) =>
        slider
          .setLimits(0.5, 1.5, 0.1)
          .setValue(this.plugin.settings.pickerScale)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.pickerScale = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Показывать у внутренних ссылок")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showLinks).onChange(async (value) => {
          this.plugin.settings.showLinks = value;
          await this.plugin.saveSettings();
          this.plugin.refreshAll();
        }),
      );

    new Setting(containerEl)
      .setName("Показывать в проводнике")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showFileExplorer).onChange(async (value) => {
          this.plugin.settings.showFileExplorer = value;
          await this.plugin.saveSettings();
          this.plugin.refreshAll();
        }),
      );

    new Setting(containerEl)
      .setName("Показывать на вкладках")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showTabs).onChange(async (value) => {
          this.plugin.settings.showTabs = value;
          await this.plugin.saveSettings();
          this.plugin.refreshAll();
        }),
      );
  }
}
