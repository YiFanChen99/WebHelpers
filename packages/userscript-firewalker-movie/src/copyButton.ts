import { readSheetRow, toTabSeparated } from './sheetRow';

const label = '快速複製';
const copiedLabel = '已複製';
const copiedLabelMilliseconds = 2000;

/**
 * Put a 快速複製 button at the end of the post title. A click reads the post's row afresh and
 * hands it to `copy` as tab-separated cells.
 */
export function addCopyButton(document: Document, copy: (text: string) => void): void {
    const postTitle = document.querySelector('.post-title');
    if (!postTitle) {
        return;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.style.cssText = 'margin-left: 0.5em; font-size: small; vertical-align: middle; cursor: pointer;';

    let restore: ReturnType<typeof setTimeout> | undefined;
    button.addEventListener('click', () => {
        copy(toTabSeparated(readSheetRow(document)));
        button.textContent = copiedLabel;
        clearTimeout(restore);
        restore = setTimeout(() => {
            button.textContent = label;
        }, copiedLabelMilliseconds);
    });

    postTitle.append(button);
}
