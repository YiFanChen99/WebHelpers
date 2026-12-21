import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fillAgeGate } from '../src/ageGate';
import { addFakeAgeGate, pickedValues } from './fakeAgeGate';

describe('fillAgeGate', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('picks 1988-05-05 and presses 繼續', async () => {
        const gate = addFakeAgeGate(document);
        const pressContinue = vi.fn();
        gate.querySelector('button')!.addEventListener('click', pressContinue);

        expect(await fillAgeGate(gate)).toBe(true);

        expect(pickedValues(gate)).toEqual({ 年: '1988', 月: '05', 日: '05' });
        expect(pressContinue).toHaveBeenCalledOnce();
    });

    it('tells the parts of the date by their options, whatever their labels and order', async () => {
        const gate = addFakeAgeGate(document, { labels: ['Month', 'Day', 'Year'] });

        expect(await fillAgeGate(gate)).toBe(true);

        expect(pickedValues(gate)).toEqual({ Month: '05', Day: '05', Year: '1988' });
    });

    it('gives up without pressing 繼續 when a combobox never opens', async () => {
        const gate = addFakeAgeGate(document, { neverOpen: true });
        const pressContinue = vi.fn();
        gate.querySelector('button')!.addEventListener('click', pressContinue);

        expect(await fillAgeGate(gate, 200)).toBe(false);

        expect(pressContinue).not.toHaveBeenCalled();
    });

    it('leaves a gate alone unless it has exactly three comboboxes', async () => {
        const gate = addFakeAgeGate(document, { labels: ['年', '月'] });

        expect(await fillAgeGate(gate, 200)).toBe(false);

        expect(pickedValues(gate)).toEqual({});
    });
});
