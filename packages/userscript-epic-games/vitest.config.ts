import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        // The filler works on the store page's age gate.
        environment: 'happy-dom',
        environmentOptions: {
            happyDOM: {
                // Fixtures are inert HTML: never fetch or run what they reference.
                settings: {
                    disableJavaScriptEvaluation: true,
                    disableJavaScriptFileLoading: true,
                    disableCSSFileLoading: true,
                    disableIframePageLoading: true,
                    handleDisabledFileLoadingAsSuccess: true,
                },
            },
        },
    },
});
