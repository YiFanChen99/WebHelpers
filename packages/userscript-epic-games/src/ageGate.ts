/** The birth date picked in the age gate. Any adult's date passes; this one stays fixed. */
export const birthDate = { year: 1988, month: 5, day: 5 };

/** The store's age gate: a dialog with year, month and day comboboxes and a 繼續 button. */
export const ageGateSelector = '[data-testid="content-gate"]';

/** How long to wait for a combobox's options to open, or for 繼續 to be enabled. */
const defaultTimeoutMilliseconds = 3000;
const pollMilliseconds = 50;

/**
 * Pick `birthDate` in the age gate's three comboboxes and press 繼續.
 *
 * Each combobox opens on a mousedown and lists its options in a portal outside the gate. Which part of
 * the date a combobox holds is read from its options, not from its label or its place, both of which
 * follow the store's language: a number above 31 is a year, 12 options are the months, else the days.
 *
 * @returns Whether 繼續 was pressed; false when a combobox, an option or an enabled 繼續 never showed up.
 */
export async function fillAgeGate(
    gate: Element,
    timeoutMilliseconds = defaultTimeoutMilliseconds
): Promise<boolean> {
    const comboboxes = [...gate.querySelectorAll<HTMLElement>('[role="combobox"]')];
    if (comboboxes.length !== 3) {
        return false;
    }

    for (const combobox of comboboxes) {
        combobox.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
        const options = await waitFor(() => openOptions(gate.ownerDocument), timeoutMilliseconds);
        const option = options && pickOption(options);
        if (!option) {
            return false;
        }
        option.click();
        // Else the next combobox could read these options before they close.
        if (!await waitFor(() => (openOptions(gate.ownerDocument) ? undefined : true), timeoutMilliseconds)) {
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

function openOptions(document: Document): HTMLElement[] | undefined {
    const options = [...document.querySelectorAll<HTMLElement>('[role="listbox"] [role="option"]')];
    return options.length ? options : undefined;
}

/** The option for the part of `birthDate` these options hold. Option text is a number, e.g. `05`. */
function pickOption(options: HTMLElement[]): HTMLElement | undefined {
    const values = options.map(option => Number(option.textContent?.trim()));
    const wanted = Math.max(...values) > 31
        ? birthDate.year
        : options.length === 12 ? birthDate.month : birthDate.day;
    return options[values.indexOf(wanted)];
}

/** 繼續 is the gate's only button; 返回商店 is a link. */
function enabledContinueButton(gate: Element): HTMLButtonElement | undefined {
    const button = gate.querySelector<HTMLButtonElement>('button');
    return button && !button.disabled ? button : undefined;
}

async function waitFor<T>(find: () => T | undefined, timeoutMilliseconds: number): Promise<T | undefined> {
    const deadline = Date.now() + timeoutMilliseconds;
    for (;;) {
        const found = find();
        if (found !== undefined || Date.now() >= deadline) {
            return found;
        }
        await new Promise(resolve => setTimeout(resolve, pollMilliseconds));
    }
}
