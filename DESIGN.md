# 設計紀錄

為什麼這樣做、否決過什麼、實測查到的事實，只記其他文件沒寫的部分。只記現況，做了什麼看 `git log`。

- 結構與開發指令：[README.md](README.md)；各 package 的行為：各自的 README

## 工作規則

- 直接 commit 在 `main`。push、GitHub 設定變更都先問使用者。
- 版本照 `.agents/skills/version-bump`。
- 驗證：`pnpm check`、`pnpm -r test`、`pnpm -r build`。動到 userscript 的頁面行為時，在它的 `test/` 加測試（vitest + happy-dom），再用 happy-dom 對 `dist` 跑一次 smoke test。真實瀏覽器實測由使用者做。
- 名稱用完整單字，不用縮寫。library 用功能命名，userscript 叫 `userscript-<網站>`，Apps Script 叫 `apps-script-<試算表>`。
- repo 是公開的：測試 fixture 只留測試要用的片段，不存別人的整篇文章。
- 新的決策、否決的方案、查到的事實，補進本文件；其他文件已經寫了的不重複。

## 架構

- 工具鏈跟 game-watchlist-keeper 相同（pnpm workspace + TypeScript + esbuild + vitest，GitHub Pages 發佈）。
- 擷取邏輯先放在 userscript 自己的 `src/`，等有第二個 package 要用才拆成 library。
- **安裝網址與 `@downloadURL` 用 `dist` 分支的 raw 網址，Pages 照常發佈**：`pages.yml` 部署完 Pages 後，把同一份 `_site/` 以一個沒有 parent 的 commit 強制推到 `dist`，分支永遠只有一個 commit、路徑跟 Pages 相同。原因：Tampermonkey 腳本列表的腳本圖示連結是從安裝網址推的（依序取第一次安裝的網址、`@downloadURL`、`@updateURL`），`raw.githubusercontent.com/<user>/<repo>/…` 推成這個 repo，`<user>.github.io/<repo>/…` 卻推成不存在的 `github.com/<user>/<user>.github.io`。已安裝的腳本重裝、更新都沿用第一次的安裝網址，要刪除、從回收桶永久刪除後再從 raw 網址安裝才會換。Pages 不能停：從 Pages 裝的舊安裝要從那裡更新一次才會讀到新的 `@downloadURL`。細節與否決的方案見 game-watchlist-keeper 的 DESIGN.md。

## Apps Script

- 跟 userscript 放在同一個 repo，共用工具鏈。`collect-pages.mjs` 只收 `userscript-` 開頭的 package，所以 Apps Script 不會發佈到 Pages。它也沒有版本號要 bump，選單執行的是 clasp push 上去的線上 HEAD。
- 建置照 game-watchlist-keeper 的 `packages/apps-script`：esbuild 打包成一個 IIFE，每個 entry point 在 footer 宣告成全域 function，因為 Apps Script 只認得頂層的 function 宣告。
- 邏輯放在不碰 Apps Script 的模組裡，用 vitest 測。repo 是公開的，所以測試資料都是編的，不放試算表的真實內容。
- clasp 3 的陷阱（2026-12 實測）：`create-script` 帶 `--type sheets` 會新建一份試算表來綁，`--parentId` 被忽略；要綁在既有試算表上就只給 `--parentId`、不給 `--type`。工作目錄的磁碟代號是小寫（`e:\…`，VS Code 的終端機常這樣）時，clasp 比對 realpath 會誤判 `dist` 是 symlink，報 `Security Error: Content directory is a symlink`；在大寫路徑（`E:\…`）下執行就好。

## apps-script-body-condition

行為見它的 [README](packages/apps-script-body-condition/README.md)。

- 工作表用 gid 找，不用名稱：使用者指定只作用在「記錄」（gid `1108333777`），在副本上不會動作。
- 總結列由資料決定（最上面一筆有入睡的隔天），不看選取的格子：這是使用者的規則，量測日就是最後一筆入睡的隔天。
- G、M 自己算，R2、S2 只拿來複查：R2、S2 是整欄的平均，S 或更新的日子已經填了 C 時就會跟這期的平均不同，所以不符時只在確認框標 ⚠，不拒絕。比對前先把 R2、S2 捨入成跟 G、M 一樣的位數。
- 確認框只列使用者要決定的資訊（日期、天數、平均、備註、刪幾列），符合的複查值、清空 P 的 C 與 D 這類固定動作不列，使用者覺得原本的版本資訊太多。
- 平均寫成數值，不寫公式，跟手動總結時一樣，刪列後也不會變成 `#REF!`。F 的公式要等刪完列才寫，先寫的話參照的列會被刪掉。
- 規則是從 2026-12-23 那次手動總結前（「「記錄」的副本」）後（「記錄」）的差異歸納的。用副本的資料模擬總結，結果跟「記錄」只差手動輸入的量測值和之後新填的一天。

### 圖表的起始日（試算表設定，不在程式裡）

- 「圖表」左欄 5 張圖（自 … 以來）讀隱藏的「圖表資料」：B1 是 `=FILTER('記錄'!B:M, (ROW('記錄'!B:B)=1) + ('記錄'!B:B>='圖表'!C1) * ('記錄'!F:F<>""))`，只留第 1 列標題和日期不早於 C1 的總結列，欄位跟「記錄」同一欄。圖表來源是 `'圖表資料'!B2:B500` 這類固定範圍，空白列不會畫出來。換起始日只要改 C1。
- C1 存日期，數字格式是 `"自 "yyyy-mm" 以來"`，所以顯示成標題，FILTER 又能直接拿它比較。
- 改成這樣之前，左欄圖表的來源是 `記錄!B2:B63` 這類範圍，邊界跟著插入、刪除列移動，但換起始日要逐張改。否決用選單改圖表範圍：`EmbeddedChart.modify()` 重設來源時會拿掉圖表的背景色（2026-12 實測，其他格式不變），每次換都要補。
- 2026-12-23 用一次性的 Apps Script 設定（建「圖表資料」、改 C1、改 5 張圖的來源，再用 `setOption('backgroundColor', …)` 補回 `#6aa84f`），跑完就移除了。

## userscript-epic-games

行為見它的 [README](packages/userscript-epic-games/README.md)。

- 用操作畫面的方式填，不直接寫 `egs_age_gate_dob` cookie：cookie 是商店內部的實作，下拉選單的操作方式是頁面上看得到的行為。
- 年、月、日從選項判斷（有大於 31 的數字是年、12 個選項是月、其他是日），不靠 `aria-label` 或順序：標籤跟著語系，順序也可能跟著語系變。
- `@match` 整個 `store.epicgames.com`：商店是單頁應用，從首頁點進遊戲頁不會重新載入腳本。

### 頁面結構（2026-12 實測）

- 年齡確認是 `section[data-testid="content-gate"][role="dialog"]`，裡面有三個 `div[role="combobox"]`，`aria-label` 依序是 `年`、`月`、`日`（zh-Hant），以及 disabled 的 `<button>` 繼續；返回商店是 `<a>`。
- combobox 是 floating-ui 的自製元件：在 combobox 上發 `mousedown` 就打開，選項以 `[role="listbox"] [role="option"]` 渲染在 gate 末端的 `data-floating-ui-portal` 裡，文字是補零的數字（`05`）。年從今年列到 120 年前。
- 對選項發 `click` 就選定並收起清單；三格都選了，繼續才解除 disabled。
- 按下繼續後商店寫入 session cookie `egs_age_gate_dob=1988-05-05`（`path=/`，沒有期限），所以關掉瀏覽器前不會再問，重開後又會出現。

## userscript-firewalker-movie

欄位與行為見它的 [README](packages/userscript-firewalker-movie/README.md)。

- 第 4、5 格固定留空，給使用者自己填。
- 中文片名不放進片名那格，因為跟第 1 格的片名重複。
- 只把年份的全形數字轉成半形，其他欄位保留原文：整格做全形轉半形會把「，」「。」也轉掉。
- 缺欄位時那格留空、照樣複製，不提示。
- 只在單篇文章頁加按鈕，首頁、標籤頁、搜尋頁這些列表頁不加。

### 頁面結構（2026-12 實測）

- 標題在 `h3.post-title`，例如 `《暴雪》當各懷鬼胎的人被一件事糾纏在一起時…`。
- 內文在 `div.post-body`，開頭是一個表格，右邊那格是 `標籤：值` 的行，用 `<br>` 分隔，冒號是全形。片長和年份在同一行，中間用全形空白隔開；數字是全形。表格後面接 `<hr />` 才是影評內文。
