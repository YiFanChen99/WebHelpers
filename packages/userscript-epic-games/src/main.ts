import { ageGateSelector, fillAgeGate } from './ageGate';

// The store renders the gate after loading, and again on each game page it opens without a reload.
const filledGates = new WeakSet<Element>();

function fillNewAgeGate(): void {
    const gate = document.querySelector(ageGateSelector);
    if (gate && !filledGates.has(gate)) {
        filledGates.add(gate);
        void fillAgeGate(gate);
    }
}

fillNewAgeGate();
new MutationObserver(fillNewAgeGate).observe(document.body, { childList: true, subtree: true });
