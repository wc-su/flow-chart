# Flow Chart

## 專案背景

- 2022 年開發的作品集專案
- 目前正在遷移：改用 Vite 打包，並把部分程式改成現代寫法 (Redux Toolkit、React 19、React Router v7)

## 技術

React 19 · Vite · Redux Toolkit + redux-undo · React Router v7 · Firebase · Vitest

## 常用指令

- `npm run dev` / `npm run build` / `npm run test:run` / `npm run lint`

## 慣例

- AI 協作方式：以說明、建議、code review 為主，程式碼由我撰寫；除非明確說「幫我修改」或「幫我新增」，否則不直接改動或新增檔案，一律先詢問
- commit 訊息用中文，格式 `type: 描述` (feat / chore / style …)
- 分支命名 `feat/xxx`
- CSS 用標準 BEM (`block__element--modifier`)，另外決定：
  - 小寫開頭，名字有多個單字時用 camelCase (`home-hero__imgWrap`)
  - 元件本身的區塊直接用元件名稱 (`Header.jsx` → `header`)；頁面專用的區塊、元件裡拆出來的區塊，加上所屬的頁面或元件名稱當前綴，用 `-` 連接 (`home-hero`、`header-menu`)
  - `-` 只用在前綴和區塊之間
  - `@keyframes` 名稱也是全域的，用區塊名稱開頭 (`header-logo`)
- 資料夾命名：代表某個元件、頁面或功能的用大寫開頭，和主檔案同名 (`Header/Header.jsx`)；分類用的資料夾用小寫 (`components`、`shapes`、`images`)
- 程式碼註解、測試名稱的標點：括號固定用半形 `()`；冒號前面是中文用全形 `：`，前面不是中文 (英文、`)` 等) 用半形 `:`；中英文之間加空格
- 網頁標題：首頁 `FlowChart | 線上流程圖工具`，其他頁 `頁面名稱 | FlowChart` (半形 |，前後空格)

## 測試

- 測試檔放在被測檔案旁邊 (`xxx.test.js`)
- 預期值用手算的數字，不在測試裡用程式的公式重算
- 測試不讀 `.env`：Firebase 設定用 `vite.config.js` 中的 `test.env` 假值；會真的呼叫 Firebase 的測試，用 `vi.mock` 換掉 `@/firebase/*`

## 資料與狀態 (遷移中確認的規則，陸續補充)

- 座標：`x`、`y` 一律是 start、end 中比較小的 (左上角)，`width`、`height` 一律是正數
- 畫圖中、縮放中 start 可能比 end 大；放開滑鼠 (`endDraw`) 後，flowline 以外會整理成 start 左上、end 右下，flowline 保留畫的方向 (箭頭)
- 畫圖、拖曳、縮放時，移動不到 4px (螢幕座標) 當作點一下，畫圖不建立圖形、保留工具；拖曳、縮放不改變圖形、不寫入歷史。畫圖、縮放時，一般圖形的寬高、flowline 的長度最小撐到 24，超出畫布時往另一側撐
- redux-undo 的 filter 只收 `init`、`deleteShape`、`endDraw`；`draw`、`moveShape`、`resizeShape` 是過程中的即時更新、`normalizeShape` 更新圖形，但不記入歷史，都不能放進 filter
- undo、redo 一律用 `undoChart`、`redoChart`，不直接 dispatch `ActionCreators.undo()`、`redo()`：改變了誰就選誰，圖形消失就不選
- Firebase 函式 (src/firebase/) 一律回傳 `{ ok, error }`，有回傳資料的函式才加 `data`；錯誤統一用 `utils.js` 的 `toErrorResult`
- 登入狀態只由 App 的 `watchAuthState` 透過 `authStateChanged` 更新，元件不直接 `dispatch`；status 是 unknown (還在確認)、loggedIn (登入)、guest (訪客)，需要登入的頁面在 unknown 時先等待
- 錯誤訊息只有一則 (新的取代舊的)，只由使用者關閉；使用者主動的操作開始時 (和 `showLoading` 同時) 先 `hideToast`；進頁面自動執行的操作不清錯誤訊息，跳頁前顯示的訊息才不會被清掉
- Chart 裡程式自己的跳頁一律用 `{ replace: true }`，離頁提醒不會擋；使用者操作的跳頁不用 `replace`，否則有沒存的變更時不會提醒
