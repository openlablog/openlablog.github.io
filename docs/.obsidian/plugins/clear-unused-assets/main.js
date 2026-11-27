"use strict";
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// src/scope.js
var require_scope = __commonJS({
  "src/scope.js"(exports2, module2) {
    "use strict";
    var { TFolder } = require("obsidian");
    var DEFAULT_EXTENSIONS = "png,jpg,jpeg,gif,bmp,svg,webp,avif";
    var PROTECTED_EXTENSIONS = /* @__PURE__ */ new Set(["md", "canvas", "base"]);
    var VAULT_ROOT = "/";
    var ABSOLUTE_PATH_RE = /^(?:[A-Za-z]:[\\/]|[\\/]|~)/;
    var EXTENSION_RE = /^[a-z0-9_-]+$/;
    function defaultScopeSettings() {
      return {
        includeFolders: "",
        excludeFolders: "",
        extensions: DEFAULT_EXTENSIONS
      };
    }
    function canonicalizeFolderPath(line) {
      const trimmed = String(line).trim();
      if (trimmed === "") return "";
      const slashed = trimmed.replace(/[\\/]+/g, "/").replace(/^(?:\.\/)+/, "").replace(/^\/+|\/+$/g, "");
      return slashed.normalize("NFC");
    }
    function parseFolderList(raw) {
      const lines = [];
      const paths = [];
      const seen = /* @__PURE__ */ new Set();
      for (const line of String(raw || "").split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed === "") continue;
        const canonical = canonicalizeFolderPath(trimmed);
        const path = canonical === "" ? VAULT_ROOT : canonical;
        lines.push({ path, raw: trimmed });
        if (seen.has(path)) continue;
        seen.add(path);
        paths.push(path);
      }
      return { paths, lines };
    }
    function validateFolderList(raw, vault, kind) {
      const prefix = kind === "include" ? "includeFolder" : "excludeFolder";
      const { paths, lines } = parseFolderList(raw);
      const folders = [];
      const seen = /* @__PURE__ */ new Set();
      const errors = [];
      const accept = (path) => {
        if (seen.has(path)) return;
        seen.add(path);
        folders.push(path);
      };
      for (const { path, raw: original } of lines) {
        if (path === VAULT_ROOT) {
          accept(VAULT_ROOT);
          continue;
        }
        if (ABSOLUTE_PATH_RE.test(original)) {
          errors.push({ key: `${prefix}Absolute`, params: { path: original } });
          continue;
        }
        if (path.split("/").includes("..")) {
          errors.push({ key: `${prefix}Absolute`, params: { path: original } });
          continue;
        }
        const entry = vault && typeof vault.getAbstractFileByPath === "function" ? vault.getAbstractFileByPath(path) : null;
        if (!entry) {
          errors.push({ key: `${prefix}Missing`, params: { path: original } });
          continue;
        }
        if (!isFolderEntry(entry)) {
          errors.push({ key: `${prefix}NotFolder`, params: { path: original } });
          continue;
        }
        accept(String(entry.path).normalize("NFC"));
      }
      return { folders, listed: paths.length, errors };
    }
    function isFolderEntry(entry) {
      if (!entry) return false;
      if (typeof TFolder === "function" && entry instanceof TFolder) return true;
      return Array.isArray(entry.children);
    }
    function isUnderFolder(path, folder) {
      if (folder === VAULT_ROOT) return true;
      const p = String(path).normalize("NFC");
      const f = String(folder).normalize("NFC");
      return p === f || p.startsWith(`${f}/`);
    }
    function parseExtensions(raw) {
      const extensions = [];
      const rejected = [];
      const seen = /* @__PURE__ */ new Set();
      for (const piece of String(raw || "").split(/[,\n\r]/)) {
        const cleaned = piece.trim().replace(/^[*.\s]+/, "").replace(/\.+$/, "").toLowerCase();
        if (cleaned === "") continue;
        if (PROTECTED_EXTENSIONS.has(cleaned) || !EXTENSION_RE.test(cleaned)) {
          if (!rejected.includes(cleaned)) rejected.push(cleaned);
          continue;
        }
        if (seen.has(cleaned)) continue;
        seen.add(cleaned);
        extensions.push(cleaned);
      }
      return { extensions, rejected };
    }
    function resolveScope2(value, vault) {
      const settings = value || defaultScopeSettings();
      const include = validateFolderList(settings.includeFolders, vault, "include");
      const exclude = validateFolderList(settings.excludeFolders, vault, "exclude");
      const { extensions, rejected } = parseExtensions(settings.extensions);
      const errors = include.errors.concat(exclude.errors);
      const includeFolders = include.folders.length > 0 ? include.folders : include.listed === 0 ? [VAULT_ROOT] : [];
      if (extensions.length === 0) errors.push({ key: "extensionsEmpty", params: {} });
      for (const folder of includeFolders) {
        const shadow = exclude.folders.find((excluded) => isUnderFolder(folder, excluded));
        if (shadow !== void 0) {
          errors.push({
            key: "includeFolderShadowed",
            params: { path: folder, other: shadow }
          });
        }
      }
      return {
        ok: errors.length === 0,
        errors,
        includeFolders,
        excludeFolders: exclude.folders,
        extensions,
        rejectedExtensions: rejected
      };
    }
    module2.exports = {
      resolveScope: resolveScope2,
      isUnderFolder,
      parseExtensions,
      parseFolderList,
      canonicalizeFolderPath,
      defaultScopeSettings,
      PROTECTED_EXTENSIONS,
      VAULT_ROOT
    };
  }
});

// src/settings.js
var require_settings = __commonJS({
  "src/settings.js"(exports2, module2) {
    "use strict";
    var { Notice: Notice2, PluginSettingTab, Setting } = require("obsidian");
    var {
      defaultScopeSettings,
      resolveScope: resolveScope2
    } = require_scope();
    var NOTICE_DURATION_MS2 = 4e3;
    var TEXT_SAVE_DEBOUNCE_MS = 500;
    var LANGUAGE_OPTIONS2 = [
      {
        value: "zh-CN",
        label: "\u4E2D\u6587",
        commandName: "\u6E05\u7406\u672A\u88AB\u5F15\u7528\u7684\u9644\u4EF6",
        ribbonTitle: "\u6E05\u7406\u672A\u88AB\u5F15\u7528\u7684\u9644\u4EF6",
        notice: {
          start: "clear-unused-assets\uFF1A\u6B63\u5728\u626B\u63CF\u672A\u88AB\u5F15\u7528\u7684\u9644\u4EF6\u2026\u2026",
          nothing: "clear-unused-assets\uFF1A\u6CA1\u6709\u672A\u88AB\u5F15\u7528\u7684\u9644\u4EF6\uFF0C\u672A\u5220\u9664\u4EFB\u4F55\u6587\u4EF6\u3002",
          cancelled: "clear-unused-assets\uFF1A\u5DF2\u53D6\u6D88\uFF0C\u672A\u5220\u9664\u4EFB\u4F55\u6587\u4EF6\u3002",
          deleted: "clear-unused-assets\uFF1A\u5DF2\u5220\u9664 {deleted} \u4E2A\u9644\u4EF6\uFF08\u4FDD\u7559 {kept}\uFF0C\u5931\u8D25 {failed}\uFF09\u3002",
          destinationFallback: "clear-unused-assets\uFF1A\u5220\u9664\u53BB\u5411\u4ECE {requested} \u56DE\u9000\u4E3A {used}\u3002"
        },
        error: {
          settingsIllegalVersion: "clear-unused-assets\uFF1A\u914D\u7F6E\u6587\u4EF6\u7684 \u201Cversion\u201D \u5B57\u6BB5\u975E\u6CD5\uFF08{actual}\uFF09\uFF1B\u671F\u671B\u503C\u4E3A {expected}\u3002",
          settingsVersionTooNew: "clear-unused-assets\uFF1A\u914D\u7F6E\u6587\u4EF6\u7248\u672C {actual} \u9AD8\u4E8E\u63D2\u4EF6\u652F\u6301\u7684 {expected}\uFF1B\u8BF7\u5347\u7EA7\u63D2\u4EF6\u3002",
          settingsUnreadable: "clear-unused-assets\uFF1A\u8BFB\u53D6\u914D\u7F6E\u6587\u4EF6\u5931\u8D25\uFF08{message}\uFF09\uFF1B\u529F\u80FD\u5DF2\u6682\u505C\uFF0C\u8BF7\u5230\u8BBE\u7F6E\u9875\u4FEE\u590D\u3002",
          settingsCorrupt: "clear-unused-assets\uFF1A\u914D\u7F6E\u6587\u4EF6\u5B58\u5728\u4F46\u65E0\u6CD5\u89E3\u6790\uFF1B\u4E3A\u907F\u514D\u8986\u76D6\u4F60\u7684\u914D\u7F6E\uFF0C\u529F\u80FD\u5DF2\u6682\u505C\uFF0C\u8BF7\u5230\u8BBE\u7F6E\u9875\u4FEE\u590D\u3002",
          settingsWriteFailed: "clear-unused-assets\uFF1A\u5199\u5165\u914D\u7F6E\u6587\u4EF6\u5931\u8D25\uFF08{message}\uFF09\uFF1B\u529F\u80FD\u5DF2\u6682\u505C\u3002",
          settingsUnusable: "clear-unused-assets\uFF1A\u914D\u7F6E\u6587\u4EF6\u4E0D\u53EF\u7528\uFF0C\u529F\u80FD\u5DF2\u6682\u505C\uFF1B\u8BF7\u5230\u8BBE\u7F6E\u9875\u4FEE\u590D\u540E\u518D\u8BD5\u3002",
          includeFolderAbsolute: "clear-unused-assets\uFF1A\u6E05\u7406\u76EE\u5F55\u4E0D\u80FD\u586B\u7EDD\u5BF9\u8DEF\u5F84\uFF1A{path}\u3002",
          includeFolderMissing: "clear-unused-assets\uFF1A\u6E05\u7406\u76EE\u5F55\u4E0D\u5B58\u5728\uFF1A{path}\u3002",
          includeFolderNotFolder: "clear-unused-assets\uFF1A\u6E05\u7406\u76EE\u5F55\u4E0D\u662F\u4E00\u4E2A\u76EE\u5F55\uFF1A{path}\u3002",
          includeFolderShadowed: "clear-unused-assets\uFF1A\u6E05\u7406\u76EE\u5F55 {path} \u6574\u4E2A\u4F4D\u4E8E\u6392\u9664\u76EE\u5F55 {other} \u4E4B\u5185\uFF0C\u914D\u7F6E\u81EA\u76F8\u77DB\u76FE\u3002",
          excludeFolderAbsolute: "clear-unused-assets\uFF1A\u6392\u9664\u76EE\u5F55\u4E0D\u80FD\u586B\u7EDD\u5BF9\u8DEF\u5F84\uFF1A{path}\u3002",
          excludeFolderMissing: "clear-unused-assets\uFF1A\u6392\u9664\u76EE\u5F55\u4E0D\u5B58\u5728\uFF1A{path}\u3002",
          excludeFolderNotFolder: "clear-unused-assets\uFF1A\u6392\u9664\u76EE\u5F55\u4E0D\u662F\u4E00\u4E2A\u76EE\u5F55\uFF1A{path}\u3002",
          extensionsEmpty: "clear-unused-assets\uFF1A\u8981\u6E05\u7406\u7684\u6269\u5C55\u540D\u4E3A\u7A7A\uFF1B\u8BF7\u5230\u8BBE\u7F6E\u9875\u586B\u5199\u540E\u518D\u8BD5\u3002",
          cacheNotReady: "clear-unused-assets\uFF1AObsidian \u4ECD\u5728\u5EFA\u7ACB\u7D22\u5F15\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
          scanReadFailed: "clear-unused-assets\uFF1A\u65E0\u6CD5\u8BFB\u53D6 {path}\uFF0C\u65E0\u6CD5\u786E\u8BA4\u5B83\u5F15\u7528\u4E86\u54EA\u4E9B\u9644\u4EF6\uFF1B\u4E3A\u907F\u514D\u8BEF\u5220\u5DF2\u4E2D\u6B62\u3002",
          scanParseFailed: "clear-unused-assets\uFF1A\u65E0\u6CD5\u89E3\u6790 {path}\uFF0C\u65E0\u6CD5\u786E\u8BA4\u5B83\u5F15\u7528\u4E86\u54EA\u4E9B\u9644\u4EF6\uFF1B\u4E3A\u907F\u514D\u8BEF\u5220\u5DF2\u4E2D\u6B62\u3002",
          scanVaultChanged: "clear-unused-assets\uFF1A\u626B\u63CF\u671F\u95F4\u4ED3\u5E93\u53D1\u751F\u53D8\u5316\uFF0C\u8BF7\u91CD\u8BD5\u3002",
          scanSuspicious: "clear-unused-assets\uFF1A\u626B\u63CF\u7ED3\u679C\u5F02\u5E38\uFF08{candidates}/{total} \u4E2A\u9644\u4EF6\u90FD\u6CA1\u6709\u88AB\u5F15\u7528\uFF09\uFF0C\u53EF\u80FD\u662F\u7D22\u5F15\u672A\u5C31\u7EEA\uFF1B\u4E3A\u907F\u514D\u8BEF\u5220\u5DF2\u4E2D\u6B62\u3002"
        },
        settingsText: {
          languageName: "Language / \u8BED\u8A00",
          languageDesc: "\u63D2\u4EF6\u663E\u793A\u7684\u754C\u9762\u8BED\u8A00",
          brokenConfigHeading: "\u914D\u7F6E\u6587\u4EF6\u5F02\u5E38",
          brokenConfigDesc: "\u65E0\u6CD5\u8BFB\u53D6 data.json\uFF0C\u4E0B\u9762\u663E\u793A\u7684\u662F\u63D2\u4EF6\u7684\u9ED8\u8BA4\u8BBE\u7F6E\uFF0C\u529F\u80FD\u5165\u53E3\u5DF2\u6682\u505C\u3002\u70B9\u51FB \u201C\u4FEE\u590D\u914D\u7F6E\u6587\u4EF6\u201D \u4F1A\u628A\u65E7\u6587\u4EF6\u5907\u4EFD\u4E3A data.json.bak\uFF0C\u518D\u6309\u5F53\u524D\u663E\u793A\u7684\u8BBE\u7F6E\u91CD\u65B0\u5199\u5165\u3002",
          repairButton: "\u4FEE\u590D\u914D\u7F6E\u6587\u4EF6",
          repairDone: "clear-unused-assets\uFF1A\u914D\u7F6E\u6587\u4EF6\u5DF2\u4FEE\u590D\u3002",
          scopeHeading: "\u6E05\u7406\u8303\u56F4",
          includeFoldersName: "\u6E05\u7406\u76EE\u5F55",
          includeFoldersDesc: "\u76F8\u5BF9\u4E8E\u4ED3\u5E93\u6839\u76EE\u5F55\u7684\u76F8\u5BF9\u8DEF\u5F84\uFF0C\u4E00\u884C\u4E00\u4E2A\uFF1B\u7559\u7A7A\u8868\u793A\u6574\u4E2A\u4ED3\u5E93\u3002\u5B50\u76EE\u5F55\u4E00\u5E76\u5904\u7406\u3002",
          includeFoldersPlaceholder: "\u7559\u7A7A\u8868\u793A\u6574\u4E2A\u4ED3\u5E93\nassets\n\u9644\u4EF6/\u56FE\u7247",
          excludeFoldersName: "\u6392\u9664\u76EE\u5F55",
          excludeFoldersDesc: "\u76F8\u5BF9\u4E8E\u4ED3\u5E93\u6839\u76EE\u5F55\u7684\u76F8\u5BF9\u8DEF\u5F84\uFF0C\u4E00\u884C\u4E00\u4E2A\uFF1B\u7559\u7A7A\u8868\u793A\u4E0D\u6392\u9664\u3002\u5B50\u76EE\u5F55\u4E00\u5E76\u6392\u9664\u3002\u6392\u9664\u53EA\u7F29\u5C0F\u5220\u9664\u8303\u56F4\uFF0C\u5F15\u7528\u626B\u63CF\u59CB\u7EC8\u8986\u76D6\u6574\u4E2A\u4ED3\u5E93\u3002",
          excludeFoldersPlaceholder: "\u7559\u7A7A\u8868\u793A\u4E0D\u6392\u9664\nassets/\u957F\u671F\u4FDD\u7559",
          extensionsName: "\u8981\u6E05\u7406\u7684\u6269\u5C55\u540D",
          extensionsDesc: "\u82F1\u6587\u9017\u53F7\u5206\u9694\uFF0C\u4E0D\u533A\u5206\u5927\u5C0F\u5199\uFF0C\u53EF\u4EE5\u5E26\u70B9\u3002md\u3001canvas\u3001base \u5C5E\u4E8E\u6587\u6863\u800C\u975E\u9644\u4EF6\uFF0C\u586B\u4E86\u4E5F\u4F1A\u88AB\u5FFD\u7565\u3002",
          extensionsPlaceholder: "png,jpg,jpeg,gif,bmp,svg,webp,avif",
          deleteHeading: "\u5220\u9664\u65B9\u5F0F",
          deleteDestinationName: "\u5220\u9664\u5230\u54EA\u91CC",
          deleteDestinationDesc: "\u9009\u62E9\u88AB\u5220\u9664\u7684\u9644\u4EF6\u7684\u53BB\u5411\u3002",
          deleteDestinationObsidianSetting: "\u8DDF\u968F Obsidian \u8BBE\u7F6E",
          deleteDestinationTrash: "\u79FB\u5230 Obsidian \u56DE\u6536\u7AD9\uFF08.trash\uFF09",
          deleteDestinationSystemTrash: "\u79FB\u5230\u7CFB\u7EDF\u56DE\u6536\u7AD9",
          deleteDestinationPermanent: "\u6C38\u4E45\u5220\u9664\uFF08\u4E0D\u53EF\u6062\u590D\uFF09",
          confirmName: "\u5220\u9664\u524D\u9700\u8981\u786E\u8BA4",
          confirmDesc: "\u5F00\u542F\u540E\u4F1A\u5148\u5217\u51FA\u5F85\u5220\u9664\u7684\u6587\u4EF6\u4F9B\u9010\u9879\u52FE\u9009\u3002\u5173\u95ED\u5219\u76F4\u63A5\u5220\u9664\uFF0C\u5EFA\u8BAE\u4EC5\u5728\u5220\u9664\u65B9\u5F0F\u53EF\u6062\u590D\u65F6\u5173\u95ED\u3002",
          confirmForcedOn: "clear-unused-assets\uFF1A\u201C\u6C38\u4E45\u5220\u9664\u201D \u4E0D\u53EF\u6062\u590D\uFF0C\u5DF2\u81EA\u52A8\u5F00\u542F\u5220\u9664\u524D\u786E\u8BA4\u3002",
          resetHeading: "\u91CD\u7F6E",
          resetName: "\u91CD\u7F6E\u6240\u6709\u8BBE\u7F6E",
          resetDesc: "\u628A\u5168\u90E8\u8BBE\u7F6E\u6062\u590D\u4E3A\u9ED8\u8BA4\u503C\uFF0C\u5E76\u7ACB\u5373\u5199\u5165 data.json\u3002",
          resetButton: "\u91CD\u7F6E\u6240\u6709\u8BBE\u7F6E",
          resetDone: "clear-unused-assets\uFF1A\u5DF2\u91CD\u7F6E\u6240\u6709\u8BBE\u7F6E\u3002",
          validationOk: "\u914D\u7F6E\u6709\u6548\u3002",
          validationTitle: "\u914D\u7F6E\u6709\u95EE\u9898\uFF1A",
          modalTitle: "\u786E\u8BA4\u5220\u9664\u672A\u88AB\u5F15\u7528\u7684\u9644\u4EF6",
          modalSummary: "\u5171\u627E\u5230 {total} \u4E2A\u672A\u88AB\u5F15\u7528\u7684\u9644\u4EF6\uFF1B\u53D6\u6D88\u52FE\u9009\u8868\u793A\u4FDD\u7559\u8BE5\u6587\u4EF6\u3002",
          modalFlaggedHint: "\u5176\u4E2D {count} \u4E2A\u5B58\u5728\u7591\u70B9\uFF08\u540C\u540D\u6587\u4EF6\u3001\u4EC5\u5728\u7EAF\u6587\u672C\u91CC\u51FA\u73B0\u7B49\uFF09\uFF0C\u5DF2\u9ED8\u8BA4\u4E0D\u52FE\u9009\u3002",
          modalSelectAll: "\u5168\u9009",
          modalSelectNone: "\u5168\u4E0D\u9009",
          modalTruncated: "\u2026\u2026\u53E6\u6709 {count} \u4E2A\u6587\u4EF6\u672A\u663E\u793A\uFF1B\u5B83\u4EEC\u9ED8\u8BA4\u4E0D\u52FE\u9009\uFF0C\u672C\u6B21\u4E0D\u4F1A\u88AB\u5220\u9664\u3002",
          modalDeleteButton: "\u5220\u9664\u9009\u4E2D\u7684 {count} \u9879",
          modalCancelButton: "\u53D6\u6D88",
          modalDestinationTrash: "\u53BB\u5411\uFF1AObsidian \u56DE\u6536\u7AD9\uFF08.trash\uFF09",
          modalDestinationSystemTrash: "\u53BB\u5411\uFF1A\u7CFB\u7EDF\u56DE\u6536\u7AD9",
          modalDestinationPermanent: "\u53BB\u5411\uFF1A\u6C38\u4E45\u5220\u9664\uFF0C\u4E0D\u53EF\u6062\u590D",
          modalDestinationObsidianSetting: "\u53BB\u5411\uFF1A\u8DDF\u968F Obsidian \u7684 \u201C\u5DF2\u5220\u9664\u7684\u6587\u4EF6\u201D \u8BBE\u7F6E"
        }
      },
      {
        value: "en",
        label: "English",
        commandName: "Clear unused assets",
        ribbonTitle: "Clear unused assets",
        notice: {
          start: "clear-unused-assets: scanning for unreferenced attachments\u2026",
          nothing: "clear-unused-assets: every attachment is referenced; nothing was deleted.",
          cancelled: "clear-unused-assets: cancelled; nothing was deleted.",
          deleted: "clear-unused-assets: deleted {deleted} attachment(s) ({kept} kept, {failed} failed).",
          destinationFallback: "clear-unused-assets: the destination fell back from {requested} to {used}."
        },
        error: {
          settingsIllegalVersion: 'clear-unused-assets: settings file has an illegal "version" field ({actual}); expected {expected}.',
          settingsVersionTooNew: "clear-unused-assets: settings file version {actual} is newer than this plugin supports ({expected}); please upgrade the plugin.",
          settingsUnreadable: "clear-unused-assets: failed to read the settings file ({message}); the plugin is paused \u2014 repair it on the settings page.",
          settingsCorrupt: "clear-unused-assets: the settings file exists but cannot be parsed; the plugin is paused so your configuration is not overwritten \u2014 repair it on the settings page.",
          settingsWriteFailed: "clear-unused-assets: failed to write the settings file ({message}); the plugin is paused.",
          settingsUnusable: "clear-unused-assets: the settings file is unusable and the plugin is paused; repair it on the settings page and try again.",
          includeFolderAbsolute: "clear-unused-assets: a target folder must not be an absolute path: {path}.",
          includeFolderMissing: "clear-unused-assets: target folder does not exist: {path}.",
          includeFolderNotFolder: "clear-unused-assets: target path is not a folder: {path}.",
          includeFolderShadowed: "clear-unused-assets: target folder {path} lies entirely inside excluded folder {other}; the configuration contradicts itself.",
          excludeFolderAbsolute: "clear-unused-assets: an excluded folder must not be an absolute path: {path}.",
          excludeFolderMissing: "clear-unused-assets: excluded folder does not exist: {path}.",
          excludeFolderNotFolder: "clear-unused-assets: excluded path is not a folder: {path}.",
          extensionsEmpty: "clear-unused-assets: the extension list is empty; fill it in on the settings page and try again.",
          cacheNotReady: "clear-unused-assets: Obsidian is still indexing the vault; please try again shortly.",
          scanReadFailed: "clear-unused-assets: cannot read {path}, so its attachment references are unknown; aborted to avoid deleting a file that is still in use.",
          scanParseFailed: "clear-unused-assets: cannot parse {path}, so its attachment references are unknown; aborted to avoid deleting a file that is still in use.",
          scanVaultChanged: "clear-unused-assets: the vault changed during the scan; please try again.",
          scanSuspicious: "clear-unused-assets: the scan result looks wrong ({candidates} of {total} attachments appear unreferenced), most likely because the index is not ready; aborted to avoid deleting files that are still in use."
        },
        settingsText: {
          languageName: "Language",
          languageDesc: "Interface language for plugin.",
          brokenConfigHeading: "Broken settings file",
          brokenConfigDesc: 'data.json could not be read, so the values below are the plugin defaults and both entry points are paused. "Repair settings file" backs the old file up as data.json.bak and rewrites it from the values shown here.',
          repairButton: "Repair settings file",
          repairDone: "clear-unused-assets: the settings file has been repaired.",
          scopeHeading: "Scope",
          includeFoldersName: "Folders to clean",
          includeFoldersDesc: "Vault-relative paths, one per line; leave empty for the whole vault. Subfolders are included.",
          includeFoldersPlaceholder: "empty = whole vault\nassets\nattachments/images",
          excludeFoldersName: "Folders to exclude",
          excludeFoldersDesc: "Vault-relative paths, one per line; leave empty to exclude nothing. Subfolders are excluded too. Excluding only narrows what may be deleted \u2014 the reference scan always covers the whole vault.",
          excludeFoldersPlaceholder: "empty = exclude nothing\nassets/keep-forever",
          extensionsName: "Extensions to clean",
          extensionsDesc: "Comma-separated, case-insensitive, a leading dot is fine. md, canvas and base are documents rather than attachments and are ignored even if listed.",
          extensionsPlaceholder: "png,jpg,jpeg,gif,bmp,svg,webp,avif",
          deleteHeading: "Deletion",
          deleteDestinationName: "Deleted file destination",
          deleteDestinationDesc: "Where deleted attachments should go.",
          deleteDestinationObsidianSetting: "Follow the Obsidian setting",
          deleteDestinationTrash: "Move to Obsidian trash (.trash)",
          deleteDestinationSystemTrash: "Move to system trash",
          deleteDestinationPermanent: "Delete permanently (unrecoverable)",
          confirmName: "Confirm before deleting",
          confirmDesc: "When on, the candidate files are listed with a checkbox each. When off they are deleted straight away \u2014 only advisable with a recoverable destination.",
          confirmForcedOn: 'clear-unused-assets: "Delete permanently" cannot be undone, so confirmation was turned back on.',
          resetHeading: "Reset",
          resetName: "Reset all settings",
          resetDesc: "Restore every setting to its default and write data.json immediately.",
          resetButton: "Reset all settings",
          resetDone: "clear-unused-assets: all settings have been reset.",
          validationOk: "The configuration is valid.",
          validationTitle: "Configuration problems:",
          modalTitle: "Confirm deletion of unreferenced attachments",
          modalSummary: "{total} unreferenced attachment(s) found; unticking a row keeps that file.",
          modalFlaggedHint: "{count} of them look suspicious (duplicate basename, plain-text-only match, \u2026) and start unticked.",
          modalSelectAll: "Select all",
          modalSelectNone: "Select none",
          modalTruncated: "\u2026 {count} more file(s) are not shown; they start unticked and will not be deleted.",
          modalDeleteButton: "Delete {count} selected",
          modalCancelButton: "Cancel",
          modalDestinationTrash: "Destination: Obsidian trash (.trash)",
          modalDestinationSystemTrash: "Destination: system trash",
          modalDestinationPermanent: "Destination: permanent, unrecoverable",
          modalDestinationObsidianSetting: `Destination: whatever Obsidian's "Deleted files" setting says`
        }
      }
    ];
    var DEFAULT_LANGUAGE = LANGUAGE_OPTIONS2[0].value;
    var SETTINGS_SCHEMA_VERSION = 1;
    var DELETE_DESTINATIONS = ["obsidian-setting", ".trash", "system-trash", "permanent"];
    var DEFAULT_DELETE_DESTINATION = ".trash";
    function defaultSettings2() {
      return {
        version: SETTINGS_SCHEMA_VERSION,
        language: DEFAULT_LANGUAGE,
        // The scope fields live with the code that interprets them, so the
        // defaults a run resolves and the defaults persisted here are one value.
        ...defaultScopeSettings(),
        deleteDestination: DEFAULT_DELETE_DESTINATION,
        confirmBeforeDelete: true
      };
    }
    function bilingualError(key, params = {}) {
      return LANGUAGE_OPTIONS2.map((option) => formatTemplate2(option.error[key] || "", params)).filter(Boolean).join("\n");
    }
    function localizedError2(uiText, key, params = {}) {
      const template = uiText && uiText.error && uiText.error[key] || "";
      return formatTemplate2(template, params);
    }
    function formatTemplate2(template, params) {
      let out = template;
      for (const [name, value] of Object.entries(params)) {
        out = out.split(`{${name}}`).join(String(value));
      }
      return out;
    }
    var ClearAssetsSettings2 = class {
      /**
       * @param {import("obsidian").Plugin} plugin
       * @param {() => void} [onChanged] Fired after a successful save (and after
       *     the rollback reload that follows a failed one) so main.js can
       *     refresh the localized command name and ribbon tooltip.
       */
      constructor(plugin, onChanged) {
        this.plugin = plugin;
        this.onChanged = onChanged || (() => {
        });
        this.value = null;
        this.loadError = null;
        this._saveGeneration = 0;
        this._writeChain = Promise.resolve();
      }
      get uiText() {
        const language = this.value && this.value.language;
        return LANGUAGE_OPTIONS2.find((option) => option.value === language) || LANGUAGE_OPTIONS2[0];
      }
      /** True while `data.json` is unreadable and has not been repaired. */
      get broken() {
        return this.loadError !== null;
      }
      /**
       * Read `data.json`. A fresh install writes the defaults; an unreadable
       * file leaves the defaults in memory, records {@link loadError}, and
       * rethrows so main.js can surface the reason.
       *
       * @returns {Promise<ReturnType<typeof defaultSettings>>}
       */
      async load() {
        let savedData = null;
        try {
          savedData = await this.plugin.loadData();
        } catch (error) {
          this.value = defaultSettings2();
          this.loadError = new Error(bilingualError("settingsUnreadable", {
            message: error instanceof Error ? error.message : String(error)
          }));
          throw this.loadError;
        }
        const missing = savedData === null || savedData === void 0;
        const isFreshInstall = missing && !await this._fileExistsOnDisk();
        if (missing && !isFreshInstall) {
          this.value = defaultSettings2();
          this.loadError = new Error(bilingualError("settingsCorrupt"));
          throw this.loadError;
        }
        const saved = savedData && typeof savedData === "object" ? savedData : {};
        if (!isFreshInstall) {
          const version = saved.version;
          if (!Number.isInteger(version) || version < SETTINGS_SCHEMA_VERSION) {
            this.value = coerceSettings(saved);
            this.loadError = new Error(bilingualError("settingsIllegalVersion", {
              actual: JSON.stringify(version),
              expected: SETTINGS_SCHEMA_VERSION
            }));
            throw this.loadError;
          }
          if (version > SETTINGS_SCHEMA_VERSION) {
            this.value = coerceSettings(saved);
            this.loadError = new Error(bilingualError("settingsVersionTooNew", {
              actual: JSON.stringify(version),
              expected: SETTINGS_SCHEMA_VERSION
            }));
            throw this.loadError;
          }
        }
        this.value = coerceSettings(saved);
        if (isFreshInstall) {
          try {
            await this._queueWrite(() => this.plugin.saveData({ ...this.value }));
          } catch (error) {
            this.loadError = new Error(bilingualError("settingsWriteFailed", {
              message: error instanceof Error ? error.message : String(error)
            }));
            throw this.loadError;
          }
        }
        this.loadError = null;
        return this.value;
      }
      /**
       * Does `data.json` exist on disk? Used only to tell "never installed" from
       * "installed but unparseable", which `loadData()` reports identically.
       * A missing adapter is reported as "no file" — the same conservative reading
       * the plugin has always had for a vault it cannot inspect.
       */
      async _fileExistsOnDisk() {
        const path = this._dataPath();
        const adapter = this.plugin.app && this.plugin.app.vault && this.plugin.app.vault.adapter;
        if (!path || !adapter || typeof adapter.exists !== "function") return false;
        try {
          return await adapter.exists(path);
        } catch (error) {
          console.error("clear-unused-assets: failed to stat data.json", error);
          return false;
        }
      }
      /** Vault-relative path of our own `data.json`, or null if unknown. */
      _dataPath() {
        const dir = this.plugin.manifest && this.plugin.manifest.dir;
        return dir ? `${dir}/data.json` : null;
      }
      /**
       * Serialize a write onto {@link _writeChain}. Every write re-reads
       * `data.json` to apply the version policy, so a read-modify-write cycle that
       * could interleave would let one save's backup overwrite another's.
       */
      _queueWrite(work) {
        const run = this._writeChain.then(work, work);
        this._writeChain = run.catch(() => {
        });
        return run;
      }
      async setLanguage(language) {
        if (!LANGUAGE_OPTIONS2.some((option) => option.value === language)) return;
        await this._mutate({ language });
      }
      /**
       * Apply a partial update. Every field is re-coerced afterwards, so an
       * unusable value from a text field can never reach disk, and the
       * safety-critical pair (`permanent` + no confirmation) is repaired rather
       * than persisted.
       *
       * @param {Partial<ReturnType<typeof defaultSettings>>} patch
       */
      async setValues(patch) {
        await this._mutate(patch || {});
      }
      /** Restore every field to its default and persist immediately. */
      async reset() {
        await this._mutate(defaultSettings2(), { replace: true });
      }
      /**
       * Rewrite `data.json` from the current in-memory values after backing up
       * the unreadable file. This is the one sanctioned bypass of the
       * "refuse to write when the on-disk version is newer" rule: refusing an
       * automatic write protects a newer sibling install's config, but refusing
       * an explicit repair would leave the user with no in-app way out.
       */
      async repair() {
        if (!this.value) this.value = defaultSettings2();
        await this._mutate({}, { force: true });
      }
      /**
       * Shared mutator: replace the snapshot, queue the write, then notify.
       *
       * @param {Partial<ReturnType<typeof defaultSettings>>} patch
       * @param {{ replace?: boolean, force?: boolean }} [options]
       */
      async _mutate(patch, options = {}) {
        const base = options.replace ? patch : { ...this.value || defaultSettings2(), ...patch };
        this.value = coerceSettings(base);
        const generation = ++this._saveGeneration;
        await this.save(generation, options);
        if (generation === this._saveGeneration) this.onChanged();
      }
      /**
       * Persist the current snapshot. Writes are serialized on
       * {@link _writeChain} so the re-read/backup/write sequence is atomic with
       * respect to other saves.
       *
       * @param {number} [requestGeneration]
       * @param {{ force?: boolean }} [options]
       */
      async save(requestGeneration = this._saveGeneration, options = {}) {
        try {
          await this._queueWrite(() => this._writeNow(options));
          this.loadError = null;
        } catch (saveError) {
          if (requestGeneration === this._saveGeneration) {
            try {
              const rollback = await this._readForRollback();
              if (requestGeneration === this._saveGeneration) {
                this.value = rollback.value;
                if (rollback.error) this.loadError = rollback.error;
                this.onChanged();
              }
            } catch (loadError) {
              console.error(
                "clear-unused-assets: failed to reload settings after save failure",
                loadError
              );
            }
          }
          throw saveError;
        }
      }
      /**
       * Re-read the persisted snapshot for a rollback, without touching
       * `this.value` or `loadError` — the caller decides whether the result is
       * still wanted, because a newer edit may have landed during the read.
       *
       * @returns {Promise<{
       *   value: ReturnType<typeof defaultSettings>,
       *   error: Error | null,
       * }>}
       */
      async _readForRollback() {
        const verdict = await this._inspectOnDisk();
        const value = coerceSettings(verdict.saved || {});
        if (verdict.kind === "illegal") {
          return {
            value,
            error: new Error(bilingualError("settingsIllegalVersion", {
              actual: JSON.stringify(verdict.version),
              expected: SETTINGS_SCHEMA_VERSION
            }))
          };
        }
        if (verdict.kind === "too-new") {
          return {
            value,
            error: new Error(bilingualError("settingsVersionTooNew", {
              actual: JSON.stringify(verdict.version),
              expected: SETTINGS_SCHEMA_VERSION
            }))
          };
        }
        return { value, error: null };
      }
      /**
       * One serialized read-modify-write cycle: apply the on-disk version policy,
       * back the file up when it may hold something the user still wants, then
       * write the newest snapshot.
       */
      async _writeNow(options = {}) {
        const verdict = await this._inspectOnDisk();
        if (verdict.kind === "too-new" && !options.force) {
          throw new Error(bilingualError("settingsVersionTooNew", {
            actual: JSON.stringify(verdict.version),
            expected: SETTINGS_SCHEMA_VERSION
          }));
        }
        const overwritingUnknown = verdict.kind === "illegal" || verdict.kind === "too-new" || this.broken || Boolean(options.force);
        if (verdict.kind !== "missing" && overwritingUnknown) {
          await this._backupOnDisk();
        }
        const snapshot = verdict.kind === "ok" && verdict.saved ? { ...verdict.saved, ...this.value } : { ...this.value };
        await this.plugin.saveData(snapshot);
      }
      /**
       * Classify the current `data.json`.
       *
       * @returns {Promise<{
       *   kind: "missing" | "ok" | "illegal" | "too-new",
       *   version: unknown,
       *   saved: object | null,
       * }>}
       */
      async _inspectOnDisk() {
        let saved = null;
        try {
          saved = await this.plugin.loadData();
        } catch (error) {
          console.error("clear-unused-assets: failed to re-read data.json", error);
          return { kind: "illegal", version: void 0, saved: null };
        }
        if (saved === null || saved === void 0) {
          const exists = await this._fileExistsOnDisk();
          return exists ? { kind: "illegal", version: void 0, saved: null } : { kind: "missing", version: void 0, saved: null };
        }
        if (typeof saved !== "object") return { kind: "illegal", version: void 0, saved: null };
        const version = saved.version;
        if (!Number.isInteger(version) || version < SETTINGS_SCHEMA_VERSION) {
          return { kind: "illegal", version, saved };
        }
        if (version > SETTINGS_SCHEMA_VERSION) return { kind: "too-new", version, saved };
        return { kind: "ok", version, saved };
      }
      /**
       * Copy `data.json` aside before overwriting it. The name carries a
       * timestamp and an existing file is never overwritten, so a second bad
       * write cannot destroy the first backup — which is the whole point of
       * taking one.
       */
      async _backupOnDisk() {
        const dir = this.plugin.manifest && this.plugin.manifest.dir;
        const source = this._dataPath();
        const adapter = this.plugin.app && this.plugin.app.vault && this.plugin.app.vault.adapter;
        if (!dir || !source || !adapter || typeof adapter.read !== "function") return;
        try {
          if (typeof adapter.exists === "function" && !await adapter.exists(source)) return;
          const contents = await adapter.read(source);
          const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
          let target = `${dir}/data.${stamp}.json.bak`;
          if (typeof adapter.exists === "function") {
            let attempt = 2;
            while (await adapter.exists(target)) {
              target = `${dir}/data.${stamp}-${attempt}.json.bak`;
              attempt += 1;
            }
          }
          await adapter.write(target, contents);
          console.log("clear-unused-assets: backed up the old settings file to", target);
        } catch (error) {
          console.error("clear-unused-assets: failed to back up data.json", error);
        }
      }
    };
    function coerceSettings(saved) {
      const defaults = defaultSettings2();
      const source = saved && typeof saved === "object" ? saved : {};
      const value = {
        version: SETTINGS_SCHEMA_VERSION,
        language: LANGUAGE_OPTIONS2.some((option) => option.value === source.language) ? source.language : defaults.language,
        includeFolders: typeof source.includeFolders === "string" ? source.includeFolders : defaults.includeFolders,
        excludeFolders: typeof source.excludeFolders === "string" ? source.excludeFolders : defaults.excludeFolders,
        extensions: typeof source.extensions === "string" ? source.extensions : defaults.extensions,
        deleteDestination: DELETE_DESTINATIONS.includes(source.deleteDestination) ? source.deleteDestination : defaults.deleteDestination,
        // Anything other than an explicit `false` keeps the confirmation on:
        // this flag guards an irreversible operation, so a corrupted value must
        // fail towards asking rather than towards deleting.
        confirmBeforeDelete: source.confirmBeforeDelete !== false
      };
      if (value.deleteDestination === "permanent") value.confirmBeforeDelete = true;
      return value;
    }
    var ClearAssetsSettingTab2 = class extends PluginSettingTab {
      /**
       * @param {import("obsidian").App} app
       * @param {ClearAssetsSettings} settings
       */
      constructor(app, settings) {
        super(app, settings.plugin);
        this.settings = settings;
        const plugin = settings.plugin;
        this._displayGeneration = 0;
        this._disposed = false;
        this._validationEl = null;
        this._pendingSaves = /* @__PURE__ */ new Map();
        try {
          if (!(plugin.__clearUnusedAssetsSettingTabs instanceof Set)) {
            plugin.__clearUnusedAssetsSettingTabs = /* @__PURE__ */ new Set();
          }
          plugin.__clearUnusedAssetsSettingTabs.add(this);
        } catch (_) {
        }
      }
      dispose() {
        if (this._disposed) return;
        this._disposed = true;
        this._displayGeneration += 1;
        for (const timer of this._pendingSaves.values()) clearTimeout(timer);
        this._pendingSaves.clear();
      }
      _isDisposed() {
        return this._disposed || Boolean(this.settings.plugin && this.settings.plugin.__clearUnusedAssetsUnloaded);
      }
      /** Obsidian calls this when the settings page is closed. */
      hide() {
        for (const [field, timer] of this._pendingSaves) {
          clearTimeout(timer);
          const patch = this._pendingValues && this._pendingValues.get(field);
          if (patch !== void 0) {
            void this._commit({ [field]: patch });
          }
        }
        this._pendingSaves.clear();
        if (this._pendingValues) this._pendingValues.clear();
      }
      display() {
        if (this._isDisposed()) return;
        const generation = ++this._displayGeneration;
        this.containerEl.empty();
        const text = this.settings.uiText.settingsText;
        const value = this.settings.value || defaultSettings2();
        new Setting(this.containerEl).setName(text.languageName).setDesc(text.languageDesc).addDropdown((dropdown) => {
          for (const option of LANGUAGE_OPTIONS2) {
            dropdown.addOption(option.value, option.label);
          }
          dropdown.setValue(value.language).onChange(async (language) => {
            if (this._isDisposed()) return;
            try {
              await this.settings.setLanguage(language);
            } catch (error) {
              this._reportError(error);
            } finally {
              if (!this._isDisposed()) this.display();
            }
          });
        });
        if (this.settings.broken) this._renderBrokenConfigSection(text, generation);
        this._renderScopeSection(text, value);
        this._renderDeleteSection(text, value, generation);
        this._renderResetSection(text, generation);
        this._refreshValidation();
      }
      /**
       * Shown only while `data.json` is unreadable. The controls above are live
       * regardless, so saving any one of them repairs the file too; this section
       * exists so the user does not have to guess that.
       */
      _renderBrokenConfigSection(text, generation) {
        new Setting(this.containerEl).setName(text.brokenConfigHeading).setHeading();
        const setting = new Setting(this.containerEl).setDesc(text.brokenConfigDesc);
        const reasonEl = setting.descEl.createDiv({
          text: this.settings.loadError ? this.settings.loadError.message : "",
          cls: "clear-unused-assets-config-error"
        });
        reasonEl.style.marginTop = "0.75em";
        reasonEl.style.paddingTop = "0.6em";
        reasonEl.style.borderTop = "1px solid var(--background-modifier-border)";
        reasonEl.style.whiteSpace = "pre-wrap";
        setting.addButton((button) => {
          button.setButtonText(text.repairButton).setCta().onClick(async () => {
            if (this._isDisposed()) return;
            button.setDisabled(true);
            try {
              await this.settings.repair();
              if (this._isDisposed()) return;
              new Notice2(text.repairDone, NOTICE_DURATION_MS2);
            } catch (error) {
              this._reportError(error);
            } finally {
              if (!this._isDisposed() && generation === this._displayGeneration) {
                this.display();
              }
            }
          });
        });
      }
      _renderScopeSection(text, value) {
        new Setting(this.containerEl).setName(text.scopeHeading).setHeading();
        new Setting(this.containerEl).setName(text.includeFoldersName).setDesc(text.includeFoldersDesc).addTextArea((area) => {
          area.inputEl.rows = 4;
          area.setPlaceholder(text.includeFoldersPlaceholder).setValue(value.includeFolders).onChange((next) => this._queueSave("includeFolders", next));
        });
        new Setting(this.containerEl).setName(text.excludeFoldersName).setDesc(text.excludeFoldersDesc).addTextArea((area) => {
          area.inputEl.rows = 4;
          area.setPlaceholder(text.excludeFoldersPlaceholder).setValue(value.excludeFolders).onChange((next) => this._queueSave("excludeFolders", next));
        });
        new Setting(this.containerEl).setName(text.extensionsName).setDesc(text.extensionsDesc).addText((input) => {
          input.setPlaceholder(text.extensionsPlaceholder).setValue(value.extensions).onChange((next) => this._queueSave("extensions", next));
        });
        const setting = new Setting(this.containerEl);
        this._validationEl = setting.descEl.createDiv({
          cls: "clear-unused-assets-validation"
        });
        this._validationEl.style.whiteSpace = "pre-wrap";
      }
      _renderDeleteSection(text, value, generation) {
        new Setting(this.containerEl).setName(text.deleteHeading).setHeading();
        new Setting(this.containerEl).setName(text.deleteDestinationName).setDesc(text.deleteDestinationDesc).addDropdown((dropdown) => {
          dropdown.addOption("obsidian-setting", text.deleteDestinationObsidianSetting);
          dropdown.addOption(".trash", text.deleteDestinationTrash);
          dropdown.addOption("system-trash", text.deleteDestinationSystemTrash);
          dropdown.addOption("permanent", text.deleteDestinationPermanent);
          dropdown.setValue(value.deleteDestination).onChange(async (destination) => {
            if (this._isDisposed()) return;
            const forcesConfirm = destination === "permanent" && !value.confirmBeforeDelete;
            try {
              await this.settings.setValues({ deleteDestination: destination });
              if (this._isDisposed()) return;
              if (forcesConfirm) {
                new Notice2(text.confirmForcedOn, NOTICE_DURATION_MS2);
              }
            } catch (error) {
              this._reportError(error);
            } finally {
              if (!this._isDisposed() && generation === this._displayGeneration) {
                this.display();
              }
            }
          });
        });
        new Setting(this.containerEl).setName(text.confirmName).setDesc(text.confirmDesc).addToggle((toggle) => {
          const locked = value.deleteDestination === "permanent";
          toggle.setValue(value.confirmBeforeDelete).setDisabled(locked).onChange(async (confirm) => {
            if (this._isDisposed()) return;
            try {
              await this.settings.setValues({ confirmBeforeDelete: confirm });
              if (this._isDisposed()) return;
              if (!confirm && this.settings.value.confirmBeforeDelete) {
                new Notice2(text.confirmForcedOn, NOTICE_DURATION_MS2);
                if (generation === this._displayGeneration) this.display();
              }
            } catch (error) {
              this._reportError(error);
            }
          });
        });
      }
      _renderResetSection(text, generation) {
        new Setting(this.containerEl).setName(text.resetHeading).setHeading();
        new Setting(this.containerEl).setName(text.resetName).setDesc(text.resetDesc).addButton((button) => {
          button.setButtonText(text.resetButton).setWarning().onClick(async () => {
            if (this._isDisposed()) return;
            this._cancelQueuedSaves();
            button.setDisabled(true);
            try {
              await this.settings.reset();
              if (this._isDisposed()) return;
              new Notice2(text.resetDone, NOTICE_DURATION_MS2);
            } catch (error) {
              this._reportError(error);
            } finally {
              if (!this._isDisposed() && generation === this._displayGeneration) {
                this.display();
              }
            }
          });
        });
      }
      /**
       * Debounce a text-field save. Each save re-reads `data.json`, so writing
       * per keystroke would mean one read-modify-write cycle per character.
       */
      _queueSave(field, next) {
        if (this._isDisposed()) return;
        if (!this._pendingValues) this._pendingValues = /* @__PURE__ */ new Map();
        this._pendingValues.set(field, next);
        const existing = this._pendingSaves.get(field);
        if (existing) clearTimeout(existing);
        const timer = setTimeout(() => {
          this._pendingSaves.delete(field);
          if (this._pendingValues) this._pendingValues.delete(field);
          void this._commit({ [field]: next });
        }, TEXT_SAVE_DEBOUNCE_MS);
        this._pendingSaves.set(field, timer);
        this._refreshValidation({ ...this.settings.value, [field]: next });
      }
      _cancelQueuedSaves() {
        for (const timer of this._pendingSaves.values()) clearTimeout(timer);
        this._pendingSaves.clear();
        if (this._pendingValues) this._pendingValues.clear();
      }
      async _commit(patch) {
        if (this._isDisposed()) return;
        try {
          await this.settings.setValues(patch);
          if (this._isDisposed()) return;
          this._refreshValidation();
        } catch (error) {
          this._reportError(error);
        }
      }
      /**
       * Re-render the inline validation line. Uses the same {@link resolveScope}
       * the entry point uses, so the page never claims a configuration is fine
       * that a run would then refuse.
       */
      _refreshValidation(overrideValue) {
        if (this._isDisposed() || !this._validationEl) return;
        const text = this.settings.uiText.settingsText;
        const uiText = this.settings.uiText;
        const scope = resolveScope2(
          overrideValue || this.settings.value,
          this.app && this.app.vault
        );
        if (scope.ok) {
          this._validationEl.setText(text.validationOk);
          this._validationEl.removeClass("clear-unused-assets-validation-bad");
          this._validationEl.addClass("clear-unused-assets-validation-ok");
          return;
        }
        const lines = scope.errors.map(
          (problem) => `\u2022 ${localizedError2(uiText, problem.key, problem.params)}`
        );
        this._validationEl.setText([text.validationTitle, ...lines].join("\n"));
        this._validationEl.removeClass("clear-unused-assets-validation-ok");
        this._validationEl.addClass("clear-unused-assets-validation-bad");
      }
      _reportError(error) {
        if (this._isDisposed()) return;
        console.error("clear-unused-assets: failed to save settings", error);
        const raw = error instanceof Error ? error.message : String(error);
        const message = /^clear-unused-assets[:：]/.test(raw) ? raw : `clear-unused-assets: ${raw}`;
        new Notice2(message, NOTICE_DURATION_MS2);
      }
    };
    module2.exports = {
      LANGUAGE_OPTIONS: LANGUAGE_OPTIONS2,
      ClearAssetsSettings: ClearAssetsSettings2,
      ClearAssetsSettingTab: ClearAssetsSettingTab2,
      bilingualError,
      localizedError: localizedError2,
      formatTemplate: formatTemplate2,
      defaultSettings: defaultSettings2,
      SETTINGS_SCHEMA_VERSION,
      DELETE_DESTINATIONS
    };
  }
});

// src/clear.js
var require_clear = __commonJS({
  "src/clear.js"(exports2, module2) {
    "use strict";
    var { normalizePath } = require("obsidian");
    var { isUnderFolder } = require_scope();
    var REASON_READ_FAILED = "read-failed";
    var REASON_PARSE_FAILED2 = "parse-failed";
    var REASON_VAULT_CHANGED2 = "vault-changed";
    var REASON_SUSPICIOUS2 = "suspicious";
    var FLAG_DUPLICATE_BASENAME = "duplicate-basename";
    var FLAG_TEXT_ONLY_MATCH = "text-only-match";
    var FLAG_UNRESOLVED_LINK = "unresolved-link";
    var SUSPICIOUS_CANDIDATE_RATIO = 0.9;
    var SUSPICIOUS_MIN_TOTAL = 10;
    var SWEEP_EXTENSIONS = /* @__PURE__ */ new Set([
      "md",
      "markdown",
      "mdx",
      "canvas",
      "base",
      "excalidraw",
      "svg",
      "html",
      "htm",
      "css",
      "txt",
      "text",
      "log",
      "json",
      "json5",
      "jsonc",
      "xml",
      "yml",
      "yaml",
      "toml",
      "ini",
      "csv",
      "tsv",
      "js",
      "mjs",
      "cjs",
      "ts",
      "jsx",
      "tsx",
      "mermaid",
      "tex",
      "bib",
      "org",
      "rst"
    ]);
    var KNOWN_BINARY_EXTENSIONS = /* @__PURE__ */ new Set([
      // images
      "png",
      "jpg",
      "jpeg",
      "gif",
      "bmp",
      "webp",
      "avif",
      "tif",
      "tiff",
      "ico",
      "heic",
      "heif",
      "psd",
      "ai",
      "eps",
      "raw",
      "cr2",
      "nef",
      "arw",
      "dng",
      // audio / video
      "mp3",
      "wav",
      "m4a",
      "aac",
      "flac",
      "ogg",
      "oga",
      "opus",
      "aiff",
      "wma",
      "mp4",
      "webm",
      "mov",
      "avi",
      "mkv",
      "flv",
      "wmv",
      "m4v",
      "3gp",
      "mpg",
      "mpeg",
      // documents and archives
      "pdf",
      "doc",
      "docx",
      "xls",
      "xlsx",
      "ppt",
      "pptx",
      "odt",
      "ods",
      "odp",
      "zip",
      "rar",
      "7z",
      "tar",
      "gz",
      "bz2",
      "xz",
      "zst",
      "epub",
      "mobi",
      "azw3",
      // fonts, binaries, databases
      "ttf",
      "otf",
      "woff",
      "woff2",
      "eot",
      "exe",
      "dll",
      "so",
      "dylib",
      "bin",
      "dmg",
      "iso",
      "apk",
      "app",
      "wasm",
      "class",
      "jar",
      "pyc",
      "o",
      "a",
      "db",
      "sqlite",
      "sqlite3",
      "realm",
      "pack",
      "idx"
    ]);
    var BINARY_SNIFF_CHARS = 512;
    var COMPRESSED_JSON_FENCE_RE = /^\s*(?:```|~~~)compressed-json\s*$/m;
    var SWEEP_PATTERNS = [
      /!?\[\[([^[\]|#\n]+)(?:[|#][^[\]\n]*)?\]\]/g,
      /!?\[[^\]\n]*\]\(\s*<([^>\n]+)>[^)]*\)/g,
      /!?\[[^\]\n]*\]\(\s*([^)<>"'\s]+)[^)]*\)/g,
      /(?:src|href|xlink:href|data|data-src|poster|srcset)\s*=\s*["']([^"'>\n]+)["']/gi,
      /url\(\s*["']?([^)"'\n]+?)["']?\s*\)/gi,
      /["']?(?:file|background|banner|cover|image|images|thumbnail|icon|src|path)["']?\s*[:=]\s*["']([^"'\n]+)["']/gi,
      /(?:^|[\s,{[])(?:file|background|banner|cover|image|images|thumbnail|icon|src|path)\s*:\s*([^"'\n,\]}]+)/gim,
      /(?:^|[\s<>"'`(){}[\],;!*|=])([^\s<>"'`(){}[\],;!*|=][^<>"'`(){}[\],;!*|=\n]{0,180}?\.[A-Za-z0-9]{1,10})(?=$|[\s<>"'`(){}[\],;!*|])/g
    ];
    var EXTERNAL_TOKEN_RE = /^(?:[a-z][a-z0-9+.-]*:\/\/|#|\/\/)/i;
    var EXTERNAL_SCHEMES = /* @__PURE__ */ new Set([
      "http",
      "https",
      "data",
      "mailto",
      "tel",
      "file",
      "ftp",
      "ftps",
      "sftp",
      "obsidian",
      "app",
      "capacitor",
      "blob",
      "about",
      "javascript",
      "chrome",
      "zotero",
      "hook",
      "message",
      "callback",
      "shortcuts",
      "x-devonthink-item"
    ]);
    var PLAUSIBLE_EXTENSION_RE = /\.(?=[A-Za-z0-9]{1,10}$)[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*$/;
    var YIELD_EVERY = 50;
    var MAX_SPACED_VARIANTS = 8;
    function yieldToUi() {
      return new Promise((resolve) => setTimeout(resolve, 0));
    }
    function nfc(value) {
      return String(value).normalize("NFC");
    }
    function isExternalToken(token) {
      if (EXTERNAL_TOKEN_RE.test(token)) return true;
      const colon = token.indexOf(":");
      if (colon <= 0) return false;
      return EXTERNAL_SCHEMES.has(token.slice(0, colon).toLowerCase());
    }
    function decodeToken(token) {
      let out = String(token).trim().replace(/^<|>$/g, "").trim();
      if (out === "") return "";
      try {
        out = decodeURIComponent(out);
      } catch (_) {
      }
      return nfc(out.replace(/\\/g, "/").replace(/^(?:\.\/)+/, ""));
    }
    function cleanToken(token) {
      const trimmed = String(token).trim().replace(/^<|>$/g, "").trim();
      if (trimmed === "") return "";
      const bare = trimmed.split("|")[0].split("#")[0].split("?")[0].trim();
      if (bare === "") return "";
      return decodeToken(bare);
    }
    function basenameOf(path) {
      const p = nfc(path);
      const cut = p.lastIndexOf("/");
      return cut === -1 ? p : p.slice(cut + 1);
    }
    function dirnameOf(path) {
      const cut = String(path).lastIndexOf("/");
      return cut === -1 ? "" : path.slice(0, cut);
    }
    function spacedVariants(token) {
      if (!token.includes(" ")) return [token];
      const variants = [token];
      let rest = token;
      while (variants.length < MAX_SPACED_VARIANTS) {
        const cut = rest.indexOf(" ");
        if (cut === -1) break;
        rest = rest.slice(cut + 1);
        if (rest === "") break;
        variants.push(rest);
      }
      return variants;
    }
    function resolveRelative(fromDir, relative) {
      const segments = [];
      const base = relative.startsWith("/") ? [] : String(fromDir || "").split("/");
      for (const segment of base.concat(relative.split("/"))) {
        if (segment === "" || segment === ".") continue;
        if (segment === "..") {
          if (segments.length === 0) return "";
          segments.pop();
          continue;
        }
        segments.push(segment);
      }
      return segments.join("/");
    }
    var ClearAssetsJob2 = class {
      /**
       * @param {import("obsidian").Plugin} plugin
       */
      constructor(plugin) {
        this.plugin = plugin;
        this.app = plugin.app;
        this._cancelGeneration = 0;
        this._cacheResolved = false;
        this._registerCacheGate();
      }
      /**
       * Listen for the one-shot `resolved` event on `metadataCache`. Registered
       * through `Plugin.registerEvent` when available so Obsidian tears it down
       * with the plugin; a bare `on()` is the fallback for a host (or a test
       * double) without it.
       */
      _registerCacheGate() {
        const cache = this.app && this.app.metadataCache;
        if (!cache || typeof cache.on !== "function") return;
        const ref = cache.on("resolved", () => {
          this._cacheResolved = true;
        });
        if (this.plugin && typeof this.plugin.registerEvent === "function") {
          try {
            this.plugin.registerEvent(ref);
          } catch (_) {
          }
        }
      }
      /**
       * Invalidate the current run synchronously. A subsequent run captures the
       * updated generation, so cancelling does not permanently disable the job.
       */
      cancel() {
        this._cancelGeneration += 1;
      }
      /** Token captured at the start of a run and re-checked after every await. */
      _newRunToken() {
        const generation = this._cancelGeneration;
        return {
          generation,
          isCancelled: () => this._cancelGeneration !== generation
        };
      }
      /**
       * True once Obsidian has finished its initial link resolution. A scan run
       * before this point sees a near-empty `resolvedLinks` and would report
       * almost every attachment as unreferenced.
       *
       * @returns {boolean}
       */
      isCacheReady() {
        if (this._cacheResolved) return true;
        const cache = this.app && this.app.metadataCache;
        const links = cache && cache.resolvedLinks;
        if (!links) return false;
        const keys = Object.keys(links).length;
        if (keys === 0) return false;
        const notes = this._markdownFileCount();
        if (keys >= Math.max(1, notes)) {
          this._cacheResolved = true;
          return true;
        }
        return false;
      }
      /** How many notes the vault holds — the files certain to be indexed. */
      _markdownFileCount() {
        const vault = this.app && this.app.vault;
        if (vault && typeof vault.getMarkdownFiles === "function") {
          const files = vault.getMarkdownFiles();
          if (Array.isArray(files)) return files.length;
        }
        return this._allFiles().filter((f) => String(f.extension).toLowerCase() === "md").length;
      }
      /** Every `TFile` in the vault, or `[]` when the vault cannot be listed. */
      _allFiles() {
        const vault = this.app && this.app.vault;
        if (!vault || typeof vault.getFiles !== "function") return [];
        const files = vault.getFiles();
        return Array.isArray(files) ? files : [];
      }
      /**
       * Collect every attachment path the vault references, from all sources:
       * `metadataCache.resolvedLinks`, a recursive frontmatter walk, canvas and
       * base files, and a raw-text sweep for references the Markdown parser does
       * not produce (`<img src>`, `url(...)`, bare frontmatter paths).
       *
       * Fails closed: any file that cannot be read or understood sets `unsafe`
       * and records a reason, and the caller must NOT delete anything from an
       * unsafe result — a file skipped here looks unreferenced precisely because
       * its references were not counted.
       *
       * @returns {Promise<{
       *   referenced: Set<string>,
       *   textOnly: Set<string>,
       *   unresolved: Set<string>,
       *   unsafe: boolean,
       *   reasons: Array<{ kind: string, path: string }>,
       *   cancelled: boolean,
       * }>}
       */
      async gatherReferences() {
        const token = this._newRunToken();
        const result = {
          referenced: /* @__PURE__ */ new Set(),
          textOnly: /* @__PURE__ */ new Set(),
          unresolved: /* @__PURE__ */ new Set(),
          unsafe: false,
          reasons: [],
          cancelled: false
        };
        this._collectFromCache(result);
        if (token.isCancelled()) return { ...result, cancelled: true };
        const files = this._allFiles();
        let processed = 0;
        for (const file of files) {
          if (!this._shouldSweep(file)) continue;
          const outcome = await this._sweepFile(file, result);
          if (token.isCancelled()) return { ...result, cancelled: true };
          if (outcome) {
            result.unsafe = true;
            result.reasons.push(outcome);
            return result;
          }
          processed += 1;
          if (processed % YIELD_EVERY === 0) {
            await yieldToUi();
            if (token.isCancelled()) return { ...result, cancelled: true };
          }
        }
        return result;
      }
      /**
       * Should this file's raw text be scanned for references?
       *
       * Known text formats: yes. Known binary formats: no. Anything else: yes —
       * the unfamiliar extension might be a user script, a config file, or a
       * format that did not exist when this list was written, and each of those
       * can hold the only reference to an attachment.
       */
      _shouldSweep(file) {
        const extension = String(file.extension || "").toLowerCase();
        if (SWEEP_EXTENSIONS.has(extension)) return true;
        return !KNOWN_BINARY_EXTENSIONS.has(extension);
      }
      /**
       * Fold `metadataCache.resolvedLinks` and `unresolvedLinks` into the result.
       *
       * `resolvedLinks` is keyed by EVERY cached file, attachments included, and
       * its inner keys are already vault-absolute paths — so the union of all
       * inner keys is the referenced set. `unresolvedLinks`' inner keys are link
       * TEXTS, not paths, and only feed the flag vocabulary.
       */
      _collectFromCache(result) {
        const cache = this.app && this.app.metadataCache;
        const resolved = cache && cache.resolvedLinks || {};
        for (const targets of Object.values(resolved)) {
          if (!targets) continue;
          for (const target of Object.keys(targets)) result.referenced.add(nfc(target));
        }
        const unresolved = cache && cache.unresolvedLinks || {};
        for (const targets of Object.values(unresolved)) {
          if (!targets) continue;
          for (const text of Object.keys(targets)) {
            const cleaned = cleanToken(text);
            if (cleaned !== "") result.unresolved.add(basenameOf(cleaned).toLowerCase());
          }
        }
      }
      /**
       * Read one text-ish file and add every reference its raw text implies.
       *
       * @returns {Promise<{ kind: string, path: string } | null>} A reason when the
       *     file could not be read or understood — the caller turns that into an
       *     abort. `null` on success.
       */
      async _sweepFile(file, result) {
        const vault = this.app && this.app.vault;
        let text = "";
        try {
          text = typeof vault.cachedRead === "function" ? await vault.cachedRead(file) : await vault.read(file);
        } catch (error) {
          console.error("clear-unused-assets: failed to read", file.path, error);
          return { kind: REASON_READ_FAILED, path: file.path };
        }
        if (typeof text !== "string") return { kind: REASON_READ_FAILED, path: file.path };
        if (text.slice(0, BINARY_SNIFF_CHARS).includes("\0")) return null;
        const extension = String(file.extension).toLowerCase();
        if (extension === "canvas") {
          try {
            this._collectFromCanvas(JSON.parse(text), file, result);
          } catch (error) {
            console.error("clear-unused-assets: failed to parse", file.path, error);
            return { kind: REASON_PARSE_FAILED2, path: file.path };
          }
        } else if (COMPRESSED_JSON_FENCE_RE.test(text)) {
          return { kind: REASON_PARSE_FAILED2, path: file.path };
        }
        this._collectFromText(text, file, result);
        return null;
      }
      /**
       * Walk a parsed canvas. `file` nodes carry the path directly; `group` nodes
       * can carry a `background` image; `text` nodes hold Markdown, which the
       * generic text sweep handles.
       */
      _collectFromCanvas(canvas, sourceFile, result) {
        const nodes = canvas && Array.isArray(canvas.nodes) ? canvas.nodes : [];
        for (const node of nodes) {
          if (!node || typeof node !== "object") continue;
          for (const key of ["file", "background"]) {
            if (typeof node[key] === "string") {
              this._addToken(node[key], sourceFile, result);
            }
          }
        }
      }
      /** Run every sweep pattern over one file's text. */
      _collectFromText(text, sourceFile, result) {
        for (const pattern of SWEEP_PATTERNS) {
          pattern.lastIndex = 0;
          let match;
          while ((match = pattern.exec(text)) !== null) {
            this._addToken(match[1], sourceFile, result);
            const offset = match[1] === void 0 ? -1 : match[0].indexOf(match[1]);
            if (offset >= 0) {
              pattern.lastIndex = match.index + offset + match[1].length;
            }
            if (pattern.lastIndex <= match.index) pattern.lastIndex = match.index + 1;
          }
        }
      }
      /**
       * Resolve one raw token to a vault file and record it.
       *
       * Resolution mirrors how Obsidian itself resolves a link, widest last: the
       * vault-absolute path, the path relative to the source file's folder, then
       * Obsidian's own shortest-path search. Each is tried for both the decorated
       * and the undecorated spelling of the token, because a file may genuinely be
       * named `a#1.png` while `a` is also a real note.
       *
       * EVERY hit is recorded rather than the first: one token can plausibly name
       * two different files (`photo #2.png` the file, versus `photo` + a subpath),
       * and keeping both is the safe reading. A token that resolves to nothing but
       * looks like a filename is remembered by basename, so a candidate with that
       * name is flagged instead of silently deleted.
       */
      _addToken(rawToken, sourceFile, result) {
        const token = cleanToken(rawToken);
        if (token === "" || isExternalToken(token)) return;
        const undecorated = decodeToken(rawToken);
        const tokens = undecorated !== "" && undecorated !== token ? [token, undecorated] : [token];
        const vault = this.app && this.app.vault;
        const cache = this.app && this.app.metadataCache;
        const sourcePath = sourceFile && sourceFile.path;
        let resolved = false;
        for (const attempt of tokens) {
          for (const variant of spacedVariants(attempt)) {
            const candidates = [variant];
            const relative = resolveRelative(dirnameOf(sourcePath || ""), variant);
            if (relative !== "" && relative !== variant) candidates.push(relative);
            for (const candidate of candidates) {
              const normalized = nfc(normalizePath(candidate));
              const entry = vault && typeof vault.getAbstractFileByPath === "function" ? vault.getAbstractFileByPath(normalized) : null;
              if (entry && typeof entry.extension === "string") {
                result.referenced.add(nfc(entry.path));
                resolved = true;
              }
            }
            if (cache && typeof cache.getFirstLinkpathDest === "function") {
              const dest = cache.getFirstLinkpathDest(variant, sourcePath || "");
              if (dest && typeof dest.path === "string") {
                result.referenced.add(nfc(dest.path));
                resolved = true;
              }
            }
            if (resolved) break;
          }
        }
        if (resolved) return;
        this._rememberUnresolved(rawToken, token, result);
      }
      /**
       * Remember an unresolvable token by basename so a candidate with that name is
       * flagged rather than deleted.
       *
       * Records several spellings, because the one that matches a real file's
       * basename is not knowable here: the decoded form (a reference written
       * `my%20photo.jpg` for a file named `my photo.jpg`), the raw form (a file
       * literally named `my%20photo.jpg`, which is what a browser download
       * produces), and — for a spaced token — the suffix after each space, since
       * `- assets/Pasted image 1.png` carries the real basename only in its tail.
       */
      _rememberUnresolved(rawToken, cleaned, result) {
        const forms = /* @__PURE__ */ new Set();
        for (const spelling of [cleaned, String(rawToken).trim()]) {
          if (spelling === "") continue;
          for (const variant of spacedVariants(spelling)) {
            forms.add(basenameOf(variant));
          }
        }
        for (const base of forms) {
          if (base !== "" && PLAUSIBLE_EXTENSION_RE.test(base)) {
            result.textOnly.add(base.toLowerCase());
          }
        }
      }
      /**
       * Diff the reference set against the in-scope attachments.
       *
       * Candidates are plain records keyed by PATH rather than `TFile` handles:
       * the confirm modal waits on a human, and a rename during that wait mutates
       * a `TFile` in place, which would leave the modal displaying one file while
       * holding a reference to another.
       *
       * @param {Awaited<ReturnType<ClearAssetsJob["gatherReferences"]>>} references
       * @param {ReturnType<typeof import("./scope").resolveScope>} scope
       * @returns {{
       *   candidates: Array<{ path: string, extension: string, size: number, flags: string[] }>,
       *   total: number,
       *   suspicious: boolean,
       * }}
       */
      findCandidates(references, scope) {
        const extensions = new Set(scope.extensions.map((e) => String(e).toLowerCase()));
        const inScope = [];
        const basenameCounts = /* @__PURE__ */ new Map();
        for (const file of this._allFiles()) {
          const base = basenameOf(file.path).toLowerCase();
          basenameCounts.set(base, (basenameCounts.get(base) || 0) + 1);
          if (!extensions.has(String(file.extension).toLowerCase())) continue;
          if (!this._isInScope(file.path, scope)) continue;
          inScope.push(file);
        }
        const candidates = [];
        for (const file of inScope) {
          const path = String(file.path);
          const normalized = nfc(path);
          if (references.referenced.has(normalized)) continue;
          const base = basenameOf(normalized).toLowerCase();
          const flags = [];
          if ((basenameCounts.get(base) || 0) > 1) flags.push(FLAG_DUPLICATE_BASENAME);
          if (references.unresolved.has(base)) flags.push(FLAG_UNRESOLVED_LINK);
          if (references.textOnly.has(base)) flags.push(FLAG_TEXT_ONLY_MATCH);
          candidates.push({
            path,
            extension: String(file.extension).toLowerCase(),
            size: file.stat && Number.isFinite(file.stat.size) ? file.stat.size : 0,
            flags
          });
        }
        candidates.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
        const total = inScope.length;
        const suspicious = total >= SUSPICIOUS_MIN_TOTAL && candidates.length / total >= SUSPICIOUS_CANDIDATE_RATIO;
        return { candidates, total, suspicious };
      }
      /**
       * Is this file inside the run's delete scope? Include first, then exclude —
       * excluding wins, which is what makes an excluded folder nested inside a
       * target folder behave as a protected hole.
       */
      _isInScope(path, scope) {
        const included = scope.includeFolders.some((folder) => isUnderFolder(path, folder));
        if (!included) return false;
        return !scope.excludeFolders.some((folder) => isUnderFolder(path, folder));
      }
      /**
       * Scan and diff in one call — the entry point main.js uses.
       *
       * On an aborted run `candidates` is empty: a partial candidate list must not
       * be shown as if it were the answer. Everything the abort message needs is
       * therefore carried on `abortReason` itself.
       *
       * @param {ReturnType<typeof import("./scope").resolveScope>} scope
       * @returns {Promise<{
       *   candidates: Array<{ path: string, extension: string, size: number, flags: string[] }>,
       *   total: number,
       *   aborted: boolean,
       *   abortReason: {
       *     kind: string,
       *     path?: string,
       *     candidates?: number,
       *     total?: number,
       *   } | null,
       *   cancelled: boolean,
       * }>}
       */
      async run(scope) {
        const token = this._newRunToken();
        const empty = {
          candidates: [],
          total: 0,
          aborted: false,
          abortReason: null,
          cancelled: false
        };
        const before = this._vaultFingerprint();
        const references = await this.gatherReferences();
        if (token.isCancelled() || references.cancelled) return { ...empty, cancelled: true };
        if (references.unsafe) {
          return { ...empty, aborted: true, abortReason: references.reasons[0] };
        }
        if (this._vaultFingerprint() !== before) {
          return {
            ...empty,
            aborted: true,
            abortReason: { kind: REASON_VAULT_CHANGED2, path: "" }
          };
        }
        const { candidates, total, suspicious } = this.findCandidates(references, scope);
        if (token.isCancelled()) return { ...empty, cancelled: true };
        if (suspicious) {
          return {
            ...empty,
            total,
            aborted: true,
            abortReason: {
              kind: REASON_SUSPICIOUS2,
              path: "",
              candidates: candidates.length,
              total
            }
          };
        }
        return { candidates, total, aborted: false, abortReason: null, cancelled: false };
      }
      /**
       * A cheap value that changes whenever the set of files, their sizes, or
       * their mtimes change. Compared before and after a scan to detect concurrent
       * edits.
       *
       * A sum would collide on an add+delete pair or on two offsetting mtime
       * changes, so this folds every path in as well — the point is to be hard to
       * fool by accident, since a missed change means the reference set mixes
       * pre- and post-edit state.
       */
      _vaultFingerprint() {
        let hash = 2166136261;
        let count = 0;
        for (const file of this._allFiles()) {
          count += 1;
          const stat = file.stat || {};
          const record = `${file.path}\0${stat.mtime || 0}\0${stat.size || 0}`;
          for (let i = 0; i < record.length; i++) {
            hash ^= record.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
          }
        }
        return `${count}:${(hash >>> 0).toString(16)}`;
      }
      /**
       * Delete the paths the user confirmed.
       *
       * Re-verifies before deleting rather than trusting the snapshot: the
       * confirm modal can sit open for minutes, during which Sync can deliver a
       * note that references a candidate. Anything that became referenced, or
       * that no longer exists, is reported in `kept` instead of deleted.
       *
       * @param {string[]} paths Vault-absolute paths, as shown in the modal.
       * @param {{
       *   destination: string,
       *   onProgress?: (progress: { current: number, total: number, path: string }) => void,
       * }} options
       * @returns {Promise<{
       *   deleted: string[],
       *   kept: Array<{ path: string, reason: string }>,
       *   failed: Array<{ path: string, error: string }>,
       *   destinationUsed: string,
       *   cancelled: boolean,
       * }>}
       */
      async deleteSelected(paths, options) {
        const token = this._newRunToken();
        const destination = options && options.destination || ".trash";
        const onProgress = options && options.onProgress || (() => {
        });
        const result = {
          deleted: [],
          kept: [],
          failed: [],
          destinationUsed: destination,
          cancelled: false
        };
        const wanted = Array.isArray(paths) ? paths : [];
        if (wanted.length === 0) return result;
        const before = this._vaultFingerprint();
        const references = await this.gatherReferences();
        if (token.isCancelled() || references.cancelled) {
          return { ...result, cancelled: true };
        }
        if (references.unsafe) {
          return {
            ...result,
            kept: wanted.map((path) => ({ path, reason: "verify-failed" }))
          };
        }
        if (this._vaultFingerprint() !== before) {
          return {
            ...result,
            kept: wanted.map((path) => ({ path, reason: "vault-changed" }))
          };
        }
        const vault = this.app && this.app.vault;
        let index = 0;
        for (const path of wanted) {
          index += 1;
          if (token.isCancelled()) return { ...result, cancelled: true };
          const normalized = nfc(path);
          if (references.referenced.has(normalized)) {
            result.kept.push({ path, reason: "now-referenced" });
            continue;
          }
          const entry = vault && typeof vault.getAbstractFileByPath === "function" ? vault.getAbstractFileByPath(path) : null;
          if (!entry || typeof entry.extension !== "string") {
            result.kept.push({ path, reason: "missing" });
            continue;
          }
          onProgress({ current: index, total: wanted.length, path });
          try {
            const used = await this._deleteOne(entry, destination);
            result.destinationUsed = used;
            result.deleted.push(path);
          } catch (error) {
            console.error("clear-unused-assets: failed to delete", path, error);
            result.failed.push({
              path,
              error: error instanceof Error ? error.message : String(error)
            });
          }
          if (index % YIELD_EVERY === 0) {
            await yieldToUi();
            if (token.isCancelled()) return { ...result, cancelled: true };
          }
        }
        return result;
      }
      /**
       * Send one file to the configured destination.
       *
       * `vault.trash(file, true)` already falls back to the vault-local `.trash`
       * when the OS trash is unavailable, so a returned `"system-trash"` means
       * "asked for the system trash", not "it definitely went there" — that
       * fallback is invisible to plugins. The fallback this DOES report is the
       * `trashFile` one, which is ours to see.
       *
       * @returns {Promise<string>} The destination actually used.
       */
      async _deleteOne(file, destination) {
        const vault = this.app.vault;
        if (destination === "permanent") {
          await vault.delete(file);
          return "permanent";
        }
        if (destination === "system-trash") {
          await vault.trash(file, true);
          return "system-trash";
        }
        if (destination === ".trash") {
          await vault.trash(file, false);
          return ".trash";
        }
        const fileManager = this.app.fileManager;
        if (fileManager && typeof fileManager.trashFile === "function") {
          await fileManager.trashFile(file);
          return "obsidian-setting";
        }
        await vault.trash(file, false);
        return ".trash";
      }
    };
    module2.exports = {
      ClearAssetsJob: ClearAssetsJob2,
      REASON_READ_FAILED,
      REASON_PARSE_FAILED: REASON_PARSE_FAILED2,
      REASON_VAULT_CHANGED: REASON_VAULT_CHANGED2,
      REASON_SUSPICIOUS: REASON_SUSPICIOUS2,
      FLAG_DUPLICATE_BASENAME,
      FLAG_TEXT_ONLY_MATCH,
      FLAG_UNRESOLVED_LINK,
      SUSPICIOUS_CANDIDATE_RATIO,
      SUSPICIOUS_MIN_TOTAL,
      SWEEP_EXTENSIONS,
      cleanToken,
      decodeToken,
      resolveRelative
    };
  }
});

// src/confirmWindow.js
var require_confirmWindow = __commonJS({
  "src/confirmWindow.js"(exports2, module2) {
    "use strict";
    var { ButtonComponent, Modal } = require("obsidian");
    var { formatTemplate: formatTemplate2 } = require_settings();
    var MAX_RENDERED_ROWS = 2e3;
    var ConfirmDeleteModal = class extends Modal {
      /**
       * @param {import("obsidian").App} app
       * @param {{
       *   candidates: Array<{ path: string, flags: string[] }>,
       *   uiText: { settingsText: Record<string, string> },
       *   destination: string,
       *   onResolve: (paths: string[] | null) => void,
       * }} options
       */
      constructor(app, options) {
        super(app);
        this.candidates = options.candidates || [];
        this.uiText = options.uiText;
        this.destination = options.destination;
        this.onResolve = options.onResolve || (() => {
        });
        this.shown = this.candidates.slice(0, MAX_RENDERED_ROWS);
        this.selected = new Set(
          this.shown.filter((candidate) => !candidate.flags || candidate.flags.length === 0).map((candidate) => candidate.path)
        );
        this.confirmed = false;
        this._resolved = false;
        this._rows = [];
        this._deleteButton = null;
      }
      onOpen() {
        const text = this.uiText.settingsText;
        this.modalEl.addClass("mod-scrollable-content");
        this.titleEl.setText(text.modalTitle);
        const { contentEl } = this;
        contentEl.createEl("p", {
          text: formatTemplate2(text.modalSummary, { total: this.candidates.length })
        });
        const flaggedCount = this.candidates.filter(
          (candidate) => candidate.flags && candidate.flags.length > 0
        ).length;
        if (flaggedCount > 0) {
          contentEl.createEl("p", {
            text: formatTemplate2(text.modalFlaggedHint, { count: flaggedCount }),
            cls: "clear-unused-assets-flagged-hint"
          });
        }
        const destinationEl = contentEl.createEl("p", {
          text: this._destinationText(text),
          cls: "clear-unused-assets-destination"
        });
        if (this.destination === "permanent") {
          destinationEl.style.color = "var(--text-error)";
        }
        this._renderBulkButtons(text, contentEl);
        this._renderList(contentEl);
        this._renderFooter(text);
        this._syncDeleteButton(text);
      }
      onClose() {
        this.contentEl.empty();
        if (this._resolved) return;
        this._resolved = true;
        this.onResolve(this.confirmed ? [...this.selected] : null);
      }
      _destinationText(text) {
        if (this.destination === "permanent") return text.modalDestinationPermanent;
        if (this.destination === "system-trash") return text.modalDestinationSystemTrash;
        if (this.destination === ".trash") return text.modalDestinationTrash;
        return text.modalDestinationObsidianSetting;
      }
      _renderBulkButtons(text, contentEl) {
        const barEl = contentEl.createDiv("clear-unused-assets-bulk");
        barEl.style.display = "flex";
        barEl.style.gap = "0.5em";
        barEl.style.marginBottom = "0.75em";
        new ButtonComponent(barEl).setButtonText(text.modalSelectAll).onClick(() => {
          for (const candidate of this.shown) this.selected.add(candidate.path);
          this._syncRows();
          this._syncDeleteButton(text);
        });
        new ButtonComponent(barEl).setButtonText(text.modalSelectNone).onClick(() => {
          this.selected.clear();
          this._syncRows();
          this._syncDeleteButton(text);
        });
      }
      _renderList(contentEl) {
        const text = this.uiText.settingsText;
        const listEl = contentEl.createDiv("clear-unused-assets-list");
        listEl.style.maxHeight = "50vh";
        listEl.style.overflow = "auto";
        listEl.style.border = "1px solid var(--background-modifier-border)";
        listEl.style.borderRadius = "6px";
        listEl.style.padding = "0.4em 0.6em";
        const shown = this.shown;
        for (const candidate of shown) {
          const rowEl = listEl.createDiv("clear-unused-assets-row");
          rowEl.style.display = "flex";
          rowEl.style.alignItems = "center";
          rowEl.style.gap = "0.5em";
          const checkboxEl = rowEl.createEl("input", { type: "checkbox" });
          checkboxEl.checked = this.selected.has(candidate.path);
          checkboxEl.setAttribute("aria-label", candidate.path);
          checkboxEl.addEventListener("change", () => {
            if (checkboxEl.checked) this.selected.add(candidate.path);
            else this.selected.delete(candidate.path);
            this._syncDeleteButton(text);
          });
          const pathEl = rowEl.createDiv({
            text: candidate.path,
            cls: "clear-unused-assets-path"
          });
          pathEl.style.overflowWrap = "anywhere";
          if (candidate.flags && candidate.flags.length > 0) {
            const flagEl = rowEl.createDiv({
              text: candidate.flags.join(", "),
              cls: "clear-unused-assets-flags"
            });
            flagEl.style.marginLeft = "auto";
            flagEl.style.color = "var(--text-muted)";
            flagEl.style.fontSize = "var(--font-ui-smaller)";
          }
          this._rows.push({ path: candidate.path, checkboxEl });
        }
        if (this.candidates.length > shown.length) {
          listEl.createDiv({
            text: formatTemplate2(text.modalTruncated, {
              count: this.candidates.length - shown.length
            }),
            cls: "clear-unused-assets-truncated"
          });
        }
      }
      _renderFooter(text) {
        const footerEl = this.modalEl.createDiv("modal-button-container");
        this._deleteButton = new ButtonComponent(footerEl).setWarning().onClick(() => {
          if (this.selected.size === 0) return;
          this.confirmed = true;
          this.close();
        });
        new ButtonComponent(footerEl).setButtonText(text.modalCancelButton).onClick(() => this.close());
      }
      _syncRows() {
        for (const row of this._rows) {
          row.checkboxEl.checked = this.selected.has(row.path);
        }
      }
      _syncDeleteButton(text) {
        if (!this._deleteButton) return;
        this._deleteButton.setButtonText(formatTemplate2(text.modalDeleteButton, { count: this.selected.size })).setDisabled(this.selected.size === 0);
      }
    };
    function confirmDeletion2(app, options) {
      const onModal = options && options.onModal || (() => {
      });
      return new Promise((resolve) => {
        const modal = new ConfirmDeleteModal(app, {
          ...options,
          onResolve: (paths) => {
            onModal(null);
            resolve(paths);
          }
        });
        onModal(modal);
        modal.open();
      });
    }
    module2.exports = {
      confirmDeletion: confirmDeletion2,
      ConfirmDeleteModal,
      MAX_RENDERED_ROWS
    };
  }
});

// src/main.js
var { Notice, Plugin, setTooltip } = require("obsidian");
var {
  LANGUAGE_OPTIONS,
  ClearAssetsSettings,
  ClearAssetsSettingTab,
  defaultSettings,
  formatTemplate,
  localizedError
} = require_settings();
var { resolveScope } = require_scope();
var {
  ClearAssetsJob,
  REASON_PARSE_FAILED,
  REASON_SUSPICIOUS,
  REASON_VAULT_CHANGED
} = require_clear();
var { confirmDeletion } = require_confirmWindow();
var PLUGIN_VERSION = "0.1.0";
var CLEAR_COMMAND_ID = "clear-unused-assets";
var RIBBON_ICON_ID = "image-file";
var NOTICE_DURATION_MS = 4e3;
var ClearUnusedAssetsPlugin = class extends Plugin {
  constructor(...args) {
    super(...args);
    this.settings = null;
    this.settingsStore = null;
    this.settingsError = null;
    this.clearJob = null;
    this.clearCommand = null;
    this.ribbonIconEl = null;
    this.confirmModal = null;
    this.clearing = false;
    this.__clearUnusedAssetsUnloaded = false;
    this._lifecycleGeneration = 0;
    this._settingTabs = /* @__PURE__ */ new Set();
    this.clearAssets = () => {
      void this.clearUnusedAssets();
    };
  }
  async onload() {
    this.__clearUnusedAssetsUnloaded = false;
    this._lifecycleGeneration += 1;
    this.settingsStore = new ClearAssetsSettings(this, () => {
      this.settings = this.settingsStore.value;
      this.settingsError = this.settingsStore.loadError;
      this.refreshLocalizedEntryLabels();
    });
    await this.loadSettings();
    this.clearJob = new ClearAssetsJob(this);
    this.clearCommand = this.addCommand({
      id: CLEAR_COMMAND_ID,
      name: this.uiText.commandName,
      callback: this.clearAssets
    });
    this.ribbonIconEl = this.addRibbonIcon(
      RIBBON_ICON_ID,
      this.uiText.ribbonTitle,
      this.clearAssets
    );
    if (this.ribbonIconEl && typeof setTooltip === "function") {
      setTooltip(this.ribbonIconEl, this.uiText.ribbonTitle);
    }
    const settingTab = new ClearAssetsSettingTab(this.app, this.settingsStore);
    this._settingTabs.add(settingTab);
    this.addSettingTab(settingTab);
    console.log(`clear-unused-assets ${PLUGIN_VERSION} loaded`);
  }
  onunload() {
    if (this.__clearUnusedAssetsUnloaded) return;
    this.__clearUnusedAssetsUnloaded = true;
    this._lifecycleGeneration += 1;
    this.clearing = false;
    for (const tab of this._settingTabs) {
      if (tab && typeof tab.dispose === "function") tab.dispose();
    }
    if (this.__clearUnusedAssetsSettingTabs instanceof Set) {
      for (const tab of this.__clearUnusedAssetsSettingTabs) {
        if (tab && typeof tab.dispose === "function") tab.dispose();
      }
    }
    if (this.confirmModal && typeof this.confirmModal.close === "function") {
      try {
        this.confirmModal.close();
      } catch (error) {
        console.error("clear-unused-assets: failed to close the confirm modal", error);
      }
    }
    this.confirmModal = null;
    const job = this.clearJob;
    if (job && typeof job.cancel === "function") job.cancel();
    this.clearJob = null;
    this.clearCommand = null;
    this.ribbonIconEl = null;
  }
  get uiText() {
    return this.settingsStore ? this.settingsStore.uiText : LANGUAGE_OPTIONS[0];
  }
  /**
   * Read settings, tolerating a broken `data.json`. Unlike the sibling plugin
   * this does not rethrow: the plugin has to finish loading so the user can
   * reach the settings page and repair the file. Both entry points refuse to
   * run while {@link settingsError} is set.
   */
  async loadSettings() {
    try {
      this.settingsError = null;
      this.settings = await this.settingsStore.load();
    } catch (error) {
      this.settingsError = error;
      this.settings = this.settingsStore.value || defaultSettings();
      console.error("clear-unused-assets: failed to load settings", error);
      new Notice(this._prefixed(error), NOTICE_DURATION_MS);
    }
    return this.settings;
  }
  /**
   * Localised errors already begin with `clear-unused-assets:` /
   * `clear-unused-assets：`; re-prefixing one would read
   * "clear-unused-assets: clear-unused-assets: …". Anything else — a stray
   * runtime exception with no locale context — gets the prefix so the user
   * can tell which plugin raised it.
   */
  _prefixed(error) {
    const raw = error instanceof Error ? error.message : String(error);
    return /^clear-unused-assets[:：]/.test(raw) ? raw : `clear-unused-assets: ${raw}`;
  }
  refreshLocalizedEntryLabels() {
    if (this.__clearUnusedAssetsUnloaded) return;
    if (this.clearCommand) {
      if (typeof this.removeCommand === "function") {
        this.removeCommand(CLEAR_COMMAND_ID);
        this.clearCommand = this.addCommand({
          id: CLEAR_COMMAND_ID,
          name: this.uiText.commandName,
          callback: this.clearAssets
        });
      } else {
        this.clearCommand.name = this.uiText.commandName;
      }
    }
    if (this.ribbonIconEl) {
      if (typeof setTooltip === "function") {
        setTooltip(this.ribbonIconEl, this.uiText.ribbonTitle);
      }
      this.ribbonIconEl.setAttribute("aria-label", this.uiText.ribbonTitle);
    }
  }
  /**
   * The one entry point behind both the command and the ribbon icon.
   *
   * `this.clearing` spans scan → confirm → delete as a single operation:
   * re-entering while a modal is open would produce two modals over the same
   * candidate list and two delete passes, the second failing on files the
   * first already removed.
   */
  async clearUnusedAssets() {
    if (this.__clearUnusedAssetsUnloaded || this.clearing) return;
    if (this.settingsError || this.settingsStore && this.settingsStore.broken) {
      new Notice(localizedError(this.uiText, "settingsUnusable"), NOTICE_DURATION_MS);
      return;
    }
    const job = this.clearJob;
    if (!job) return;
    this.clearing = true;
    const lifecycleGeneration = this._lifecycleGeneration;
    try {
      const scope = resolveScope(this.settings, this.app.vault);
      if (!scope.ok) {
        const message = scope.errors.map((problem) => localizedError(this.uiText, problem.key, problem.params)).join("\n");
        new Notice(message, NOTICE_DURATION_MS);
        return;
      }
      if (typeof job.isCacheReady === "function" && !job.isCacheReady()) {
        new Notice(localizedError(this.uiText, "cacheNotReady"), NOTICE_DURATION_MS);
        return;
      }
      new Notice(this.uiText.notice.start, NOTICE_DURATION_MS);
      const result = await job.run(scope);
      if (this._isStale(lifecycleGeneration) || result.cancelled) return;
      if (result.aborted) {
        new Notice(this._abortMessage(result), NOTICE_DURATION_MS);
        return;
      }
      if (result.candidates.length === 0) {
        new Notice(this.uiText.notice.nothing, NOTICE_DURATION_MS);
        return;
      }
      const selected = await this._selectForDeletion(result.candidates);
      if (this._isStale(lifecycleGeneration)) return;
      if (selected === null || selected.length === 0) {
        new Notice(this.uiText.notice.cancelled, NOTICE_DURATION_MS);
        return;
      }
      const deletion = await job.deleteSelected(selected, {
        destination: this.settings.deleteDestination
      });
      const silent = this._isStale(lifecycleGeneration) || deletion.cancelled;
      this._reportDeletion(deletion, silent);
    } catch (error) {
      if (this._isStale(lifecycleGeneration)) return;
      console.error("clear-unused-assets: clear failed", error);
      new Notice(this._prefixed(error), NOTICE_DURATION_MS);
    } finally {
      this.clearing = false;
    }
  }
  /** True once this run's side effects must be suppressed. */
  _isStale(lifecycleGeneration) {
    return this.__clearUnusedAssetsUnloaded || lifecycleGeneration !== this._lifecycleGeneration;
  }
  /**
   * Turn a fail-closed scan into the localized reason it refused. Every abort
   * names the file responsible so the user can inspect it rather than being
   * told only that something went wrong.
   */
  _abortMessage(result) {
    const reason = result.abortReason;
    if (reason && reason.kind === REASON_VAULT_CHANGED) {
      return localizedError(this.uiText, "scanVaultChanged");
    }
    if (reason && reason.kind === REASON_PARSE_FAILED) {
      return localizedError(this.uiText, "scanParseFailed", { path: reason.path });
    }
    if (reason && reason.kind === REASON_SUSPICIOUS) {
      return localizedError(this.uiText, "scanSuspicious", {
        candidates: reason.candidates,
        total: reason.total
      });
    }
    return localizedError(this.uiText, "scanReadFailed", {
      path: reason && reason.path || "?"
    });
  }
  /**
   * Ask the user which candidates may go, or return all of them when
   * confirmation is off. Returns `null` when the user cancelled.
   *
   * @param {Array<{ path: string, flags: string[] }>} candidates
   * @returns {Promise<string[] | null>}
   */
  async _selectForDeletion(candidates) {
    if (!this.settings.confirmBeforeDelete) {
      return candidates.map((candidate) => candidate.path);
    }
    return confirmDeletion(this.app, {
      candidates,
      uiText: this.uiText,
      destination: this.settings.deleteDestination,
      onModal: (modal) => {
        this.confirmModal = modal;
      }
    });
  }
  /**
   * One Notice with the counts; the full path lists go to the console, which
   * keeps the Notice readable while still leaving an auditable record of a
   * destructive operation.
   *
   * @param {{ deleted: string[], kept: object[], failed: object[], destinationUsed: string }} deletion
   * @param {boolean} [silent] Suppress the Notice (run went stale) but still
   *     log: files already deleted must be recorded regardless.
   */
  _reportDeletion(deletion, silent) {
    console.log(
      "clear-unused-assets: deleted",
      deletion.deleted,
      "destination:",
      deletion.destinationUsed
    );
    if (deletion.kept.length > 0) {
      console.log("clear-unused-assets: kept", deletion.kept);
    }
    if (deletion.failed.length > 0) {
      console.error("clear-unused-assets: failed to delete", deletion.failed);
    }
    if (silent) return;
    const message = formatTemplate(this.uiText.notice.deleted, {
      deleted: deletion.deleted.length,
      kept: deletion.kept.length,
      failed: deletion.failed.length
    });
    const fellBack = deletion.destinationUsed && deletion.destinationUsed !== this.settings.deleteDestination;
    const suffix = fellBack ? `
${formatTemplate(this.uiText.notice.destinationFallback, {
      requested: this.settings.deleteDestination,
      used: deletion.destinationUsed
    })}` : "";
    new Notice(`${message}${suffix}`, NOTICE_DURATION_MS);
  }
};
module.exports = ClearUnusedAssetsPlugin;
module.exports.ClearUnusedAssetsPlugin = ClearUnusedAssetsPlugin;

/* nosourcemap */