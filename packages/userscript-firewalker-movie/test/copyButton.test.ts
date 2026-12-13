import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { addCopyButton } from '../src/copyButton';
import { loadSnowfallPost } from './fixtures';

describe('addCopyButton', () => {
    beforeEach(() => {
        document.body.innerHTML = loadSnowfallPost();
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    function findButton(): HTMLButtonElement {
        const button = document.querySelector<HTMLButtonElement>('.post-title button');
        if (!button) {
            throw new Error('No copy button in the post title');
        }
        return button;
    }

    it('puts a 快速複製 button in the post title', () => {
        addCopyButton(document, () => undefined);

        expect(findButton().textContent).toBe('快速複製');
    });

    it('copies the row, without the button text in the film name', () => {
        const copy = vi.fn<(text: string) => void>();
        addCopyButton(document, copy);

        findButton().click();

        expect(copy).toHaveBeenCalledExactlyOnceWith(
            '暴雪\tSnowfall / White Blast / 폭설\t2026\t\t\t韓國片，場面不大但故事有趣。'
        );
    });

    it('shows 已複製 for 2 seconds after a click', () => {
        addCopyButton(document, () => undefined);
        const button = findButton();

        button.click();
        expect(button.textContent).toBe('已複製');

        vi.advanceTimersByTime(1999);
        expect(button.textContent).toBe('已複製');
        vi.advanceTimersByTime(1);
        expect(button.textContent).toBe('快速複製');
    });

    it('adds nothing to a page without a post title', () => {
        document.body.innerHTML = '<div class="post-body"></div>';

        addCopyButton(document, () => undefined);

        expect(document.querySelector('button')).toBeNull();
    });
});
