import { addCopyButton } from './copyButton';

// Only a single post, /<year>/<month>/<slug>.html; the blog's other pages list several posts.
const postPathPattern = /^\/\d{4}\/\d{2}\/[^/]+\.html$/;

if (postPathPattern.test(location.pathname)) {
    addCopyButton(document, text => GM_setClipboard(text, 'text'));
}
