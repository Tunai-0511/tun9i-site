<h1 align="center">tun9i.com</h1>

<p align="center">
  <b>雨夜裡一棟用 p5.brush 手繪的老大樓，每一層是一個作品</b>
</p>

<p align="center"><a href="https://tun9i.com"><img src="public/og-image-v6.jpg" width="720" alt="雨夜的頂樓，霓虹招牌亮著 Tunai" /></a></p>

我的個人網站。往下捲就是下樓：放映室、作業系統博物館、補習班、工作室、遊戲唱片行、收發室、地下室倉庫。
跟很多老大樓一樣，沒有四樓。

- **圖全部是程式畫的**：`art/` 裡的 JavaScript 用 [p5.js](https://p5js.org) 和 [p5.brush](https://github.com/acamposuribe/p5.brush) 一筆一筆畫，招牌的字也是。沒有 AI 生圖，也沒有圖庫。只有放映室銀幕上是作品的真實劇照。
- **光是算出來的**：東西只畫固有色，再由程式打光。霓虹、窗光、檯燈會照到旁邊的牆和物件上，濕地面有倒影。沒有 3D 模型。
- **先畫，再開燈**：捲到哪一層，那一層就照筆順畫出來，畫完才通電。點任何一張圖可以再看一次。
- **訪客不用跑 p5**：圖在出版前就畫好、打好光。重播是一支很小的 WebGL 著色器，畫完立刻釋放，靜止時不佔 GPU。
- **外牆的窗戶是真資料**：一扇窗一天，有 GitHub 公開貢獻就亮燈。
- **電梯就是導覽**：車廂停在視窗中間，大樓從旁邊滑過去。
- 繁中、英文、日文。招牌三種語言各畫一套。

## 一張圖怎麼來的

1. **畫固有色**（`art/sprites/`）。`art/kit.js` 每下一筆就把畫布讀回來，跟上一筆之後的畫面比對，記住這些像素是第幾筆、在那一筆的哪個位置、是什麼材質、會不會發光。
2. **打光**（`art/lit.js`）：顏色 = 固有色 ×（環境光 + 每盞燈）+ 發光 → 濕地面倒影 → 光暈 → 色調映射。立體感來自材質標記：圓柱知道自己是圓的、邊緣知道自己有厚度、地面知道自己朝上。霓虹燈管是一整排小光源。
3. **輸出**：每層樓三個檔。

```
public/art/f2.avif       開燈
public/art/f2.off.webp   關燈（只在畫的那幾秒出現）
public/art/f2.t.webp     筆順：灰階，越亮的像素越晚畫到
```

網頁端（`src/js/draw.js`）只做一件事：時間走到 t，就露出關燈版裡筆順小於 t 的像素；走完換成開燈版。

## 開發

```bash
npm install
npm run dev               # Vite
npm run art               # 全部重畫（約 2 分鐘，需要本機的 Google Chrome）
npm run art f2 claw-arm   # 只重畫這幾張；sign- 這種結尾是「開頭符合的都畫」
PD=1 npm run art -- --draft f2   # 只存 PNG 到 art/out/ 看畫面，一倍解析度比較快
npm run art:meta          # 分享卡和圖示（從頂樓那張裁）
npm run deploy            # 更新貢獻快照 + build + wrangler deploy
```

| 位置 | 內容 |
|---|---|
| `art/core.js`、`art/kit.js` | 筆法、油漆字、筆順與材質記錄 |
| `art/lit.js` | 打光、倒影、光束、光暈 |
| `art/sprites/` | `parts`、`rooms`（零件）、`top`、`scenes`（每層樓，桌機 1040 寬、手機 430 寬、滿版 1920 寬）、`bits`（招牌、框、可接續的材質） |
| `index.html` | 版面。`<x-scene id="f2" m="f2-m">` 由 `vite.config.js` 展開 |
| `src/styles/site.css` | 樣式。`art(slab)` 會展開成圖檔網址 |
| `src/js/` | `draw` 筆順、`lift` 電梯、`windows` 貢獻窗戶、`cinema` 換片、`claw` 夾娃娃、`boxes` 地下室、`i18n` |
| `src/data/i18n/` | 三語文案，key 必須一致 |
| `src/data/projects.json` | 地下室紙箱的內容，以及不顯示的 repo |
| `worker.js` | 轉址（`/os/*` → os.tun9i.com、舊的課程頁）和 404 不快取 |

加東西的時候：

- 場景貼齊樓層底部。文字變長時樓層往上長，`site.css` 裡每層的 `padding-bottom` 是留給畫面的空間。
- 暗部不用畫，交給 `lit.js`。每樣東西用 `M({...})` 交代材質，會亮的用 `emit()`，照得到別人的用 `light()`。
- 半透明疊色會像顏料一樣混（黃疊藍變綠），亮色和光點要先算好混色、用不透明的 `flat`／`tube`。
- 像素倍率只能用整數。p5.brush 在 1.5 倍時會把東西畫到錯的位置。
- 要上下接續的圖（`gutter`、`shaft`）上下各多畫 120px 再裁掉，接縫處的光才連得起來。
- 招牌文字改在 `art/sprites/bits.js`，改完跑 `npm run art sign-`。

## 無障礙與效能

要求減少動態、開了省流量、或沒有 WebGL 的訪客直接看到完成圖。樓層表、換片、夾娃娃都能用鍵盤操作。

---

程式碼歡迎參考；文案、畫面與劇照版權保留。`art/vendor/` 裡的 p5.js 是 LGPL-2.1，p5.brush 是 MIT。
