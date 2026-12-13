import { beforeEach, describe, expect, it } from 'vitest';

import { readSheetRow, toTabSeparated } from '../src/sheetRow';
import { loadSnowfallPost, postPage } from './fixtures';

describe('readSheetRow', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('reads the sample post into its six cells', () => {
        document.body.innerHTML = loadSnowfallPost();

        expect(readSheetRow(document)).toEqual([
            '暴雪',
            'Snowfall / White Blast / 폭설',
            '2026',
            '',
            '',
            '韓國片，場面不大但故事有趣。',
        ]);
    });

    it('joins every x文片名 but 中文片名 after the English title, in page order', () => {
        document.body.innerHTML = postPage('《鬼滅之刃》', [
            '日文片名：鬼滅の刃',
            '中文片名：鬼滅之刃',
            '英文片名：Demon Slayer',
            '法文片名：Les Rôdeurs de la nuit',
        ]);

        expect(readSheetRow(document)[1]).toBe('Demon Slayer / 鬼滅の刃 / Les Rôdeurs de la nuit');
    });

    it('uses only the other titles when there is no English title', () => {
        document.body.innerHTML = postPage('《鬼滅之刃》', ['日文片名：鬼滅の刃']);

        expect(readSheetRow(document)[1]).toBe('鬼滅の刃');
    });

    it('takes the whole post title when it has no 《》', () => {
        document.body.innerHTML = postPage('2026 年度十大電影', []);

        expect(readSheetRow(document)[0]).toBe('2026 年度十大電影');
    });

    it('takes the first 《》 of the post title', () => {
        document.body.innerHTML = postPage('《甲》與《乙》的比較', []);

        expect(readSheetRow(document)[0]).toBe('甲');
    });

    it('leaves a missing value blank', () => {
        document.body.innerHTML = postPage('《暴雪》', ['國家：韓國']);

        expect(readSheetRow(document)).toEqual(['暴雪', '', '', '', '', '韓國片']);
    });

    it('leaves out 國家 when only 一言以蔽之 is there', () => {
        document.body.innerHTML = postPage('《暴雪》', ['一言以蔽之：場面不大但故事有趣。']);

        expect(readSheetRow(document)[5]).toBe('場面不大但故事有趣。');
    });

    it('splits two labels on one line, separated by an ordinary space', () => {
        document.body.innerHTML = postPage('《暴雪》', ['片長：89分鐘 年份：2025']);

        expect(readSheetRow(document)[2]).toBe('2025');
    });

    it('keeps the first value of a label that appears again in the review', () => {
        document.body.innerHTML = postPage('《暴雪》', ['國家：韓國', '一言以蔽之：好看。', '一言以蔽之：不重要']);

        expect(readSheetRow(document)[5]).toBe('韓國片，好看。');
    });
});

describe('toTabSeparated', () => {
    it('joins the cells with tabs', () => {
        expect(toTabSeparated(['暴雪', 'Snowfall', '2026', '', '', '韓國片，有趣。']))
            .toBe('暴雪\tSnowfall\t2026\t\t\t韓國片，有趣。');
    });
});
