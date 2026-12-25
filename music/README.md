# 音樂庫

給小遊戲用的背景音樂，每首約 30 秒，頭尾接得起來，可以一直重複。

| 檔案 | 樂器 | 感覺 | 用在哪裡 |
|---|---|---|---|
| 1-暗黑遠征 | 管弦樂、大鼓 | 緊張、有氣勢 | |
| 2-中世紀酒館 | 直笛、小提琴、小魯特琴、手鼓 | 熱鬧 | |
| 3-安靜的夜 | 鋼琴、大提琴 | 慢、舒服 | |
| 4-幽暗地城 | 低音弦樂、豎琴、單簧管 | 神祕 | |
| 5-東方仙俠 | 箏、笛子、鼓 | 飄逸 | |
| 6-輕鬆開店 | 撥弦、單簧管、低音管 | 俏皮 | |
| 7-爵士小酒館 | 低音提琴、鋼琴、薩克斯風 | 慵懶 | |
| 8-熱血進行曲 | 小號、小鼓、弦樂 | 明亮、往前衝 | 打一層蓋一層 |

## 長版

80 到 128 秒，一樣可以一直重複。

| 檔案 | 樂器 | 感覺 | 曲長（秒） | 用在哪裡 |
|---|---|---|---|---|
| 夜市-1-廟口鑼鼓 | 笛子、二胡、箏、鑼鼓 | 廟會開場，最熱鬧 | 80 | |
| 夜市-2-國風電音 | 二胡、箏、舞曲節拍 | 有勁，約 30 秒後全部加進來 | 82.5 | 夜市長大中：手動切換（決定了，還沒裝） |
| 夜市-3-復古那卡西 | 電吉他、手風琴、薩克斯風 | 老派台味 | 82.28571 | |
| 夜市-4-深夜收攤 | 電鋼琴、二胡、笛子、慢節奏 | 放鬆 | 91.42857 | 夜市長大中：預設（決定了，還沒裝） |
| 夜市-5-霓虹街頭 | 貝斯、電鋼琴、薩克斯風 | 現代城市的夜晚 | 94.28571 | |
| 夜市-舊版-恰恰 | 口琴、手風琴、小號、吉他 | 拉丁舞曲 | 128.06166 | 夜市長大中：目前裝的 |
| 空島-圓舞曲 | 長笛、弦樂、豎琴 | 輕快 | 104.74073 | 空島小城市 |
| 灰塵-鋼琴與樂團 | 鋼琴、大提琴、管弦樂團 | 慢，中段變壯闊 | 107.73782 | 一粒灰塵 |

這裡的「裝了」是指 `source/idle-games` 的新版。`site/` 的夜市、空島、灰塵還是舊的電子音，還沒換。三款的按鈕聲也在 `source/idle-games/snd/`。

## 怎麼用

`打怪聲音-A` 到 `D` 是四種打擊聲的示範，打一層蓋一層四種都有用。`音樂試聽.html` 下載後打開，可以一首一首按來聽（只有 1 到 8）。

每個 mp3 最後多留了 0.25 秒（跟開頭一樣），重播時從 0.1 秒接到「曲長 + 0.1 秒」就不會有縫。1 到 8 的曲長寫在 `編曲程式/songs.py`：拍數 × 60 ÷ 速度；長版的寫在上面的表，小數點要照抄，差一點點就會聽到「噠」一聲。

## 來源

曲子是 Claude 寫的。樂器錄音來自 Versilian Studios 的 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) 和 [VCSL](https://github.com/sgossner/VCSL)，兩套都是 CC0，可以自由使用，不用標出處。

長版另外還用了這些錄音，除了標出來的，都是 CC0：

- 二胡：[aliexpress-erhu](https://github.com/sfzinstruments/aliexpress-erhu)
- 鼓組：[virtuosity_drums](https://github.com/sfzinstruments/virtuosity_drums)
- 中音薩克斯風、電吉他、貝斯：Karoryfer 的 [weresax](https://github.com/sfzinstruments/karoryfer.weresax)、[black-and-green-guitars](https://github.com/sfzinstruments/karoryfer.black-and-green-guitars)、[emilyguitar](https://github.com/sfzinstruments/karoryfer.emilyguitar)、[swagbass](https://github.com/sfzinstruments/karoryfer.swagbass)
- 低音提琴：[dsmolken.double-bass](https://github.com/sfzinstruments/dsmolken.double-bass)
- 拍手、彈指：[body_percussion](https://github.com/sfzinstruments/body_percussion)
- 古典吉他、手風琴、電子鼓：FreePats 的 [spanish-classical-guitar](https://github.com/freepats/spanish-classical-guitar)、[button-accordion-HN](https://github.com/freepats/button-accordion-HN)、[synthesizer-percussion](https://github.com/freepats/synthesizer-percussion)
- 電鋼琴：[jRhodes3d](https://github.com/sfzinstruments/jlearman.jRhodes3d)，Jeff Learman。拿來做音樂不用標出處；但如果把它的單音放進遊戲當按鈕聲，要標出處（CC BY 4.0）
- 恰恰的手風琴：[GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS)，S. Christian Collins，可以自由拿來做音樂

`編曲程式` 可以重新產生音樂，要先下載上面兩套錄音，再改 `bank.py` 開頭的路徑。

長版的程式在 `編曲程式-夜市空島灰塵`，裡面有說明，錄音也有腳本可以一次下載。
