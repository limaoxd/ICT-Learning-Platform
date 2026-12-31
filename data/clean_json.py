import json

INPUT_FILE = "questions.json"
OUTPUT_FILE = "questions_new.json"

# 要檢查的關鍵字
INVALID_KEYWORDS = [
    "Official Answer",
    "Official Answer Key",
    "官方正解"
]

# 讀取 JSON
with open(INPUT_FILE, "r", encoding="utf-8") as f: 
    data = json.load(f)

cleaned_count = 0


def clean_explanations(obj):
    global cleaned_count

    if isinstance(obj, dict):

        # 找到 optionExplanations
        if "optionExplanations" in obj:
            explanations = obj["optionExplanations"]

            if isinstance(explanations, dict):
                for option in ["A", "B", "C", "D"]:
                    if option not in explanations:
                        continue

                    for lang in ["zh", "en"]:
                        content = explanations[option].get(lang, "")

                        if any(keyword in content for keyword in INVALID_KEYWORDS):
                            explanations[option][lang] = ""
                            cleaned_count += 1

        # 遞迴檢查其他欄位
        for value in obj.values():
            clean_explanations(value)

    elif isinstance(obj, list):
        for item in obj:
            clean_explanations(item)


clean_explanations(data)

# 輸出清理後的 JSON
with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(f"清理完成！共清除 {cleaned_count} 個欄位。")
print(f"輸出檔案：{OUTPUT_FILE}")