# Ekko Epic Games Age Gate Filler

Epic Games Store 的遊戲頁面出現「請輸入你的出生日期以繼續」時，自動選好出生日期並按「繼續」，不用自己點三個下拉選單。

## Installation

1. 安裝 [Tampermonkey](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)。
2. 打開 <https://raw.githubusercontent.com/YiFanChen99/WebHelpers/dist/epic-games/Script.user.js>，按 `Install`。從這個網址裝，Tampermonkey 的腳本圖示才會連到這個 repo；它記的是第一次安裝的網址，之後重裝、更新都不會換。

## Usage

裝好後不用操作。例如打開 [Graveyard Keeper](https://store.epicgames.com/p/graveyard-keeper-fa5116)，年齡確認一出現就會被填成 1988 年 5 月 5 日並按下「繼續」，直接進到遊戲頁面。

- 日期固定是 1988-05-05。
- 在商店裡點進別的遊戲頁面（網頁沒重新載入）時，年齡確認再出現也會照樣填。
- 年、月、日是看下拉選單裡的選項判斷的，不看標籤文字和排列順序，所以商店切成其他語言也能用。
- 哪個下拉選單沒打開、或「繼續」一直沒能按時就放棄，不按「繼續」，留給你自己填。
