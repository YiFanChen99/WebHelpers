/**
 * Read a film review post of firewalker-movie.blogspot.com into one row of Google Sheet cells.
 *
 * The post starts with a block of `label：value` lines separated by `<br>`, e.g.
 *
 *   英文片名：Snowfall / White Blast
 *   韓文片名：폭설
 *   國家：韓國
 *   片長：８９分鐘 年份：２０２６
 *   一言以蔽之：場面不大但故事有趣。
 *
 * where one line may hold two pairs separated by whitespace (片長 and 年份 above, which the post
 * separates by a full-width space, U+3000).
 */

/** Labels of titles in other languages that go with the English title, e.g. 韓文片名; see {@link isOtherTitle}. */
const otherTitlePattern = /^.+文片名$/;

/**
 * The cells of the post's row, in the sheet's column order:
 *  1. the film's name, from the post title's first 《》 (the whole post title without one)
 *  2. 英文片名 then every other x文片名 but 中文片名, in page order, joined by ` / `
 *  3. 年份, in half-width digits
 *  4. blank
 *  5. blank
 *  6. `{國家}片，{一言以蔽之}`
 *
 * A missing value leaves its cell, or its part of the cell, blank.
 */
export function readSheetRow(root: ParentNode): string[] {
    const info = readInfo(root.querySelector('.post-body'));
    const titles = [info.get('英文片名'), ...[...info.keys()].filter(isOtherTitle).map(label => info.get(label))];
    const country = info.get('國家');
    const summary = [country ? `${country}片` : undefined, info.get('一言以蔽之')];

    return [
        readFilmName(root.querySelector('.post-title')),
        joinPresent(titles, ' / '),
        toHalfWidthDigits(info.get('年份') ?? ''),
        '',
        '',
        joinPresent(summary, '，'),
    ].map(toCell);
}

/** Tab-separated cells, which Google Sheets pastes across a row. */
export function toTabSeparated(cells: string[]): string {
    return cells.join('\t');
}

function isOtherTitle(label: string): boolean {
    return otherTitlePattern.test(label) && label !== '英文片名' && label !== '中文片名';
}

function readFilmName(postTitle: Element | null): string {
    if (!postTitle) {
        return '';
    }
    // Leave out what this script adds to the title, the copy button.
    const clone = postTitle.cloneNode(true) as Element;
    clone.querySelectorAll('button').forEach(button => button.remove());
    const title = clone.textContent.trim();
    return /《(.+?)》/.exec(title)?.[1] ?? title;
}

/** Each label's first value in the post body, in page order. */
function readInfo(postBody: Element | null): Map<string, string> {
    const info = new Map<string, string>();
    if (!postBody) {
        return info;
    }
    // A label starts a line or follows whitespace (U+3000 included), and its value runs to the next label or the line's end.
    const pairPattern = /(?:^|\s)([^\s：]+)：(.*?)(?=\s+[^\s：]+：|$)/g;
    for (const line of readLines(postBody)) {
        for (const [, label = '', value = ''] of line.matchAll(pairPattern)) {
            if (!info.has(label)) {
                info.set(label, value.trim());
            }
        }
    }
    return info;
}

/** The element's text split at `<br>` and around block elements, each line trimmed. */
function readLines(element: Element): string[] {
    const clone = element.cloneNode(true) as Element;
    const document = element.ownerDocument;
    clone.querySelectorAll('br').forEach(br => br.replaceWith(document.createTextNode('\n')));
    clone.querySelectorAll('div, p, hr, table, tr, td, li, h1, h2, h3, h4, h5, h6').forEach(block => {
        block.before(document.createTextNode('\n'));
        block.after(document.createTextNode('\n'));
    });
    return clone.textContent.split('\n').map(line => line.trim()).filter(Boolean);
}

function joinPresent(parts: (string | undefined)[], separator: string): string {
    return parts.filter(Boolean).join(separator);
}

/** ０-９ → 0-9; the post writes numbers in full-width digits. */
function toHalfWidthDigits(text: string): string {
    return text.replace(/[０-９]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0xFEE0));
}

/** A tab or line break inside a value would split it into more cells or rows. */
function toCell(value: string): string {
    return value.replace(/[\t\r\n]+/g, ' ').trim();
}
