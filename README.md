# ICT 技能檢定雙語題庫練習平台（本地測試版）

本專案為純前端靜態架構（HTML5 / CSS3 / Vanilla JS ES Modules），以 **勞動部技能檢定 11800 電腦軟體應用（丙級 / 乙級）** 公開題庫為核心，支援即時中英切換（嚴格對照 ICT 專有名詞）、題庫搜尋與篩選、練習模式（可點擊任一選項查看解說）及測驗模式（全部做完才計算答對題數）。

## 本機啟動方式

因瀏覽器安全政策限制，ES Modules (`<script type="module">`) 需透過 HTTP 伺服器開啟，不可直接以 `file://` 開啟：

```bash
cd /Users/limao/Desktop/codes/ict-learning-platform
python3 -m http.server 8080
```

啟動後於瀏覽器開啟：`http://localhost:8080`

## 目前已實作功能

1. **中英即時切換模式 (`中文` / `EN`)**：
   - 即時切換介面文字、領域分類、題目、選項與所有解析，不影響目前練習／測驗作答進度。
   - 內建「ICT 領域專有名詞雙語對照表」（右上角「專有名詞表」按鈕），並於作答卡片支援一鍵「中英對照」檢視。
2. **題庫搜尋與範圍篩選出題**：
   - 關鍵字搜尋同時比對中英文題幹與選項。
   - 支援依「級別（丙級 Level C / 乙級 Level B）」與「領域（01 電腦概論、02 應用軟體使用、03 系統軟體應用、04 資訊安全與網路）」多選篩選，並可預覽符合條件的題目。
   - 可選擇「全部出題」或「隨機抽取 N 題」。
3. **練習模式（即時互動解說）**：
   - 作答後無論對錯，都會**優先顯示你所選選項的解釋**。
   - 之後點擊題目上的其他任意選項（A / B / C / D），會即時切換顯示該選項為何對或為何錯的專屬解說。
4. **測驗模式（交卷算分）**：
   - 作答過程不顯示解答與提示，直接切換下一題。
   - 全部題目作答完成並交卷後，於結算頁顯示總答對題數（例如 `答對 8 / 10 題`）與正確率。

## 匯入更多官方 PDF 題庫（選用）

目前 `data/questions.json` 內建 20 題涵蓋丙／乙級與四大領域的完整雙語精選題庫（含每題四個選項的雙語解析）。若你需要將勞動部技能檢定中心官方公告的完整 PDF（可自 [技能檢定中心測試參考資料](https://techbank.wdasec.gov.tw/owInform/TestReferData.aspx) 下載 `11800` 丙／乙級學科題庫）轉成 JSON 擴充：

```bash
swift scripts/extract_pdf_text.swift path/to/11800_C.pdf > /tmp/mol_c.txt
python3 scripts/parse_mol_questions.py /tmp/mol_c.txt --level C --domain 01 --out data/imported_c.json
```
