# 京都細節版・3D 模型庫

`site/kyoto-detail-v2/models/` 底下是 59 件京都街景用的低模 GLB（神社、街、構法、庭、祭、川六類），
全部用 Python（trimesh）程序化生成，貼圖是 Poly Haven CC0 縮圖加 PIL 程序化貼圖。
`preview.html` 是模型庫，`demo.html` 用 GLTFLoader 把 59 件裡的 58 件排成一條京都街道當整合示範。
點子與實作狀態在 [IDEAS.md](IDEAS.md)。

## 快速開始

```bash
cd site/kyoto-detail-v2/models
python3 build_models.py                # 重建全部 59 件 -> glb/*.glb + manifest.json（約 5 秒）
python3 build_models.py torii furin    # 只重建指定 slug
python3 build_models.py --list         # 列出所有 slug

# 看成品（在 site/ 底下開靜態伺服器）
cd ../../..                            # 到 site/
python3 -m http.server 8765
# http://localhost:8765/kyoto-detail-v2/models/preview.html   模型庫
# http://localhost:8765/kyoto-detail-v2/models/demo.html      街區整合示範
```

需要 `trimesh`、`shapely`、`numpy`、`scipy`、`Pillow`。縮圖與網頁用 three.js 0.170（CDN，importmap）。

## 目錄結構

```
models/
  build_models.py        總控：跑 kit 裡每個模型 -> glb/<slug>.glb、manifest.json
  kit/core.py            材質表 MATS、Builder（box/cyl/cone/sphere/torus/prism/lathe/taper/tube/quad…）、盒投影 UV
  kit/parts.py           共用零件：瓦屋頂 kawara_roof、棟瓦 ridge_cap、格子 lattice、暖簾 noren、犬矢來 inuyarai、葉片卡 leaf_cluster、石頭 rock、粗糙方塊 rough_box
  kit/shrine.py          神社 9 件
  kit/street.py          街 23 件、祭 3 件（提灯串、幟旗）
  kit/architecture.py    構法 14 件、街 1 件（石畳）
  kit/garden.py          庭 8 件、川 1 件（川床）
  kit/festival.py        祭 2 件（屋台、神輿）
  tex/                   38 張貼圖（22 diff jpg + 12 nor jpg + 4 png）+ tex_manifest.json（來源、tile 大小、tint）
  glb/                   59 個 GLB（9.5 MB）
  thumbs/                59 張 400px 縮圖（7.4 MB），preview.html 用
  tools/fetch_textures.py      從 Poly Haven 下載 1K 貼圖縮成 256px，寫 tex_manifest.json
  tools/make_proc_textures.py  程序化貼圖：和紙、麻繩、水波、花崗岩、招牌「茶」、松/楓/灌木葉片卡
  tools/thumbs.py              無頭 Chromium 批次產生縮圖（走 preview.html 的 shot 模式）
  tools/validate_glb.sh        用 gltf-transform（Khronos 驗證器）檢查每個 GLB
  tools/blender_check.py       Blender 4.2 無頭匯入每個 GLB，檢查物件/材質/面數/尺寸
  preview.html           模型庫：分類、搜尋、排序（面數/大小/名稱）、單件 3D 檢視（線框、自轉、夜間）
  demo.html              整合示範：58 種 GLB、107 個實例的街景，日夜切換、路燈、動畫
  manifest.json          每件的 slug、label、category、file、tris、bytes、size、nodes
  IDEAS.md               60 條街區優化想法＋12 條品質項目與實作狀態、修正清單
```

## 模型規格（用 GLB 的人看這裡）

- 單位公尺，Y 向上，原點在地面中心，**正面朝 −Z**。所以 `extras.js` 的 `add(slug, x, z, ry)` 把 `ry` 當成「正面要面向的方位」（0 = +Z 南方、π/2 = +X 東方、−π/2 = −X 西方、π = −Z 北方），實際轉角是 `ry + π`。`chochin_stand` 的燈臂、`nobori` 的旗面、`hand_cart` 的車轅是往 local +X 伸，改用 `addA(slug, x, z, dx, dz)` 指定它要指的世界方向。
- 每個材質是一個獨立 node（node 名稱 = 材質名稱），要換材質或做動畫直接 `getObjectByName('paper_lit')`。
- 材質名稱：`wood_dark`、`wood_mid`、`wood_light`、`plaster`、`plaster_warm`、`tile`、`tile_dark`、`stone`、`stone_dark`、`stone_light`、`paving`、`copper`、`gold`、`paper`、`paper_lit`、`vermilion`、`iron`、`steel`、`bamboo`、`rope`、`red_cloth`、`pine`、`maple`、`shrub`、`moss`、`water`、`white`、`glass`、`sign`。
- 有特殊行為的材質：`paper_lit` 帶 emissive（提灯、行燈、障子、火袋，夜間調 `emissiveIntensity`）、`paper` 可點亮、`water` 半透明、`pine`/`maple`/`shrub` 是 alphaMode MASK 的葉片卡（doubleSided）。
- 貼圖內嵌在 GLB，不依賴外部檔案；同一材質名稱在多個 GLB 裡是同一張圖，執行時可用名稱去重（demo.html 的 `matBank` 就是這樣把 107 個實例壓成 28 組材質）。
- 沒有烘焙 tangent，法線貼圖由 three.js 在執行時算（Khronos 驗證器只會出 `MESH_PRIMITIVE_GENERATED_TANGENT_SPACE` 警告，沒有錯誤）。

## 在主場景怎麼載入（kyoto-detail-v2/index.html）
主場景不是用 demo.html 的排法，而是 `site/kyoto-detail-v2/extras.js`：
- `main.js` 在 `boot()` 裡匯入 `loadExtras`：截圖模式（`?shot`）與 `?oldload` 會在 `addTown()` 之後立刻啟動、拍圖前 `await`；一般遊玩則在 `addTown()` 後 250 ms 才開始載入，所以街區第一屏不用等 59 個 GLB。
- `loadExtras(scene)` 先抓 `manifest.json`，用 8 個並行的 `GLTFLoader.loadAsync('./models/' + file)` 載入；失敗的 slug 記到 `misses`，整個函式包在 try/catch 裡，載入失敗街區照常能走。
- 材質依名稱去重成一份 `bank`（28 組），並在 `fixMaterial()` 裡修三件事：
  `maple` / `pine` / `shrub` 葉片卡在 GLB 內是 OPAQUE，執行時改成 `alphaTest = 0.5`、雙面、`depthWrite = true`；
  `glass` / `water` 設透明、`depthWrite = false`、雙面；
  `paper_lit` / `paper` 設 emissive 並呼叫 `sky.js` 的 `addGlow()`，夜晚由 `applySky()` 乘上 2.4 倍；最後每個材質都套 `patchBake()` 吃場景的烘焙光。
- 擺放表就是 `extras.js` 開頭的 `add(slug, x, z, ry, y, scale)`：`x/z` 是世界座標，`ry` 是正面朝向（見上面規格），`y` 是相對地面的高度偏移，實際高度 = `H(x, z) + y`（`plan.js` 的地形函式）。`row()` 是等距重複的小工具；`addA(slug, x, z, dx, dz)` 給燈臂、旗面、車轅往 local +X 伸的幾件（`chochin_stand`、`nobori`、`hand_cart`），`(dx, dz)` 是那根臂要指的世界方向。
- 每個實例的幾何只留 position / normal / uv、套上世界矩陣後，依材質用 `mergeGeometries()` 合併：278 個實例 → 28 個 mesh、約 35 萬三角形，全部掛在一個 `scene.add(G)` 的 `extras` 群組。
- 執行時可以在 console 打 `window.__glbStats` 看 `{ counts, spots, misses, tris, meshes, mats, ms }`（每個 slug 的數量與大致位置）。
- 除錯用 URL 參數：`?noglb` 不載入 extras；`?glbonly=machiya_facade,torii` 只載入並擺放指定的 slug。
- 主場景的室內（`interiors.js`、`rooms.js`）與人物（`people.js`）是原本的程序化程式碼，沒有新增外部 GLB 檔；這一輪只加了小物與待機動作（見 IDEAS.md 的品質項目 Q1–Q12）。

## 模型清單（59 件，面數為三角面）

**神社（9）**：torii 明神鳥居 804、komainu 狛犬 3576、jizo 地蔵 1156、gorinto 五輪塔 848、sotoba 層塔 680、ema_rack 繪馬掛 1712、temizuya 手水舎 2608、shimenawa 注連縄 940、stone_lantern 石燈籠 798

**街（23）**：chochin_stand 提灯 952、andon 行灯 504、furin 風鈴 486、maru_post 丸ポスト 1716、phone_booth 電話亭 192、fire_hydrant 消火栓 728、bicycle_rack 駐輪場 1272、planter_row 植木鉢 828、well 井戶 2896、hinomi_yagura 火の見櫓 2872、hand_cart 大八車 1604、sugidama 杉玉與酒樽 960、bicycle 自行車 2260、vending_machine 自動販賣機 1020、ac_unit 冷氣室外機 1388、gas_meter 瓦斯表 848、street_lamp 行燈路燈 630、kanban 木招牌 140、stone_bollard 車止石柱 444、kusari_doi 鎖樋 1392、curb_drain 路緣石與側溝 240、manhole 井蓋 1384、stone_paving 石畳 432

**構法（14）**：kenrinji_fence 建仁寺垣 1372、namako_wall 海鼠壁 748、dobei 土塀 420、karahafu 唐破風 1088、hisashi 庇 1640、machiya_facade 町家立面 11428、koushi_mado 格子窗 576、mushiko_mado 虫籠窓 168、noren 暖簾 424、shoji_door 大戶 480、engawa 緣側 2208、kawara_roof 瓦屋頂 2852、itabei 板塀 444、stone_wall 石垣 600

**庭（8）**：tsukubai 蹲踞 2536、shishi_odoshi 鹿威し 856、tobi_ishi 飛石 824、pine_tree 松樹 2476、maple_tree 楓樹 1820、moss_rock 苔石 1000、shrub 灌木 578、bamboo_cluster 竹叢 4916

**祭（4）**：chochin_string 提灯串 1726、nobori 幟旗 192、yatai 屋台 3572、mikoshi 神輿 3940

**川（1）**：kawadoko 川床 2324

面數最少 140（kanban），最多 11,428（machiya_facade），全部合計 89,626 面。

## 貼圖（38 張，全部 256 px）

- **Poly Haven CC0 18 組、共 30 個檔**（下載 1K 後縮成 256 px；18 張 diff + 12 張 `nor_gl` 法線貼圖）：
  wood_dark ← dark_wooden_planks、wood_mid ← weathered_brown_planks、wood_light ← hinoki_planks、
  plaster ← painted_plaster_wall、plaster_warm ← white_plaster_rough_01、tile / tile_dark ← grey_roof_tiles_02、
  stone / stone_dark ← rock_face、paving ← granite_tile_04、copper ← green_metal_rust、
  iron / steel ← metal_plate_02、bamboo ← bamboo_veneer、red_cloth ← crepe_satin、
  vermilion ← japanese_cedar_planks、white ← painted_plaster_wall、moss ← mossy_rock。
  來源網址、tile 尺寸、tint 都記在 `tex/tex_manifest.json`。
- **程序化 8 張**（`tools/make_proc_textures.py`，PIL + numpy）：washi_diff（和紙）、rope_diff（麻繩）、water_diff（水波）、granite_diff（花崗岩）、sign_kanban.png（「茶」字木牌）、leaf_pine.png、leaf_maple.png、leaf_shrub.png（帶 alpha 的葉片卡）。
- 要重抓貼圖：`python3 tools/fetch_textures.py`（需要網路）；要重畫程序化貼圖：`python3 tools/make_proc_textures.py`。

## 工具

```bash
# 縮圖（先開好 http://localhost:8765）
python3 tools/thumbs.py                                   # 全部 -> thumbs/ 400px
python3 tools/thumbs.py URL OUTDIR 400 torii,furin        # 只重畫幾件

# GLB 驗證（Node；npx @gltf-transform/cli）
bash tools/validate_glb.sh                                # 每件一行 OK/FAIL

# Blender 無頭檢查（需 x86_64 的 Blender 4.2）
blender -b --python tools/blender_check.py -- glb /tmp/blender_check.json
```

`blender_check.py` 會逐件匯入、列出物件數／材質數／面數／尺寸，有檔案匯入失敗或空的話 exit code 非 0。
（這台沙盒是 aarch64，Blender 官方沒有 linux-arm64 版，所以這支腳本寫好但沒在這台機器上跑；本輪用 `validate_glb.sh` 的 Khronos 驗證器代替，59 件都回報 `No errors found`。）

## 授權

- 貼圖：Poly Haven 資產全部 CC0（免標示），見 `tex/tex_manifest.json` 的 `source`。
- 程序化貼圖與模型程式碼：跟網站其他部分同一套，屬於本站原創。
