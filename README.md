# FlowChart

線上流程圖工具，打開瀏覽器就能畫圖，不用安裝軟體。

2022 年以 Webpack 開發，2026 年改用 Vite 重建，並更新成 React 19、Redux Toolkit 2 等現代寫法。

![完整流程圖](docs/images/flowchart.webp)

## Demo

- 網址：https://flow-chart-78291.web.app
- 測試帳號：`demo@example.com`
- 測試密碼：`DqOMc4GjYt8ui03u`
- 登入表單已預填，可以直接按登入

不登入也可以畫圖和匯出，登入後才能存檔。畫圖功能請用桌機開啟，手機只會顯示提示。

## 功能

- **畫圖**：五種圖形，可以拖曳、縮放、刪除
- **復原、重做**：復原後自動選取剛才改變的圖形
- **檢視**：畫布放大縮小、移動
- **匯出**：PNG、JPG
- **帳號**：信箱或 Google 登入、註冊、忘記密碼
- **檔案管理**：存檔、開啟舊檔、刪除，列表顯示縮圖
- **離開前提醒**：有沒存的變更時，關閉頁面、換頁、登出前會先詢問

### 操作示範

#### 畫圖

![畫圖](docs/images/draw.gif)

#### 拖曳

![拖曳](docs/images/move.gif)

#### 縮放

![縮放](docs/images/resize.gif)

### 檔案列表

![檔案列表](docs/images/files.webp)

## 使用技術

### 前端

| 技術                | 用途                                      |
| ------------------- | ----------------------------------------- |
| React 19            | 建立使用者介面                            |
| React Router 7      | 頁面切換、進到頁面才下載程式、換頁前提醒  |
| Redux Toolkit 2     | 管理圖形、選取和登入狀態                  |
| redux-undo          | 復原、重做                                |
| SVG                 | 繪製圖形，不使用繪圖套件                  |
| Sass                | 樣式的變數和巢狀寫法，class 依照 BEM 命名 |
| Vite                | 開發伺服器和打包                          |
| save-svg-as-png     | 把畫布匯出成圖片                          |
| react-device-detect | 判斷是否為手機                            |
| uuid                | 產生圖形的 id                             |

### 後端服務（Firebase）

| 服務            | 用途             |
| --------------- | ---------------- |
| Authentication  | 登入、註冊       |
| Cloud Firestore | 儲存流程圖的內容 |
| Storage         | 儲存縮圖         |
| Hosting         | 網站部署         |

### 測試與開發工具

| 技術                    | 用途                       |
| ----------------------- | -------------------------- |
| Vitest、Testing Library | 測試計算、狀態和元件       |
| ESLint、Prettier        | 檢查程式、統一排版         |
| husky、lint-staged      | commit 前自動檢查和排版    |
| GitHub Actions          | 自動檢查、測試、打包和部署 |
