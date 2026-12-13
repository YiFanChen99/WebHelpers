# Ekko Firewalker Movie Copier

在 firewalker-movie.blogspot.com 的影評文章標題右邊加一顆「快速複製」按鈕。按下去會把這部片的資料複製成用 tab 分隔的一列，貼到 Google Sheet 就會分到 6 格。

## Installation

1. 安裝 [Tampermonkey](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)。
2. 打開 <https://raw.githubusercontent.com/YiFanChen99/WebHelpers/dist/firewalker-movie/Script.user.js>，按 `Install`。從這個網址裝，Tampermonkey 的腳本圖示才會連到這個 repo；它記的是第一次安裝的網址，之後重裝、更新都不會換。

## Usage

例如[《暴雪》那篇](https://firewalker-movie.blogspot.com/2026/12/blog-post_09.html)會複製成：

```
暴雪	Snowfall / White Blast / 폭설	2026			韓國片，場面不大但故事有趣。
```

| 格 | 內容 | 來源 |
|---|---|---|
| 1 | 片名 | 文章標題裡第一個《》中間的文字；標題沒有《》時用整個標題 |
| 2 | 英文片名 / 其他語言片名 | `英文片名`，後面依頁面順序用 ` / ` 接上其他 `?文片名`（例如韓文片名、日文片名），不含 `中文片名` |
| 3 | 年份 | `年份`，全形數字轉成半形 |
| 4 | （空白） | |
| 5 | （空白） | |
| 6 | 國家片，一言以蔽之 | `{國家}片，{一言以蔽之}`，國家照原文，例如 `美國、英國片，…` |

- 文章裡找不到的欄位留空，照樣複製。
- 同一個標籤出現多次時取第一次。
- 按下去後按鈕顯示「已複製」，2 秒後恢復。
- 只在單篇文章頁（`/<年>/<月>/<名稱>.html`）出現；首頁、標籤頁、搜尋頁這些列表頁不加。
