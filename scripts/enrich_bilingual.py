#!/usr/bin/env python3
"""Enrich selected official MOL 11800 questions with strict ICT-terminology EN translations
and per-option (correct & distractor) bilingual explanations.
"""

import json
from pathlib import Path

ENRICHMENTS = {
    "11800-C-01-001": {
        "stem_en": "Which of the following statements about memory used in a personal computer is INCORRECT?",
        "options_en": {
            "A": "Both floppy disks and magnetic tapes belong to auxiliary (secondary) memory",
            "B": "ROM is commonly used to store system programs (firmware)",
            "C": "Data in ROM can only be written to, and cannot be read from",
            "D": "Data stored inside RAM is lost when the computer is powered off",
        },
        "summary_zh": "ROM（Read-Only Memory，唯讀記憶體）特性為只讀不任意寫入且斷電後資料不消失；RAM（Random Access Memory）則是可讀寫但斷電會清除資料的揮發性記憶體。",
        "summary_en": "ROM (Read-Only Memory) is non-volatile memory designed to be read rather than written-only, whereas RAM is volatile memory whose contents disappear on power loss.",
        "exp": {
            "A": ("敘述正確（非本題錯誤選項）。軟碟、磁帶、硬碟皆屬長期保存資料的輔助記憶體（Auxiliary / Secondary Storage）。", "True statement (not the answer). Floppy disks and magnetic tapes are non-volatile auxiliary storage."),
            "B": ("敘述正確（非本題錯誤選項）。ROM 常存放 BIOS/UEFI 等開機系統韌體。", "True statement (not the answer). ROM typically holds system firmware such as BIOS/UEFI."),
            "C": ("【正解】此敘述錯誤！ROM 全名為 Read-Only Memory（唯讀記憶體），是「只能讀出，不可隨意寫入」，與選項所述剛好相反。", "[Correct Answer] False statement! ROM stands for Read-Only Memory—data is read from it rather than written-only."),
            "D": ("敘述正確（非本題錯誤選項）。RAM 屬於揮發性記憶體（Volatile Memory），關機斷電後資料即消失。", "True statement (not the answer). RAM is volatile memory and loses stored data once power is off."),
        },
    },
    "11800-C-01-002": {
        "stem_en": "Which of the following transmission media has the highest transmission speed?",
        "options_en": {"A": "Telephone line", "B": "Optical fiber", "C": "Coaxial cable", "D": "Twisted-pair cable"},
        "summary_zh": "光纖（Optical Fiber）以光脈衝訊號傳輸，具備最高頻寬、極低衰減與抗電磁干擾特性，傳輸速度最快。",
        "summary_en": "Optical fiber uses light pulses, delivering the highest bandwidth, lowest attenuation, and immunity to electromagnetic interference (EMI).",
        "exp": {
            "A": ("錯誤：傳統電話線頻寬窄、傳輸速率最低。", "Incorrect: Conventional telephone lines have narrow bandwidth and the lowest speed."),
            "B": ("【正解】光纖（Optical Fiber）以玻璃纖維導光傳輸資料，是四者中速度最快、頻寬最寬的介質。", "[Correct Answer] Optical fiber guides light signals through glass fiber, providing the highest speed and bandwidth."),
            "C": ("錯誤：同軸電纜（Coaxial Cable）速度快於電話線，但頻寬仍遠不及光纖。", "Incorrect: Coaxial cable outperforms phone lines but has far lower bandwidth than optical fiber."),
            "D": ("錯誤：雙絞線（Twisted-Pair Cable）常用於區域網路，惟傳輸速率與距離上限低於光纖。", "Incorrect: Twisted-pair cable is standard for Ethernet LANs, yet slower over distance than optical fiber."),
        },
    },
    "11800-C-01-003": {
        "stem_en": "Which of the following is a unit of data transmission rate?",
        "options_en": {"A": "BPI (Bytes Per Inch)", "B": "CPI (Characters Per Inch)", "C": "BPS (Bits Per Second)", "D": "CPS (Characters Per Second)"},
        "summary_zh": "資料通訊速率以每秒傳輸的位元數 BPS（Bits Per Second）為標準單位。",
        "summary_en": "Data communication speed is standardly measured in BPS (Bits Per Second).",
        "exp": {
            "A": ("錯誤：BPI 為磁帶儲存密度的單位（每英吋位元組或位元數），非傳輸速率。", "Incorrect: BPI measures storage recording density on magnetic tape, not transmission speed."),
            "B": ("錯誤：CPI 指每英吋可容納的字元密度。", "Incorrect: CPI measures character density per inch."),
            "C": ("【正解】BPS 代表 Bits Per Second（每秒位元數），是衡量網路與通訊線路傳輸速度的標準單位。", "[Correct Answer] BPS (Bits Per Second) is the standard unit for data transmission rate."),
            "D": ("錯誤：CPS（Characters Per Second）主要用來衡量點陣印表機列印速度。", "Incorrect: CPS measures character-printer speed, not network transmission rate."),
        },
    },
    "11800-C-01-010": {
        "stem_en": "Which component is considered the core of a computer and consists of the Control Unit (CU) and the Arithmetic Logic Unit (ALU)?",
        "options_en": {"A": "ALU", "B": "CU", "C": "Register", "D": "CPU"},
        "summary_zh": "CPU（中央處理器）由控制單元（CU）、算術邏輯單元（ALU）與暫存器組成，負責整台電腦的指令執行與控制。",
        "summary_en": "The CPU (Central Processing Unit) comprises the Control Unit (CU), Arithmetic Logic Unit (ALU), and registers.",
        "exp": {
            "A": ("錯誤：ALU 僅負責加減乘除與邏輯判斷，是 CPU 內部的一個子單元。", "Incorrect: The ALU is only a sub-unit inside the CPU dedicated to arithmetic and logic operations."),
            "B": ("錯誤：CU 僅負責擷取、解碼指令與協調控制，不包含 ALU。", "Incorrect: The CU is only the instruction-decoding and control sub-unit inside the CPU."),
            "C": ("錯誤：Register（暫存器）為 CPU 內部超高速暫存空間，並非包含 CU 與 ALU 的總稱。", "Incorrect: Registers are small high-speed storage cells inside the CPU."),
            "D": ("【正解】CPU（Central Processing Unit，中央處理器）整合 CU 與 ALU，被稱為計算機的心臟。", "[Correct Answer] The CPU integrates both CU and ALU and acts as the heart of the computer."),
        },
    },
    "11800-C-01-026": {
        "stem_en": "Which of the following is NOT a function of the Control Unit (CU) inside a CPU?",
        "options_en": {
            "A": "Fetching and decoding program instructions",
            "B": "Controlling the flow of programs and data into and out of main memory",
            "C": "Performing calculations and outputting results",
            "D": "Activating internal units inside the processor",
        },
        "summary_zh": "控制單元（CU）負責指揮協調（取指令、解碼、發出控制訊號），實際「計算」由算術邏輯單元（ALU）負責。",
        "summary_en": "The Control Unit fetches, decodes, and coordinates signals; actual calculation is performed by the Arithmetic Logic Unit (ALU).",
        "exp": {
            "A": ("屬於控制單元功能（非本題選項）：擷取並解釋指令是 CU 的基本工作。", "A CU function (not the answer): Fetching and decoding instructions is a core CU task."),
            "B": ("屬於控制單元功能（非本題選項）：CU 透過控制匯流排協調資料進出主記憶體。", "A CU function (not the answer): The CU coordinates memory read/write transfers."),
            "C": ("【正解】「計算結果」由算術邏輯單元（ALU）執行，不屬於控制單元（CU）的功能。", "[Correct Answer] Performing calculations is handled by the ALU, not the Control Unit."),
            "D": ("屬於控制單元功能（非本題選項）：CU 發出時脈與控制訊號啟動各單元運作。", "A CU function (not the answer): The CU activates internal processor units via control signals."),
        },
    },
    "11800-C-02-001": {
        "stem_en": "Which of the following best improves the efficiency of computer document file management?",
        "options_en": {
            "A": "Header settings",
            "B": "Page number settings",
            "C": "A systematic file naming convention",
            "D": "Bold text formatting",
        },
        "summary_zh": "建立有系統的檔名命名規則（如日期、專案、版本號）能迅速辨識與檢索檔案，大幅提升檔案管理效率。",
        "summary_en": "A consistent, systematic file naming convention makes locating, sorting, and organizing documents far more efficient.",
        "exp": {
            "A": ("錯誤：頁首設定屬於單份文件內的版面排版，不影響整體檔案系統管理效率。", "Incorrect: Header settings only affect layout inside an individual document."),
            "B": ("錯誤：頁碼設定僅便於閱讀長文件，與檔案目錄管理無直接關係。", "Incorrect: Page numbers aid reading within a file, not file-system organization."),
            "C": ("【正解】有系統的檔名命名規則能讓大量文件依類別、日期或版本整齊排序與快速搜尋。", "[Correct Answer] A systematic file naming convention enables fast identification, sorting, and retrieval."),
            "D": ("錯誤：粗體字屬於文字樣式強調，無助於檔案管理。", "Incorrect: Bold formatting is purely visual styling inside text."),
        },
    },
    "11800-C-02-002": {
        "stem_en": "During document editing, which of the following settings does NOT directly affect text-editing operations?",
        "options_en": {
            "A": "Monitor color profile settings",
            "B": "Insert / Overtype (Replace) mode settings",
            "C": "Left and right margin settings",
            "D": "Tab stop settings",
        },
        "summary_zh": "螢幕色彩檔（Color Profile）影響顯示器色彩呈現（多用於影像設計），不會直接影響文書編修的文字輸入與排版邏輯。",
        "summary_en": "Monitor color profiles affect display color calibration rather than document text-editing behavior.",
        "exp": {
            "A": ("【正解】螢幕色彩檔主要管理顯示色彩準確度（ICC Profile），不會直接影響文章編修與文字排版操作。", "[Correct Answer] Monitor color profiles govern display color calibration and do not directly affect text editing."),
            "B": ("會影響編修（非本題選項）：Insert/Replace 模式直接決定打字時是插入新字還是覆蓋後方字元。", "Affects editing (not the answer): Insert/Overtype directly changes how typed characters behave."),
            "C": ("會影響編修（非本題選項）：左右邊界直接決定每行可輸入的文字寬度與自動換行位置。", "Affects editing (not the answer): Margins determine line width and text wrapping."),
            "D": ("會影響編修（非本題選項）：定位鍵（Tab）設定直接影響按 Tab 時游標跳躍的對齊位置。", "Affects editing (not the answer): Tab stops control horizontal alignment when pressing Tab."),
        },
    },
    "11800-C-03-001": {
        "stem_en": "Which Chinese font storage method stores each character by recording the starting point, direction, and endpoint of every stroke?",
        "options_en": {
            "A": "Bitmap (Matrix) method",
            "B": "Braille method",
            "C": "Stroke / Line-segment (Vector) method",
            "D": "Radical (Root) method",
        },
        "summary_zh": "線段法（向量字型的一種）透過記錄筆劃的起點、方向與終點座標來描述字形，縮放較不易失真。",
        "summary_en": "The stroke/line-segment method (a vector-based approach) stores stroke starting coordinates, directions, and endpoints for scalable rendering.",
        "exp": {
            "A": ("錯誤：矩陣法（點矩陣法）是記錄固定格子內的黑白像素點（0/1），並非記錄筆劃起點與方向。", "Incorrect: The bitmap/matrix method stores fixed pixel grids rather than stroke coordinates."),
            "B": ("錯誤：點字法是供視障者觸摸閱讀的凸點編碼系統，非電腦字型儲存演算法。", "Incorrect: Braille is a tactile writing system for visually impaired readers."),
            "C": ("【正解】線段法依筆劃起點、方向與終點等向量資料描述文字外框與筆劃。", "[Correct Answer] The line-segment method records vector stroke start points, directions, and endpoints."),
            "D": ("錯誤：字根法常用於中文輸入法拆字（如倉頡），而非字型向量儲存名稱。", "Incorrect: Radicals relate to Chinese input methods rather than vector font storage."),
        },
    },
    "11800-C-03-002": {
        "stem_en": "Which of the following statements about Chinese Internal Code (中文內碼) is CORRECT?",
        "options_en": {
            "A": "One code per character, with a fixed code length",
            "B": "One code per character, with a variable code length",
            "C": "Multiple codes per character, with a fixed code length",
            "D": "Multiple codes per character, with a variable code length",
        },
        "summary_zh": "中文內碼（如 Big5 固定 2 Bytes、Unicode UTF-16 定長概念）在系統內部儲存與運算時講求「一字一碼、長度固定」，方便處理與索引。",
        "summary_en": "Traditional Chinese internal codes (such as Big5 at 2 bytes per character) map each character to a unique fixed-length code for deterministic processing.",
        "exp": {
            "A": ("【正解】內碼是電腦內部代表特定字元的唯一識別碼，採「一字一碼、長度一定」（如 Big5 皆為 2 Bytes）。", "[Correct Answer] Internal codes enforce a unique one-to-one mapping at a fixed byte length (e.g., 2 bytes in Big5)."),
            "B": ("錯誤：傳統檢定定義的中文內碼為固定長度（長度一定），避免切分字元邊界困難。", "Incorrect: Standard internal codes in this curriculum are fixed-length rather than variable-length."),
            "C": ("錯誤：若「一字多碼」會導致同一個字無法比對相等，違反內碼唯一性。", "Incorrect: Mapping one character to multiple internal codes would break character equality."),
            "D": ("錯誤：既不應一字多碼，傳統內碼亦非不定長。", "Incorrect: Internal codes require unique fixed-length representation."),
        },
    },
    "11800-C-04-001": {
        "stem_en": "Which of the following is the most fundamental measure to prevent computer crime?",
        "options_en": {
            "A": "Data backup",
            "B": "Establishing an Information Security Control System",
            "C": "Repairing computer hardware",
            "D": "Connecting directly to a police station",
        },
        "summary_zh": "預防電腦犯罪需從制度與技術控管著手，「建立資訊安全管制系統」屬於事前防範的核心。",
        "summary_en": "Preventing computer crime proactively requires establishing a comprehensive Information Security Control System.",
        "exp": {
            "A": ("錯誤：資料備份屬於事後災難復原（Recovery）機制，無法事前阻止犯罪發生。", "Incorrect: Backups help recover after an incident rather than preventing unauthorized access."),
            "B": ("【正解】建立完善的資訊安全管制系統（權限控管、稽核、防護政策）才是事前預防電腦犯罪的根本。", "[Correct Answer] Establishing an Information Security Control System enforces access control, auditing, and prevention."),
            "C": ("錯誤：硬體維修與防範人為非法入侵或電腦犯罪無直接關係。", "Incorrect: Hardware repair addresses physical faults, not computer crime prevention."),
            "D": ("錯誤：直接與警局連線並非實務上預防企業內部或網路犯罪的系統管控措施。", "Incorrect: Direct police links are not a practical security control architecture."),
        },
    },
    "11800-C-04-002": {
        "stem_en": "Regarding information security measures to prevent natural disaster threats, which of the following is INAPPROPRIATE?",
        "options_en": {
            "A": "Setting up a disaster-prevention monitoring center",
            "B": "Cleaning frequently without needing dehumidification",
            "C": "Installing an Uninterruptible Power Supply (UPS)",
            "D": "Installing air-conditioning equipment",
        },
        "summary_zh": "機房環境需同時控制溫度與濕度；過度潮濕易造成電子元件氧化短路，因此「不用除濕」是不適當的。",
        "summary_en": "Server rooms require both temperature and humidity control; high humidity corrodes electronics, so skipping dehumidification is inappropriate.",
        "exp": {
            "A": ("適當措施（非本題選項）：防災監控中心能及早偵測火災、漏水與異常。", "Appropriate measure (not the answer): Monitoring detects fire, leaks, and hazards early."),
            "B": ("【正解】不適當！台灣氣候潮濕，機房必須保持適當除濕（通常控制相對濕度 40%–60%），只清潔不除濕仍會造成電路受潮故障。", "[Correct Answer] Inappropriate! Without dehumidification, moisture causes condensation, corrosion, and short circuits."),
            "C": ("適當措施（非本題選項）：不斷電系統（UPS）可避免天然災害斷電造成資料毀損。", "Appropriate measure (not the answer): A UPS protects against power outages during disasters."),
            "D": ("適當措施（非本題選項）：空調設備可維持機房穩定溫濕度避免過熱當機。", "Appropriate measure (not the answer): Air conditioning prevents thermal shutdown and regulates humidity."),
        },
    },
    "11800-B-01-001": {
        "stem_en": "In a data communication system, what transmission mode allows computers at both ends of a line to transmit and receive data simultaneously?",
        "options_en": {"A": "Simplex", "B": "Half-Duplex", "C": "Full-Duplex", "D": "Online Duplex"},
        "summary_zh": "全雙工（Full-Duplex）支援雙方「同時」進行雙向傳送與接收（如現代電話、全雙工乙太網路）。",
        "summary_en": "Full-Duplex allows simultaneous two-way transmission and reception at both endpoints.",
        "exp": {
            "A": ("錯誤：單工（Simplex）僅能單方向傳送資料（如廣播電台、鍵盤到主機），無法雙向。", "Incorrect: Simplex only permits one-way communication."),
            "B": ("錯誤：半雙工（Half-Duplex）雖可雙向傳送，但同一時間只能由單方傳送（如無線電對講機）。", "Incorrect: Half-Duplex supports two-way communication, but only one direction at a time (like walkie-talkies)."),
            "C": ("【正解】全雙工（Full-Duplex）允許通訊雙方在同一時間同時發送與接收資料。", "[Correct Answer] Full-Duplex enables simultaneous sending and receiving on both ends."),
            "D": ("錯誤：「線上雙工」並非通訊學理上的標準傳輸模式分類名詞。", "Incorrect: 'Online Duplex' is not a standard data communication transmission mode."),
        },
    },
    "11800-B-01-012": {
        "stem_en": "Inside a CPU, where is the address of the next instruction to be executed stored?",
        "options_en": {
            "A": "Memory Address Register (MAR)",
            "B": "Memory Buffer Register (MBR)",
            "C": "Instruction Register (IR)",
            "D": "Program Counter (PC)",
        },
        "summary_zh": "程式計數器（Program Counter, PC）專門用來存放「下一個要被執行指令的記憶體位址」。",
        "summary_en": "The Program Counter (PC) holds the memory address of the next instruction to be fetched and executed.",
        "exp": {
            "A": ("錯誤：位址暫存器（MAR）存放「目前正在存取」的記憶體位址，而非專門追蹤下一條指令位址的計數器。", "Incorrect: MAR holds the address currently being accessed on the memory bus, not the sequential instruction pointer."),
            "B": ("錯誤：緩衝暫存器（MBR/MDR）用來暫存剛從記憶體讀出或準備寫入記憶體的資料內容。", "Incorrect: MBR buffers data read from or written to memory."),
            "C": ("錯誤：指令暫存器（IR）存放的是「目前正在解碼與執行」的指令本身，不是下一條指令的位址。", "Incorrect: IR holds the current instruction itself being decoded, not the next instruction's address."),
            "D": ("【正解】程式計數器（Program Counter, PC）固定指向下一道將被擷取執行的指令位址。", "[Correct Answer] The Program Counter (PC) always tracks the address of the next instruction."),
        },
    },
    "11800-B-01-014": {
        "stem_en": "Among the following storage devices, which one provides the fastest access speed?",
        "options_en": {
            "A": "Hard Disk Drive (HDD)",
            "B": "Main Memory (RAM)",
            "C": "CD-ROM Drive",
            "D": "Cache Memory",
        },
        "summary_zh": "依記憶體階層（Memory Hierarchy）速度由快到慢：暫存器 ＞ 快取記憶體（Cache） ＞ 主記憶體（RAM） ＞ 硬碟 ＞ 光碟。",
        "summary_en": "Along the memory hierarchy from fastest to slowest: Registers > Cache Memory > Main Memory (RAM) > HDD > CD-ROM.",
        "exp": {
            "A": ("錯誤：硬式磁碟機屬於機械式輔助記憶體，存取延遲為毫秒級，遠慢於半導體記憶體。", "Incorrect: HDDs are mechanical secondary storage with millisecond latency."),
            "B": ("錯誤：主記憶體（DRAM）雖快，但仍比採用 SRAM 的 CPU 快取記憶體慢。", "Incorrect: Main memory (DRAM) is fast, yet slower than SRAM-based Cache Memory."),
            "C": ("錯誤：CD-ROM 光學讀取速度是四者中最慢的。", "Incorrect: CD-ROM optical drives are the slowest of the four."),
            "D": ("【正解】快取記憶體（Cache Memory，多以 SRAM 製作並緊鄰 CPU 核心）是四個選項中存取速度最快的。", "[Correct Answer] Cache Memory (SRAM located close to CPU cores) is the fastest storage listed."),
        },
    },
    "11800-B-01-030": {
        "stem_en": "Which technique enables a computer to execute programs larger than the physical capacity of main memory?",
        "options_en": {
            "A": "Time Sharing",
            "B": "Cache Memory",
            "C": "Virtual Memory",
            "D": "Multi-tasking",
        },
        "summary_zh": "虛擬記憶體（Virtual Memory）透過分頁置換機制，結合輔助記憶體空間，使系統能運行比實體 RAM 更大的程式。",
        "summary_en": "Virtual Memory uses paging/swapping with secondary storage so programs larger than physical RAM can execute.",
        "exp": {
            "A": ("錯誤：分時（Time Sharing）是將 CPU 時間切成小片段輪流分配給多位使用者或工作。", "Incorrect: Time Sharing slices CPU time across multiple users or processes."),
            "B": ("錯誤：快取記憶體用來加速常用資料存取，容量比主記憶體更小，無法擴大定址空間。", "Incorrect: Cache memory is smaller than RAM and accelerates hot data rather than expanding capacity."),
            "C": ("【正解】虛擬記憶體（Virtual Memory）將部分硬碟/SSD 空間模擬為主記憶體延伸，讓大型程式得以分段載入執行。", "[Correct Answer] Virtual Memory extends apparent memory via paging to disk, allowing larger programs to run."),
            "D": ("錯誤：多工作業（Multi-tasking）指同時執行多個工作，解決大程式容量不足的核心技術是虛擬記憶體。", "Incorrect: Multi-tasking refers to running multiple tasks concurrently, not exceeding physical RAM limits."),
        },
    },
    "11800-B-02-001": {
        "stem_en": "In Microsoft Word, which paragraph alignment adjusts character/word spacing so that both the left and right margins align evenly?",
        "options_en": {
            "A": "Center Align",
            "B": "Align Left",
            "C": "Align Right",
            "D": "Justify",
        },
        "summary_zh": "左右對齊（Justify）會自動調整行內文字與單字間距，使段落左右兩端皆整齊切齊邊界。",
        "summary_en": "Justify alignment adjusts spacing across each full line so text aligns flush with both left and right margins.",
        "exp": {
            "A": ("錯誤：置中對齊僅將每一行相對於頁面中央對齊，左右兩側不切齊。", "Incorrect: Center alignment centers each line without flushing edges to the margins."),
            "B": ("錯誤：靠左對齊僅切齊左邊界，右邊界參差不齊。", "Incorrect: Align Left flushes only the left edge."),
            "C": ("錯誤：靠右對齊僅切齊右邊界，左邊界參差不齊。", "Incorrect: Align Right flushes only the right edge."),
            "D": ("【正解】左右對齊（Justify）會微調字元／單字間距，達成左右邊界同時對齊。", "[Correct Answer] Justify distributes spacing so both left and right edges align cleanly."),
        },
    },
    "11800-B-02-002": {
        "stem_en": "In Microsoft Word, if you select multiple cells in a table and press the Delete key, which action is performed?",
        "options_en": {
            "A": "Deletes the cells themselves",
            "B": "Deletes the entire table",
            "C": "Deletes the contents inside the selected cells",
            "D": "Deletes the formatting of the cells",
        },
        "summary_zh": "在 Word 表格選取儲存格後按「Delete」鍵只會清除「儲存格內容（文字/物件）」，儲存格結構與格式仍保留；若要刪除儲存格本身須用 Backspace 或右鍵「刪除儲存格」。",
        "summary_en": "Pressing Delete on selected Word table cells clears only their contents while keeping the table structure and formatting intact.",
        "exp": {
            "A": ("錯誤：按下 Delete 不會移除儲存格格子本身（要刪除儲存格通常按 Backspace 或從功能表選「刪除儲存格」）。", "Incorrect: Pressing Delete preserves cell structure; Backspace or the Delete Cells command removes cells."),
            "B": ("錯誤：整個表格不會因為按 Delete 鍵而被移除。", "Incorrect: The entire table remains intact when pressing Delete."),
            "C": ("【正解】按 Delete 鍵會清除所選儲存格內的文字或內容，但保留表格框架。", "[Correct Answer] Pressing Delete clears only the cell contents while retaining the cells."),
            "D": ("錯誤：Delete 鍵清空內容但不會重設字型或框線等儲存格格式。", "Incorrect: Cell borders and formatting remain even after contents are cleared."),
        },
    },
    "11800-B-03-001": {
        "stem_en": "In the Windows Control Panel, under which category are printer settings located?",
        "options_en": {
            "A": "System and Security",
            "B": "Hardware and Sound",
            "C": "Network and Internet",
            "D": "Appearance and Personalization",
        },
        "summary_zh": "Windows 控制台採用分類檢視時，「裝置和印表機」位於「硬體和音效（Hardware and Sound）」類別底下。",
        "summary_en": "In Windows Control Panel Category view, Devices and Printers sits under Hardware and Sound.",
        "exp": {
            "A": ("錯誤：「系統及安全性」主要管理 Windows Defender 防火牆、系統資訊、電源與備份還原。", "Incorrect: System and Security manages firewall, system info, power, and backup settings."),
            "B": ("【正解】印表機屬於周邊硬體設備，在 Windows 控制台分類中位於「硬體和音效」。", "[Correct Answer] Printers belong to peripheral hardware under Hardware and Sound."),
            "C": ("錯誤：「網路和網際網路」管理連線狀態、網際網路選項與共用中心。", "Incorrect: Network and Internet handles network adapters and sharing settings."),
            "D": ("錯誤：「外觀及個人化」管理工作列、字型與檔案總管顯示選項。", "Incorrect: Appearance and Personalization manages taskbar, fonts, and display settings."),
        },
    },
    "11800-B-03-002": {
        "stem_en": "Which of the following statements about Device Manager (裝置管理員) in Windows is INCORRECT?",
        "options_en": {
            "A": "It displays all installed application software",
            "B": "A red X (or cross) on a device icon indicates the device is disabled or improperly configured",
            "C": "A yellow circle with an exclamation mark indicates a device fault or driver issue",
            "D": "It allows updating hardware device drivers",
        },
        "summary_zh": "裝置管理員（Device Manager）用於檢視與管理「硬體裝置與驅動程式」，並不會列出一般安裝的應用程式軟體（那是「程式和功能」的工作）。",
        "summary_en": "Windows Device Manager manages hardware devices and their drivers; installed application software is managed under Programs and Features, not Device Manager.",
        "exp": {
            "A": ("【正解】此敘述錯誤！查看與解除安裝軟體是在控制台的「程式和功能」，裝置管理員只顯示硬體裝置與驅動狀態。", "[Correct Answer] False statement! Installed software is listed under Programs and Features, whereas Device Manager lists hardware devices."),
            "B": ("敘述正確（非本題選項）：圖示出現叉號代表裝置已停用或設定異常。", "True statement (not the answer): A cross/disabled icon marks a disabled or misconfigured device."),
            "C": ("敘述正確（非本題選項）：黃色驚嘆號代表硬體或驅動程式發生錯誤無法正常啟動。", "True statement (not the answer): A yellow exclamation mark signals a driver or hardware problem."),
            "D": ("敘述正確（非本題選項）：可直接在裝置管理員右鍵更新、復原或解除安裝驅動程式。", "True statement (not the answer): Device Manager supports updating or rolling back drivers."),
        },
    },
    "11800-B-04-001": {
        "stem_en": "Before a computer virus reaches its trigger condition while dormant inside programs, which symptom is most likely a sign of viral activity?",
        "options_en": {
            "A": "The hard drive produces loud mechanical noises when saving files",
            "B": "The monitor image frequently jumps up and down",
            "C": "Program execution time gradually becomes longer",
            "D": "Physical scratches appear on the hard disk platter",
        },
        "summary_zh": "病毒潛伏並複製感染或常駐記憶體時會消耗額外系統資源，導致原本正常執行的程式速度逐漸變慢。",
        "summary_en": "As a virus replicates or hooks system calls while resident, it consumes CPU and I/O resources, noticeably slowing program execution.",
        "exp": {
            "A": ("錯誤：硬碟異常機械噪音屬於硬體軸承或讀寫頭老化故障，並非病毒造成。", "Incorrect: Mechanical clicking/grinding noises indicate physical HDD wear or failure."),
            "B": ("錯誤：螢幕畫面垂直跳動通常來自顯示器更新率、訊號線接觸不良或硬體故障。", "Incorrect: Vertical screen jitter is typically a display, cable, or GPU hardware issue."),
            "C": ("【正解】病毒自我複製、檔案體積膨脹與常駐攔截皆會拖慢執行效率，使程式執行時間逐漸變長。", "[Correct Answer] Viral replication and memory-resident hooking consume resources, slowing program execution."),
            "D": ("錯誤：碟片物理刮痕是硬碟遭受撞擊或磁頭撞盤的實體損壞，軟體病毒無法直接刮傷金屬碟片。", "Incorrect: Physical platter scratches stem from head crashes or physical shock, not software viruses."),
        },
    },
    "11800-B-04-067": {
        "stem_en": "[Multiple Choice] Information Security aims to preserve which of the following properties of information?",
        "options_en": {
            "A": "Confidentiality",
            "B": "Integrity",
            "C": "Availability",
            "D": "Readability",
        },
        "summary_zh": "資訊安全經典三大核心特性（CIA Triad）為：保密性（Confidentiality）、完整性（Integrity）與可用性（Availability）。",
        "summary_en": "The classic CIA Triad of Information Security consists of Confidentiality, Integrity, and Availability.",
        "exp": {
            "A": ("【應選正解】保密性確保資訊不外洩給未經授權的使用者或系統。", "[Correct Option] Confidentiality protects data from unauthorized disclosure."),
            "B": ("【應選正解】完整性確保資訊維持正確且未被未授權竄改（註：官方 PDF 拼字為 Intigrity，標準拼法為 Integrity）。", "[Correct Option] Integrity ensures data accuracy and prevents unauthorized modification."),
            "C": ("【應選正解】可用性確保合法授權者在需要時都能正常存取系統與資訊。", "[Correct Option] Availability ensures reliable, timely access for authorized users."),
            "D": ("錯誤（不應選）：可讀性（Readability）屬於文件撰寫或介面易用性範疇，非資安三要素（實際上加密正是刻意降低明文可讀性以確保保密性）。", "[Do Not Select] Readability is not a CIA Triad property; encryption intentionally hides plaintext readability."),
        },
    },
    "11800-B-04-069": {
        "stem_en": "[Multiple Choice] Which of the following are defensive measures against SQL Injection attacks?",
        "options_en": {
            "A": "Filtering (validating) input strings and enforcing length limits",
            "B": "Strengthening database privilege management by not connecting as system administrator",
            "C": "Hiding raw DBMS error messages from end users to prevent leaking useful information",
            "D": "Omitting comments from source code",
        },
        "summary_zh": "防禦 SQL Injection 需結合輸入驗證與長度限制（及參數化查詢）、最小權限資料庫帳號，並隱藏詳細 DBMS 錯誤訊息。",
        "summary_en": "Defending against SQL Injection relies on input validation/length limits (alongside parameterized queries), least-privilege DB accounts, and hiding raw DBMS errors.",
        "exp": {
            "A": ("【應選正解】過濾特殊字元與限制輸入長度有助於降低惡意 SQL 片段注入的成功機率。", "[Correct Option] Input sanitization/filtering and strict length bounds reduce injection attack surfaces."),
            "B": ("【應選正解】落實最小權限原則（Least Privilege），避免以 SA/root 帳號連線，可限制攻擊後的破壞範圍。", "[Correct Option] Avoiding admin DB connections limits the blast radius if an injection occurs."),
            "C": ("【應選正解】隱藏資料庫詳細錯誤訊息可防止攻擊者透過 Error-based SQL Injection 探測資料表與欄位結構。", "[Correct Option] Suppressing DBMS error messages stops attackers from extracting schema details via error-based injection."),
            "D": ("錯誤（不應選）：程式碼註解是在伺服器端原始碼中，並不影響 SQL 查詢指令的組裝與注入漏洞。", "[Do Not Select] Source code comments on the server do not cause or prevent SQL injection vulnerabilities."),
        },
    },
    "11800-B-04-070": {
        "stem_en": "[Multiple Choice] Which of the following are password cracking techniques?",
        "options_en": {
            "A": "Brute-Force Attack",
            "B": "Dictionary Attack",
            "C": "Rainbow Table Attack",
            "D": "RGB Attack",
        },
        "summary_zh": "常見密碼破解方式包含窮舉（暴力）攻擊、字典攻擊以及利用預先算好雜湊表的彩虹表攻擊。",
        "summary_en": "Common password cracking methods include Brute-Force, Dictionary, and Rainbow Table attacks.",
        "exp": {
            "A": ("【應選正解】窮舉攻擊系統性嘗試所有可能字元組合以猜測密碼。", "[Correct Option] Brute-force systematically tries every possible character combination."),
            "B": ("【應選正解】字典攻擊使用常見字彙、姓名與外洩密碼表快速比對嘗試。", "[Correct Option] Dictionary attacks test likely words and leaked password lists."),
            "C": ("【應選正解】彩虹表攻擊透過預先計算好的雜湊反查表來破解未加鹽的密碼雜湊。", "[Correct Option] Rainbow tables use precomputed hash chains to reverse unsalted password hashes."),
            "D": ("錯誤（不應選）：RGB（紅綠藍）是色彩空間模型，與密碼破解攻擊毫無關係。", "[Do Not Select] RGB is a color model, not a password cracking method."),
        },
    },
    "11800-B-04-089": {
        "stem_en": "[Multiple Choice] If a web browser can connect to a website by IP address but not by Domain Name due to overloaded DNS servers, which attacks may be occurring?",
        "options_en": {
            "A": "DoS (Denial of Service)",
            "B": "DNS Flooding",
            "C": "XSS (Cross-Site Scripting)",
            "D": "CSRF (Cross-Site Request Forgery)",
        },
        "summary_zh": "能用 IP 連線但無法解析網域名稱（Domain Name）且 DNS 負載過重，代表 DNS 伺服器可能正遭受 DoS 或 DNS Flooding 流量癱瘓攻擊。",
        "summary_en": "Being able to reach a host by IP while Domain Name resolution fails under heavy DNS server load points to DoS or DNS Flooding attacks.",
        "exp": {
            "A": ("【應選正解】阻斷服務（DoS）透過消耗伺服器或頻寬資源，使 DNS 無法正常回應合法的域名解析請求。", "[Correct Option] DoS attacks exhaust server resources so the DNS server cannot answer legitimate queries."),
            "B": ("【應選正解】DNS Flooding 專門對 DNS 伺服器發送海量查詢封包，使其過載無法解析網域名稱。", "[Correct Option] DNS Flooding overwhelms DNS servers with massive query floods."),
            "C": ("錯誤（不應選）：XSS（跨站腳本攻擊）是在網頁注入惡意 JavaScript 竊取用戶資訊，不會癱瘓 DNS 解析。", "[Do Not Select] XSS injects malicious scripts into web pages and does not overload DNS servers."),
            "D": ("錯誤（不應選）：CSRF（跨站請求偽造）是誘使已登入使用者誤發未授權網頁請求，與 DNS 伺服器負載無關。", "[Do Not Select] CSRF tricks authenticated users into unintended web requests, unrelated to DNS overload."),
        },
    },
}


def main() -> None:
    q_path = Path("data/questions.json")
    questions = json.loads(q_path.read_text(encoding="utf-8"))
    count = 0
    for q in questions:
        patch = ENRICHMENTS.get(q["id"])
        if not patch:
            continue
        q["bilingualReady"] = True
        q["stem"]["en"] = patch["stem_en"]
        for opt in q["options"]:
            opt["en"] = patch["options_en"][opt["id"]]
        q["summaryExplanation"] = {
            "zh": patch["summary_zh"],
            "en": patch["summary_en"],
        }
        for oid, (zh_exp, en_exp) in patch["exp"].items():
            q["optionExplanations"][oid] = {"zh": zh_exp, "en": en_exp}
        count += 1

    q_path.write_text(json.dumps(questions, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Enriched {count} official questions with full bilingual + option explanations (total={len(questions)}).")


if __name__ == "__main__":
    main()
