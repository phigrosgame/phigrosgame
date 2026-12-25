# 打一層蓋一層：原始碼

玩：`site/tower/index.html`，一個檔案就能打開。

- `sim.js`：規則和數值（打鬥、賺錢、升級、封印、重生）。常調的數字在 `const G=` 那一行，玩家自己能調的在 `const CFG=`
- `game.js`：畫面、聲音、按鈕、教學
- `page.html`：版面和樣式
- `tw8.png`、`mo8.png`、`rm8.png`、`tw.json`、`rm.json`：英雄圖示、怪物、房間的圖
- `snd.json`：背景音樂和打怪聲音
- `art/`：畫這些圖的程式
- `bot.js`：自動玩，用來看數值。`node bot.js 每秒點幾下 玩幾分鐘 種子`

改完後在這個資料夾跑 `python3 mk.py`，會產生 `打一層蓋一層.html`，再複製到 `site/tower/index.html`。
