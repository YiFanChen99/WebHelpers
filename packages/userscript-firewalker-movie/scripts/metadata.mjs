/**
 * Single source of truth for the userscript metadata block.
 *
 * `@updateURL` is intentionally omitted: when absent, Tampermonkey falls back to
 * `@downloadURL` for update checks, so there is no second file to keep in sync.
 *
 * `version`, `description` and `author` are read from package.json so they cannot drift.
 * `name` stays separate: package.json holds the npm slug, this holds the display name.
 */

import pkg from '../package.json' with { type: 'json' };

/**
 * The same files as Pages, on the `dist` branch (see pages.yml). Installing and downloading from here
 * lets Tampermonkey link the script to this repo; from github.io it links a nonexistent repo.
 */
const distBaseUrl = 'https://raw.githubusercontent.com/YiFanChen99/WebHelpers/dist/firewalker-movie';

/** Repeated keys (`match`, `grant`) are expressed as arrays. */
export const metadata = {
    name: 'Ekko Firewalker Movie Copier',
    namespace: 'https://github.com/YiFanChen99/WebHelpers',
    version: pkg.version,
    description: pkg.description,
    author: pkg.author,
    // Post pages are /<year>/<month>/<slug>.html; main.ts skips any other page this still matches.
    match: ['https://firewalker-movie.blogspot.com/*/*/*.html*'],
    grant: ['GM_setClipboard'],
    icon: 'https://firewalker-movie.blogspot.com/favicon.ico',
    downloadURL: `${distBaseUrl}/Script.user.js`,
};

/**
 * @returns {string} The `// ==UserScript== ... // ==/UserScript==` block.
 */
export function buildBanner() {
    const entries = Object.entries(metadata).flatMap(([key, value]) =>
        (Array.isArray(value) ? value : [value]).map(item => [key, item])
    );
    const keyWidth = Math.max(...entries.map(([key]) => key.length));

    const lines = entries.map(
        ([key, value]) => `// @${key.padEnd(keyWidth)}  ${value}`
    );
    return ['// ==UserScript==', ...lines, '// ==/UserScript==', ''].join('\n');
}
