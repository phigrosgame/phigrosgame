# 長版音樂的編曲程式

每首歌一個檔案：譜用文字寫，再拿真的樂器錄音，一個音一個音演奏出來。

| 程式 | 歌 | 調、速度 |
|---|---|---|
| `n1.py` | 夜市-1-廟口鑼鼓 | D 大調，132 |
| `n2.py` | 夜市-2-國風電音 | A 小調，128 |
| `n3.py` | 夜市-3-復古那卡西 | A 小調，140 |
| `n4.py` | 夜市-4-深夜收攤 | G 大調，84 |
| `n5.py` | 夜市-5-霓虹街頭 | B 小調，112 |
| `night.py` | 夜市-舊版-恰恰 | A 小調，120 |
| `city.py` | 空島-圓舞曲 | D 大調，138 |
| `dust.py` | 灰塵-鋼琴與樂團 | C 大調，72 |

## 重做一首

要先裝 `gcc`、`ffmpeg`，還有 `pip install numpy scipy soundfile pyloudnorm tinysoundfont`。

```
gcc -O3 -march=native -ffast-math -shared -fPIC -o core.so core.c -lm
gcc -O3 -march=native -ffast-math -shared -fPIC -o core2.so core2.c -lm
bash get_recordings.sh
python3 final.py n4
python3 export.py
```

- `get_recordings.sh` 會下載錄音到 `recordings/`，約 5 GB。放在別的地方就設 `RECORDINGS=資料夾`
- `final.py` 做出 `n4_loop.wav`（頭尾接得起來）和 `n4_demo.wav`（最後慢慢變小聲，試聽用）
- `export.py` 把 `*_loop.wav` 轉成上一層的 mp3

每個音的早晚和力度有一點點隨機，所以重做出來的會跟音樂庫裡的檔案有些微不同。

## 譜怎麼看

`A4:1~ F#5:.5 r:1 | …`：音名、冒號、幾拍。`r` 是休止，`|` 是小節線。拍數後面的記號：`~` 連到下一個音、`.` 短、`>` 重、`^` 輕、`/` 滑上去、`\` 往下掉、`t` 顫音、`m` 和 `g` 裝飾音。

鼓用字母寫，一個字一格：`X` 大聲、`x` 普通、`o` 小聲、`g` 很輕、`.` 沒有。

## 其他檔案

- `core.c`、`core2.c`：播放錄音、滑音、濾波、合成器、壓縮、限幅
- `lib.py`、`eng.py`、`eng2.py`、`score.py`、`pal.py`：讀錄音、樂器、殘響、混音、看譜、樂器清單
- `prep.py`：下載後整理鼓組和手風琴（`get_recordings.sh` 會自動跑）
- `sfx.py`：遊戲的按鈕聲，用跟音樂一樣的樂器
- `plan.py`、`plan.json`：八首歌的每一拍在第幾秒、每小節的和弦，讓按鈕聲配合音樂
- `pack.py`：把音樂、按鈕聲、和弦包成遊戲要的三個檔，放到 `source/idle-games/snd/`
- 檢查用：`check.py`（音準、節拍、音量）、`clash.py`（互相打架的音）、`jumps.py`（雜音）、`bands.py`、`scan.py`
- 請模型打分數：`ear.py`、`clap.py`、`vary.py`，要另外裝 `torch`、`torchaudio`、`transformers`、`audiobox_aesthetics`

## 夜市的兩首（已經裝好）

夜市預設放「夜市-4-深夜收攤」，畫面右上角的音符按鈕可以換成「夜市-2-國風電音」，遊戲會記住選了哪首。

- `sfx2.py`：兩首各一套按鈕聲。深夜收攤用電鋼琴、箏、二胡和輕的廟口打擊；國風電音用箏、二胡短音、拍手和廟鼓。做出 `sfx2.pkl`
- `pack2.py`：音樂直接拿上一層的 mp3（不用下載錄音），加上 `sfx2.pkl` 和 `plan.json` 的拍子、和弦，做成 `source/idle-games/snd/fair3/` 的 `music.mp3`、`fx.mp3`（深夜收攤）、`music2.mp3`、`fx2.mp3`（國風電音）和 `idx.json`
- `clicks.py`：短的按鈕聲，全部濾掉低音、0.07 到 0.15 秒，放在背景音樂上面不會糊在一起。做出 `clicks.pkl`，`clicks/` 裡有 wav 可以聽
- 夜市用的是玩家選的五種：點街上賺錢是小鈴（最喜歡）、買升級是硬幣（第二喜歡）、分頁是木魚、旁邊的按鈕是響棒、慶祝的亮光是三角鐵；彈指、算盤珠、鍋鏟不用。對應寫在 `pack2.py` 的 `CLICK`
- `pack.py` 現在只做空島和灰塵
- `pack3.py`：空島和灰塵也換上同樣五種短聲。它不重做音樂，只把短聲接在 `fx.mp3` 後面、在 `idx.json` 加上 `click` 和 `cn`，所以只需要 `clicks.pkl`。重跑 `pack.py` 之後要再跑一次 `pack3.py`

`sfx2.py` 只需要部分錄音：VCSL 的箏、木魚、鐘、鑼、鼓、口哨、鐵琴，還有二胡、jRhodes3d 電鋼琴、body_percussion、synthesizer-percussion。
