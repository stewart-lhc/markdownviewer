import type { Locale } from "@/lib/i18n/locales";
import { enMessages } from "@/lib/i18n/messages-en";
import { zhCnMessages } from "@/lib/i18n/messages-zh-cn";
import type { MarkdownEditorAction } from "@/lib/workspace/editor-actions";
import type { WorkspaceTheme } from "@/lib/workspace/themes";

export type LandingLink = {
  href: string;
  label: string;
};

export type LandingCard = {
  description: string;
  title: string;
};

export type Messages = {
  common: {
    brand: string;
    siteName: string;
  };
  meta: {
    homeDescription: string;
    homeTitle: string;
    homeTitleShort: string;
    keywords: string[];
    workspaceDescription: string;
    workspaceTitle: string;
  };
  landing: {
    faq: {
      copy: string;
      eyebrow: string;
      items: Array<{ answer: string; question: string }>;
      title: string;
    };
    features: {
      copy: string;
      eyebrow: string;
      items: LandingCard[];
      title: string;
    };
    footer: {
      ariaLabel: string;
      columns: Array<{ links: LandingLink[]; title: string }>;
      copyright: string;
      description: string;
      tagline: string;
    };
    hero: {
      body: string;
      dropFile: string;
      eyebrow: string;
      loadedFile: (fileName: string) => string;
      openMarkdown: string;
      openSample: string;
      readFileError: string;
      sampleRibbon: string;
      sourceUrlLabel: string;
      sourceUrlPlaceholder: string;
      title: string;
      uploadLabel: string;
    };
    intents: {
      cards: Array<LandingCard & { action: string; href: string }>;
      copy: string;
      eyebrow: string;
      title: string;
    };
    nav: {
      changelog: string;
      github: string;
      pricing: string;
      primary: string;
      privacy: string;
      workspace: string;
    };
    updates: {
      copy: string;
      eyebrow: string;
      link: string;
      title: string;
    };
    sources: {
      ariaLabel: string;
      items: string[];
    };
  };
  schema: {
    faq: Array<{ answer: string; question: string }>;
    featureList: string[];
    softwareDescription: string;
    softwareKeywords: string;
  };
  share: {
    editCopy: string;
    metadataDescription: string;
    metadataTitle: string;
    metadataTitleWithDocument: (title: string) => string;
    openInWorkspace: string;
    readerCtaLabel: string;
    useTemplate: string;
  };
  workspace: {
    document: {
      defaultExportTitle: string;
      localDraft: string;
      untitled: string;
    };
    editor: {
      actions: Record<MarkdownEditorAction, string>;
      formatting: string;
      markdownLabel: string;
      modeLabel: string;
      moreTools: string;
      placeholder: string;
      raw: string;
      rich: string;
    };
    folder: {
      browserUnsupported: string;
      closeSearch: string;
      conflict: string;
      discardBeforeSwitch: string;
      fileMissing: (path: string) => string;
      newFile: string;
      newFileIn: (directory: string) => string;
      noSearchResults: string;
      notFolderFile: string;
      openFolder: string;
      opened: (name: string) => string;
      partial: (skippedCount: number) => string;
      railLabel: string;
      reconnect: string;
      reconnectNeeded: string;
      saved: string;
      saveBeforeSwitch: string;
      saveFailed: string;
      saveToDisk: string;
      saving: string;
      search: string;
      searchInput: string;
      searchPlaceholder: string;
    };
    header: {
      home: string;
    };
    recent: {
      kind: {
        convertedDocument: string;
        shareCopy: string;
        shareCreated: string;
        shareTemplate: string;
      };
      remove: string;
      title: string;
    };
    shortcuts: {
      actions: Record<string, string>;
      button: string;
      categories: Record<string, string>;
      close: string;
      currentPlatform: (platform: string) => string;
      description: string;
      kicker: string;
      mac: string;
      title: string;
      windows: string;
    };
    preview: {
      close: string;
      closeContents: string;
      closeImmersiveReader: string;
      contents: string;
      decreaseFont: string;
      decreaseLineHeight: string;
      decreaseMargin: string;
      font: string;
      fontOptions: Record<string, string>;
      fontSize: string;
      immersiveReader: string;
      immersiveSettings: string;
      increaseFont: string;
      increaseLineHeight: string;
      increaseMargin: string;
      lineHeight: string;
      margin: string;
      resizeLabel: string;
      resizeTitle: string;
      templateButton: (theme: string) => string;
      templatePalette: string;
      themes: Record<WorkspaceTheme, { description: string; label: string }>;
      typography: string;
    };
    status: {
      closedTab: string;
      convertedFile: (fileName: string) => string;
      convertingFile: (fileName: string) => string;
      creatingShare: string;
      exportedHtml: string;
      linkCopied: string;
      loadFailed: string;
      loadedFile: (fileName: string) => string;
      loadedSource: (label: string) => string;
      newTab: string;
      openedPrint: string;
      emptyClipboard: string;
      pastePermission: string;
      pasted: string;
      readFileFailed: string;
      shareFailed: string;
      sharedCopyReady: string;
      sharedMissing: string;
      sharedOpenReady: string;
      sharedTemplateReady: string;
      switchedTo: (title: string) => string;
      urlRequired: string;
    };
    tabs: {
      close: (title: string) => string;
      collapse: string;
      expand: string;
      importDialogTitle: string;
      importUrlPlaceholder: string;
      newTab: string;
      railLabel: string;
      resizeLabel: string;
      resizeTitle: string;
      title: string;
    };
    toolbar: {
      blank: string;
      convertFile: string;
      convertUploadLabel: string;
      exportHtml: string;
      exportPdf: string;
      file: string;
      importAction: string;
      importOptions: string;
      label: string;
      modes: Record<"preview" | "split" | "editor", string>;
      more: string;
      open: string;
      openFolder: string;
      paste: string;
      saveToDisk: string;
      shareLink: string;
      sourceUrlLabel: string;
      uploadLabel: string;
      url: string;
    };
  };
};

export const messages: Record<Locale, Messages> = {
  en: enMessages,
  "zh-CN": zhCnMessages
};

export function getMessages(locale: Locale) {
  return messages[locale];
}

export type LandingMessages = Messages["landing"];
export type WorkspaceMessages = Messages["workspace"];
