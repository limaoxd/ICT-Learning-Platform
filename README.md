# ICT Learning Platform

This project is built around the **Ministry of Labor's Skill Certification Examination Question Bank for Computer Software Application (License No. 11800, Level C / Level B)**. It provides real-time Chinese-English language switching (with strict consistency in ICT terminology), question bank search and filtering, a practice mode (where users can click any answer choice to view its explanation), and an examination mode (where the score is calculated only after all questions have been completed and submitted).

## Implemented Features

1. **Real-Time Chinese-English Language Switching (`中文` / `EN`)**:
   - Instantly switches the interface text, domain categories, questions, answer choices, and all explanations without affecting the current practice or examination progress.
   - Includes a built-in **Bilingual ICT Terminology Glossary** (accessible via the "Terminology Glossary" button in the upper-right corner), with a one-click **Chinese-English Comparison** view available on question cards.

2. **Question Bank Search and Filtering**:
   - Keyword searches cover both Chinese and English question descriptions and answer choices.
   - Supports multiple selections by **certification level (Level C / Level B)** and **domain** (01 Computer Fundamentals, 02 Application Software Usage, 03 System Software Applications, 04 Information Security and Networking), with a preview of questions matching the selected criteria.
   - Users can choose to **include all matching questions** or **randomly select N questions**.

3. **Practice Mode (Interactive, Real-Time Explanations)**:
   - After submitting an answer, regardless of whether it is correct or incorrect, the system **prioritizes displaying the explanation for the selected answer choice**.
   - Users can then click any other answer choice (A / B / C / D) to instantly switch to the corresponding explanation, showing why that choice is correct or incorrect.

4. **Examination Mode (Scoring Upon Submission)**:
   - Answers and hints are hidden throughout the examination. The system proceeds directly to the next question after each answer.
   - After all questions have been answered and the examination has been submitted, the results page displays the total number of correct answers (e.g., `8 / 10 Correct`) and the overall accuracy rate.

## Importing Additional Official PDF Question Banks (Optional)

The `data/questions.json` file currently contains bilingual versions of the Computer Software Application question banks for both Level C and Level B.

To expand the question bank by converting the complete official PDFs published by the Ministry of Labor's Skill Evaluation Center into JSON, download the `11800` Level C / Level B subject question banks from the [Skill Evaluation Center – Test Reference Materials](https://techbank.wdasec.gov.tw/owInform/TestReferData.aspx) and use the following commands:

To import additional questions into the question bank, run:

```bash
swift scripts/extract_pdf_text.swift path/to/11800_C.pdf > /tmp/mol_c.txt
python3 scripts/parse_mol_questions.py /tmp/mol_c.txt --level C --domain 01 --out data/imported_c.json
```

---

# ICT 技能檢定雙語題庫練習平台

本專案以 **勞動部技能檢定 11800 電腦軟體應用（丙級 / 乙級）** 公開題庫為核心，支援即時中英切換（嚴格對照 ICT 專有名詞）、題庫搜尋與篩選、練習模式（可點擊任一選項查看解說）及測驗模式（全部做完才計算答對題數）。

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

目前 `data/questions.json` 已包含雙語翻譯好的電腦軟體應用的丙級和乙級題庫。若需要將勞動部技能檢定中心官方公告的完整 PDF（可自 [技能檢定中心測試參考資料](https://techbank.wdasec.gov.tw/owInform/TestReferData.aspx) 下載 `11800` 丙／乙級學科題庫）轉成 JSON 擴充：

若要自行新增題庫內榮可以使用底下功能 ⬇️
```bash
swift scripts/extract_pdf_text.swift path/to/11800_C.pdf > /tmp/mol_c.txt
python3 scripts/parse_mol_questions.py /tmp/mol_c.txt --level C --domain 01 --out data/imported_c.json
```
