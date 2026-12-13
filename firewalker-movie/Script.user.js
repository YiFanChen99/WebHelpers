// ==UserScript==
// @name         Ekko Firewalker Movie Copier
// @namespace    https://github.com/YiFanChen99/WebHelpers
// @version      1.0.1
// @description  On a film review post of firewalker-movie.blogspot.com, add a button that copies the film's title, other titles, year and summary as one row of Google Sheet cells
// @author       YiFanChen99
// @match        https://firewalker-movie.blogspot.com/*/*/*.html*
// @grant        GM_setClipboard
// @icon         https://firewalker-movie.blogspot.com/favicon.ico
// @downloadURL  https://raw.githubusercontent.com/YiFanChen99/WebHelpers/dist/firewalker-movie/Script.user.js
// ==/UserScript==

"use strict";
(() => {
  // src/sheetRow.ts
  var otherTitlePattern = /^.+文片名$/;
  function readSheetRow(root) {
    const info = readInfo(root.querySelector(".post-body"));
    const titles = [info.get("英文片名"), ...[...info.keys()].filter(isOtherTitle).map((label2) => info.get(label2))];
    const country = info.get("國家");
    const summary = [country ? `${country}片` : void 0, info.get("一言以蔽之")];
    return [
      readFilmName(root.querySelector(".post-title")),
      joinPresent(titles, " / "),
      toHalfWidthDigits(info.get("年份") ?? ""),
      "",
      "",
      joinPresent(summary, "，")
    ].map(toCell);
  }
  function toTabSeparated(cells) {
    return cells.join("	");
  }
  function isOtherTitle(label2) {
    return otherTitlePattern.test(label2) && label2 !== "英文片名" && label2 !== "中文片名";
  }
  function readFilmName(postTitle) {
    if (!postTitle) {
      return "";
    }
    const clone = postTitle.cloneNode(true);
    clone.querySelectorAll("button").forEach((button) => button.remove());
    const title = clone.textContent.trim();
    return /《(.+?)》/.exec(title)?.[1] ?? title;
  }
  function readInfo(postBody) {
    const info = /* @__PURE__ */ new Map();
    if (!postBody) {
      return info;
    }
    const pairPattern = /(?:^|\s)([^\s：]+)：(.*?)(?=\s+[^\s：]+：|$)/g;
    for (const line of readLines(postBody)) {
      for (const [, label2 = "", value = ""] of line.matchAll(pairPattern)) {
        if (!info.has(label2)) {
          info.set(label2, value.trim());
        }
      }
    }
    return info;
  }
  function readLines(element) {
    const clone = element.cloneNode(true);
    const document2 = element.ownerDocument;
    clone.querySelectorAll("br").forEach((br) => br.replaceWith(document2.createTextNode("\n")));
    clone.querySelectorAll("div, p, hr, table, tr, td, li, h1, h2, h3, h4, h5, h6").forEach((block) => {
      block.before(document2.createTextNode("\n"));
      block.after(document2.createTextNode("\n"));
    });
    return clone.textContent.split("\n").map((line) => line.trim()).filter(Boolean);
  }
  function joinPresent(parts, separator) {
    return parts.filter(Boolean).join(separator);
  }
  function toHalfWidthDigits(text) {
    return text.replace(/[０-９]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 65248));
  }
  function toCell(value) {
    return value.replace(/[\t\r\n]+/g, " ").trim();
  }

  // src/copyButton.ts
  var label = "快速複製";
  var copiedLabel = "已複製";
  var copiedLabelMilliseconds = 2e3;
  function addCopyButton(document2, copy) {
    const postTitle = document2.querySelector(".post-title");
    if (!postTitle) {
      return;
    }
    const button = document2.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.style.cssText = "margin-left: 0.5em; font-size: small; vertical-align: middle; cursor: pointer;";
    let restore;
    button.addEventListener("click", () => {
      copy(toTabSeparated(readSheetRow(document2)));
      button.textContent = copiedLabel;
      clearTimeout(restore);
      restore = setTimeout(() => {
        button.textContent = label;
      }, copiedLabelMilliseconds);
    });
    postTitle.append(button);
  }

  // src/main.ts
  var postPathPattern = /^\/\d{4}\/\d{2}\/[^/]+\.html$/;
  if (postPathPattern.test(location.pathname)) {
    addCopyButton(document, (text) => GM_setClipboard(text, "text"));
  }
})();
