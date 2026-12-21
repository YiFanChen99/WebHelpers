/**
 * A stand-in for the store's age gate, built from what the real one does (2026-12):
 * a combobox opens on mousedown and lists `role="option"` items in a portal at the end of the gate,
 * a click on an option shows its text in the combobox and closes the list a moment later, and
 * 繼續 is enabled once all three comboboxes hold a value.
 */

export interface FakeAgeGateOptions {
    /** The comboboxes' labels in page order. */
    labels?: string[];
    /** Leave the comboboxes without options, as if they never opened. */
    neverOpen?: boolean;
}

const optionTexts: Record<string, string[]> = {
    年: Array.from({ length: 121 }, (_, index) => String(2026 - index)),
    Year: Array.from({ length: 121 }, (_, index) => String(2026 - index)),
    月: Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')),
    Month: Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')),
    日: Array.from({ length: 31 }, (_, index) => String(index + 1).padStart(2, '0')),
    Day: Array.from({ length: 31 }, (_, index) => String(index + 1).padStart(2, '0')),
};

export function addFakeAgeGate(
    document: Document,
    { labels = ['年', '月', '日'], neverOpen = false }: FakeAgeGateOptions = {}
): HTMLElement {
    const gate = document.createElement('section');
    gate.dataset.testid = 'content-gate';
    gate.setAttribute('role', 'dialog');
    gate.innerHTML = `<h4>請輸入你的出生日期以繼續</h4>
<div class="fields">${labels.map(label => `<div aria-label="${label}" role="combobox" aria-expanded="false" tabindex="0"><span>${label}</span></div>`).join('')}</div>
<div class="buttons"><a href="/">返回商店</a><button type="button" disabled>繼續</button></div>
<div class="portal"></div>`;
    document.body.append(gate);

    const portal = gate.querySelector<HTMLElement>('.portal')!;
    const continueButton = gate.querySelector<HTMLButtonElement>('button')!;
    const comboboxes = [...gate.querySelectorAll<HTMLElement>('[role="combobox"]')];

    for (const combobox of comboboxes) {
        combobox.addEventListener('mousedown', () => {
            if (neverOpen) {
                return;
            }
            const label = combobox.getAttribute('aria-label')!;
            combobox.setAttribute('aria-expanded', 'true');
            portal.innerHTML = `<div role="listbox">${(optionTexts[label] ?? []).map(text => `<div role="option" aria-selected="false">${text}</div>`).join('')}</div>`;
            for (const option of portal.querySelectorAll<HTMLElement>('[role="option"]')) {
                option.addEventListener('click', () => {
                    combobox.textContent = option.textContent;
                    combobox.dataset.value = option.textContent ?? '';
                    combobox.setAttribute('aria-expanded', 'false');
                    setTimeout(() => {
                        portal.innerHTML = '';
                    }, 20);
                    continueButton.disabled = comboboxes.some(each => !each.dataset.value);
                });
            }
        });
    }
    return gate;
}

/** The date the gate holds, as `{label: text}`, e.g. `{年: '1988', 月: '05', 日: '05'}`. */
export function pickedValues(gate: Element): Record<string, string> {
    const values: Record<string, string> = {};
    for (const combobox of gate.querySelectorAll<HTMLElement>('[role="combobox"]')) {
        if (combobox.dataset.value) {
            values[combobox.getAttribute('aria-label') ?? ''] = combobox.dataset.value;
        }
    }
    return values;
}
