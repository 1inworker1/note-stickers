import { TFile, editorInfoField } from "obsidian";
import { syntaxTree, tokenClassNodeProp } from "@codemirror/language";
import { RangeSetBuilder, StateEffect } from "@codemirror/state";
import { Decoration, DecorationSet, EditorView, ViewPlugin, ViewUpdate, WidgetType } from "@codemirror/view";
import type NoteStickersPlugin from "./main";
import { getFileSticker, renderSticker } from "./sticker";
import { StickerPickerModal } from "./picker";

export const stickersRefreshEffect = StateEffect.define<null>();

class StickerWidget extends WidgetType {
  constructor(
    private plugin: NoteStickersPlugin,
    private file: TFile,
    private value: string,
  ) {
    super();
  }

  eq(other: StickerWidget): boolean {
    return this.file.path === other.file.path && this.value === other.value;
  }

  toDOM(): HTMLElement {
    const element = document.createElement("span");
    element.className = "note-stickers-link-icon";
    element.setAttribute("role", "button");
    element.setAttribute("aria-label", `Изменить значок: ${this.file.basename}`);
    element.title = `Изменить значок: ${this.file.basename}`;
    element.tabIndex = 0;
    renderSticker(this.plugin.app, element, this.value);
    const openPicker = (event: Event) => {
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

  ignoreEvent(): boolean {
    return false;
  }
}

interface PendingSticker {
  file: TFile;
  where: number;
}

export function buildStickerExtension(plugin: NoteStickersPlugin) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = this.buildDecorations(view);
      }

      update(update: ViewUpdate): void {
        const refreshed = update.transactions.some((transaction) =>
          transaction.effects.some((effect) => effect.is(stickersRefreshEffect)),
        );
        if (update.docChanged || update.viewportChanged || refreshed) {
          this.decorations = this.buildDecorations(update.view);
        }
      }

      buildDecorations(view: EditorView): DecorationSet {
        const builder = new RangeSetBuilder<Decoration>();
        if (!plugin.settings.showLinks) {
          return builder.finish();
        }

        const app = plugin.app;
        const editorInfo = view.state.field(editorInfoField);
        const sourcePath = editorInfo.file?.path ?? "";
        let markdownAliasFrom: number | null = null;
        let pendingInternal: PendingSticker | null = null;

        const addSticker = (file: TFile, where: number) => {
          const value = getFileSticker(app, file, plugin.getPropertyName()) || "lucide//file-text";
          builder.add(
            where,
            where,
            Decoration.widget({ widget: new StickerWidget(plugin, file, value), side: -1 }),
          );
        };
        const flushInternal = (where?: number) => {
          if (pendingInternal) {
            addSticker(pendingInternal.file, where ?? pendingInternal.where);
            pendingInternal = null;
          }
        };

        for (const range of view.visibleRanges) {
          syntaxTree(view.state).iterate({
            from: range.from,
            to: range.to,
            enter: (node) => {
              const tokenProps = node.type.prop(tokenClassNodeProp);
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
                const linkText = view.state.doc.sliceString(node.from, node.to).split("#")[0];
                const file = app.metadataCache.getFirstLinkpathDest(linkText, sourcePath);
                if (file) {
                  pendingInternal = { file, where: node.from };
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
                  if (linkedFile instanceof TFile) {
                    file = linkedFile;
                  }
                } catch {
                  return;
                }
              }
              if (file) {
                addSticker(file, markdownAliasFrom ?? node.from);
              }
            },
          });
          flushInternal();
        }
        return builder.finish();
      }
    },
    { decorations: (plugin) => plugin.decorations },
  );
}
