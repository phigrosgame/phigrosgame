# 挖到底：原始碼

玩：`site/dig/index.html`，一個檔案就能打開。

- `world.js`：規則和數值（土的種類、會崩會流的沙和水、升級價格、埋在地下的東西）
- `art.js`：小矮人、礦石、每一層地底的圖
- `view.js`：把世界畫到畫面上
- `game.js`：按鈕、手指教學、聲音、存檔
- `page.html`：版面和樣式

改完後在這個資料夾跑（第一次要先 `npm install`，還要 `pip install fonttools brotli`）：

```
python3 build.py
```

會產生 `index.html`，再複製到 `site/dig/index.html`。

`tests/`：`node tests/auto.js` 讓機器人從頭挖到底，看每一層要多久；`python3 tests/human.py` 只照手指提示玩，並拍照（要裝 playwright）。
