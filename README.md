# WebHelpers

在各個網站上加小工具的 userscript 集。

pnpm workspace monorepo，每個 `packages/*` 都是獨立的 node module，以 `@web-helpers/<name>` 互相引用，皆 `private`、不發佈到 npm。設計取捨與實測查到的事實見 [DESIGN.md](DESIGN.md)。

## Packages

| package | 類型 | 說明 |
|---|---|---|
| [`userscript-epic-games`](packages/userscript-epic-games/) | userscript | Epic Games Store 的遊戲頁面：自動填好年齡確認的出生日期並按「繼續」 |
| [`userscript-firewalker-movie`](packages/userscript-firewalker-movie/) | userscript | firewalker-movie.blogspot.com 的影評文章：一鍵複製片名、其他語言片名、年份、一言以蔽之，貼進 Google Sheet 就是一列 |

## Development

```sh
pnpm install
pnpm check      # 各 package 的 tsc --noEmit + ESLint，加上根目錄腳本的 ESLint
pnpm -r test    # vitest
pnpm -r build   # 產出各 userscript 的 dist/
```

push 到 `main` 後由 `.github/workflows/pages.yml` 建置，將每支 userscript 發佈到 GitHub Pages 的 `/<網站>/Script.user.js`。
