import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The post of 《暴雪》 (Snowfall), trimmed to its title and the info block before the review:
 * 英文片名, 韓文片名, 國家, 片長 and 年份 on one line, 發行資訊, 相關連結, 一言以蔽之.
 */
export function loadSnowfallPost(): string {
    return readFileSync(join(import.meta.dirname, 'fixtures', 'snowfall-post.html'), 'utf8');
}

/** A post page whose info block holds `lines`, joined by `<br>` as the blog writes them. */
export function postPage(title: string, lines: string[]): string {
    return `<h3 class="post-title">${title}</h3>
<div class="post-body"><span>${lines.join('<br>\n')}</span><hr><div>影評內文</div></div>`;
}
