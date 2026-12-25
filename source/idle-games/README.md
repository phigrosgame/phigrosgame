# 夜市長大中、空島小城市、一粒灰塵：原始碼

三款共用一套引擎，所以放在同一個資料夾。

| 遊戲 | 代號 | 網站資料夾 | 自己的檔案 |
|---|---|---|---|
| 夜市長大中 | `fair3` | `site/night-market` | `nightdata.js`（攤位、價錢、事件）、`fair1.js`（街道、人群）、`fair2.js`（操作、教學）、`fairart*.js`（圖） |
| 空島小城市 | `isle3` | `site/sky-city` | `isledata.js`（建築、分數、價錢）、`isle1.js`～`isle3.js`（畫面、操作）、`isletales.js`（小故事）、`isleart*.js`（圖） |
| 一粒灰塵 | `dust` | `site/dust` | `dustdata.js`（階段、價錢）、`dust1.js`～`dust3.js`（畫面、操作）、`dustmodels.js`（圖） |

共用：

- `core.js`：數字、存檔、像素字、聲音（`Snd`）
- `vx.js`、`gpu.js`、`folk.js`：夜市和空島的 3D 小方塊、光影、小人
- `vox.js`、`spr.js`、`models.js`：灰塵的 3D 小方塊
- `shell3.js`＋`page3.html`（夜市、空島）、`shell.js`＋`page2.html`（灰塵）：版面、按鈕、手指教學
- `games.json`：每款遊戲用到哪些檔案、名稱、顏色

## 怎麼組起來

第一次先跑 `npm install` 和 `pip install fonttools brotli`，之後：

```
python3 build.py fair3
```

結果在 `out/fair3/`，有 `index.html` 和幾個 mp3（夜市多了 `music2.mp3`、`fx2.mp3`），要一起複製到網站資料夾，少了 mp3 就沒聲音。

## 聲音

`snd/遊戲代號/` 有三個檔：`music.mp3`（背景音樂）、`fx.mp3`（所有按鈕聲接成一條）、`idx.json`（每個聲音在第幾秒、每小節的和弦、拍子）。按鈕聲會照音樂當下的和弦挑音，所以換音樂時 `idx.json` 要一起換。三個檔都由 `music/編曲程式-夜市空島灰塵/pack.py` 產生。

夜市有兩首：預設「夜市-4-深夜收攤」（`music.mp3`、`fx.mp3`），右上角的音符按鈕可以換成「夜市-2-國風電音」（`music2.mp3`、`fx2.mp3`），選擇存在遊戲存檔裡。`idx.json` 裡是 `{"tunes": [...]}`，每首有自己的檔案、拍子和和弦；`core.js` 的 `Snd.tune(i)` 負責換。每首的 `click` 寫哪種點擊放哪個短聲（`earn` 點街、`buy` 買、`poke` 分頁、`knock` 旁邊的按鈕、`spark` 慶祝），有寫的話 `Snd` 就放這些短聲，不再放跟著和弦的長音。夜市的三個檔由 `pack2.py` 產生，組起來時五個 mp3 都要複製到網站資料夾。空島和灰塵的 `idx.json` 也有 `click`（同樣的五種短聲），由 `pack3.py` 接上去：點房子、點星球賺錢是小鈴，暴擊是硬幣加小鈴，旁邊的按鈕是響棒。

## 測試

都在這個資料夾跑，要先組好，並裝 playwright：

- `python3 tests/ntest.py`（夜市）、`python3 tests/itest.py`（空島）：用模擬的手指把每個操作試一次。`ntest.py` 的「poor tap earns」會誤報失敗，不用管
- `python3 tests/nlive.py 60`、`python3 tests/ilive.py 60`：像新玩家一樣照手指玩 60 秒
- `python3 tests/snd.py fair3 30`：真的點畫面，錄下播出來的聲音
- `node tests/nightsim.js`、`node tests/isim.js`：機器人玩一整輪，看數值快慢

`lab/` 是單獨看模型的工具。`old/` 是前兩版的程式，只留著參考，不能直接組。
