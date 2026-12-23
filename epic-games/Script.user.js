// ==UserScript==
// @name         Ekko Epic Games Age Gate Filler
// @namespace    https://github.com/YiFanChen99/WebHelpers
// @version      1.0.0
// @description  On the Epic Games Store, fill in the birth date asked before a game page and continue
// @author       YiFanChen99
// @match        https://store.epicgames.com/*
// @grant        none
// @icon         https://store.epicgames.com/favicon.ico
// @downloadURL  https://raw.githubusercontent.com/YiFanChen99/WebHelpers/dist/epic-games/Script.user.js
// ==/UserScript==

"use strict";
(() => {
  // src/ageGate.ts
  var birthDate = { year: 1988, month: 5, day: 5 };
  var ageGateSelector = '[data-testid="content-gate"]';
  var defaultTimeoutMilliseconds = 3e3;
  var pollMilliseconds = 50;
  async function fillAgeGate(gate, timeoutMilliseconds = defaultTimeoutMilliseconds) {
    const comboboxes = [...gate.querySelectorAll('[role="combobox"]')];
    if (comboboxes.length !== 3) {
      return false;
    }
    for (const combobox of comboboxes) {
      combobox.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }));
      const options = await waitFor(() => openOptions(gate.ownerDocument), timeoutMilliseconds);
      const option = options && pickOption(options);
      if (!option) {
        return false;
      }
      option.click();
      if (!await waitFor(() => openOptions(gate.ownerDocument) ? void 0 : true, timeoutMilliseconds)) {
        return false;
      }
    }
    const continueButton = await waitFor(() => enabledContinueButton(gate), timeoutMilliseconds);
    if (!continueButton) {
      return false;
    }
    continueButton.click();
    return true;
  }
  function openOptions(document2) {
    const options = [...document2.querySelectorAll('[role="listbox"] [role="option"]')];
    return options.length ? options : void 0;
  }
  function pickOption(options) {
    const values = options.map((option) => Number(option.textContent?.trim()));
    const wanted = Math.max(...values) > 31 ? birthDate.year : options.length === 12 ? birthDate.month : birthDate.day;
    return options[values.indexOf(wanted)];
  }
  function enabledContinueButton(gate) {
    const button = gate.querySelector("button");
    return button && !button.disabled ? button : void 0;
  }
  async function waitFor(find, timeoutMilliseconds) {
    const deadline = Date.now() + timeoutMilliseconds;
    for (; ; ) {
      const found = find();
      if (found !== void 0 || Date.now() >= deadline) {
        return found;
      }
      await new Promise((resolve) => setTimeout(resolve, pollMilliseconds));
    }
  }

  // src/main.ts
  var filledGates = /* @__PURE__ */ new WeakSet();
  function fillNewAgeGate() {
    const gate = document.querySelector(ageGateSelector);
    if (gate && !filledGates.has(gate)) {
      filledGates.add(gate);
      void fillAgeGate(gate);
    }
  }
  fillNewAgeGate();
  new MutationObserver(fillNewAgeGate).observe(document.body, { childList: true, subtree: true });
})();
